import React, { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import ConnectWallet from './components/ConnectWallet';
import Dashboard from './components/Dashboard';
import PatientRegistration from './components/PatientRegistration';
import DoctorRegistration from './components/DoctorRegistration';
import PatientDashboard from './components/PatientDashboard';
import DoctorDashboard from './components/DoctorDashboard';
import './App.css';

// Import contract artifacts (generated after deployment)
let contractAddress, contractABI;
try {
  const addressData = require('./contracts/contract-address.json');
  const artifact = require('./contracts/HealthRecordStorage.json');
  contractAddress = addressData.HealthRecordStorage;
  contractABI = artifact.abi;
} catch (e) {
  console.log("Contract not deployed yet. Please deploy first.");
}

function App() {
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [contract, setContract] = useState(null);
  const [account, setAccount] = useState(null);
  const [userRole, setUserRole] = useState(null); // 'patient', 'doctor', or null
  const [isConnected, setIsConnected] = useState(false);
  const [loading, setLoading] = useState(false);

  const checkUserRole = useCallback(async (contractInstance, address) => {
    try {
      console.log("Checking role for address:", address);
      const checksumAddress = ethers.getAddress(address);
      console.log("Checksum address:", checksumAddress);
      
      const isPatientResult = await contractInstance.isPatient(checksumAddress);
      console.log("Is patient:", isPatientResult);
      if (isPatientResult) {
        setUserRole('patient');
        return;
      }
      
      const isDoctorResult = await contractInstance.isDoctor(checksumAddress);
      console.log("Is doctor:", isDoctorResult);
      if (isDoctorResult) {
        setUserRole('doctor');
        return;
      }
      
      setUserRole(null);
      console.log("User is not registered yet");
    } catch (error) {
      console.error("Error checking user role:", error);
      setUserRole(null);
    }
  }, []);

  const getEthereumProvider = () => {
    // Try window.ethereum first (standard)
    if (window.ethereum) {
      // If multiple providers (e.g. MetaMask + others), find MetaMask
      if (window.ethereum.providers?.length) {
        const metaMaskProvider = window.ethereum.providers.find(p => p.isMetaMask);
        if (metaMaskProvider) return metaMaskProvider;
      }
      return window.ethereum;
    }
    return null;
  };

  const connectWallet = async () => {
    const ethereum = getEthereumProvider();
    
    if (!ethereum) {
      toast.error("Please install MetaMask to use this application! Visit https://metamask.io");
      return;
    }

    if (!contractAddress || !contractABI) {
      toast.error("Smart contract not deployed yet. Run 'npm run deploy' first.");
      return;
    }

    try {
      setLoading(true);
      
      // Request accounts - this triggers the MetaMask popup
      const accounts = await ethereum.request({ method: 'eth_requestAccounts' });
      
      if (!accounts || accounts.length === 0) {
        toast.error("No accounts found. Please unlock MetaMask.");
        return;
      }

      const provider = new ethers.BrowserProvider(ethereum);
      const signer = await provider.getSigner();
      const address = await signer.getAddress();
      
      const contract = new ethers.Contract(contractAddress, contractABI, signer);
      
      setProvider(provider);
      setSigner(signer);
      setContract(contract);
      setAccount(address);
      setIsConnected(true);
      
      await checkUserRole(contract, address);
      toast.success("Wallet connected successfully!");
    } catch (error) {
      console.error("Connection error:", error);
      if (error.code === 4001) {
        toast.error("Connection rejected. Please approve the MetaMask request.");
      } else if (error.code === -32002) {
        toast.error("MetaMask request already pending. Please open MetaMask and approve.");
      } else {
        toast.error("Failed to connect: " + (error.reason || error.message));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const ethereum = getEthereumProvider();
    if (ethereum) {
      const handleAccountsChanged = async (accounts) => {
        if (accounts.length === 0) {
          setIsConnected(false);
          setAccount(null);
          setUserRole(null);
          setContract(null);
          setSigner(null);
        } else {
          const newAddress = ethers.getAddress(accounts[0]);
          setAccount(newAddress);
          
          // Reconnect contract with new signer
          try {
            const provider = new ethers.BrowserProvider(ethereum);
            const newSigner = await provider.getSigner();
            const newContract = new ethers.Contract(contractAddress, contractABI, newSigner);
            
            setProvider(provider);
            setSigner(newSigner);
            setContract(newContract);
            
            await checkUserRole(newContract, newAddress);
          } catch (error) {
            console.error("Error switching account:", error);
          }
        }
      };

      ethereum.on('accountsChanged', handleAccountsChanged);
      ethereum.on('chainChanged', () => window.location.reload());

      return () => {
        ethereum.removeListener('accountsChanged', handleAccountsChanged);
      };
    }
  }, [checkUserRole]);

  const handleRegistrationComplete = async () => {
    if (contract && account) {
      await checkUserRole(contract, account);
    }
  };

  const renderContent = () => {
    if (!isConnected) {
      return <ConnectWallet onConnect={connectWallet} loading={loading} />;
    }

    if (userRole === null) {
      return (
        <Dashboard
          onSelectRole={(role) => {
            if (role === 'patient') {
              setUserRole('registering-patient');
            } else {
              setUserRole('registering-doctor');
            }
          }}
          account={account}
        />
      );
    }

    if (userRole === 'registering-patient') {
      return (
        <PatientRegistration
          contract={contract}
          account={account}
          onComplete={handleRegistrationComplete}
          onBack={() => setUserRole(null)}
        />
      );
    }

    if (userRole === 'registering-doctor') {
      return (
        <DoctorRegistration
          contract={contract}
          account={account}
          onComplete={handleRegistrationComplete}
          onBack={() => setUserRole(null)}
        />
      );
    }

    if (userRole === 'patient') {
      return <PatientDashboard contract={contract} account={account} />;
    }

    if (userRole === 'doctor') {
      return <DoctorDashboard contract={contract} account={account} />;
    }
  };

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-content">
          <div className="logo">
            <span className="logo-icon">🏥</span>
            <h1>MedChain</h1>
            <span className="logo-subtitle">Blockchain Health Records</span>
          </div>
          {isConnected && (
            <div className="wallet-info">
              <span className={`role-badge ${userRole}`}>
                {userRole === 'patient' ? '👤 Patient' : userRole === 'doctor' ? '🩺 Doctor' : '🆕 New User'}
              </span>
              <span className="wallet-address">
                {account?.slice(0, 6)}...{account?.slice(-4)}
              </span>
            </div>
          )}
        </div>
      </header>
      
      <main className="app-main">
        {renderContent()}
      </main>

      <footer className="app-footer">
        <p>🔐 Secured by Ethereum Blockchain | Personal Health Record Storage System</p>
      </footer>

      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        closeOnClick
        theme="dark"
      />
    </div>
  );
}

export default App;
