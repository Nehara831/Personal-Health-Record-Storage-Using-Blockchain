import React from 'react';

function ConnectWallet({ onConnect, loading }) {
  return (
    <div className="connect-wallet">
      <div className="connect-wallet-card">
        <div className="connect-icon">🔗</div>
        <h2>Welcome to MedChain</h2>
        <p>
          A decentralized Personal Health Record system powered by blockchain technology. 
          Your health data, your control.
        </p>
        
        <div className="features-list">
          <div className="feature-item">🔒 Tamper-proof Records</div>
          <div className="feature-item">👤 Patient-controlled Access</div>
          <div className="feature-item">📋 Complete Audit Trail</div>
          <div className="feature-item">🔐 Encrypted & Secure</div>
          <div className="feature-item">🌐 Decentralized Storage</div>
          <div className="feature-item">✅ Data Integrity Verification</div>
        </div>

        <button 
          className="btn btn-primary btn-full" 
          onClick={onConnect}
          disabled={loading}
        >
          {loading ? (
            <>
              <span className="loading-spinner"></span>
              Connecting...
            </>
          ) : (
            <>🦊 Connect MetaMask Wallet</>
          )}
        </button>
      </div>
    </div>
  );
}

export default ConnectWallet;
