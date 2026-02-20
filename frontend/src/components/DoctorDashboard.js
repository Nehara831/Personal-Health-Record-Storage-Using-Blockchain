import React, { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-toastify';

function DoctorDashboard({ contract, account }) {
  const [doctorInfo, setDoctorInfo] = useState(null);
  const [patientAddress, setPatientAddress] = useState('');
  const [patientRecords, setPatientRecords] = useState([]);
  const [currentPatient, setCurrentPatient] = useState(null);
  const [showCreateRecord, setShowCreateRecord] = useState(false);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({ totalRecords: 0, totalPatients: 0, totalDoctors: 0 });
  const [recordForm, setRecordForm] = useState({
    recordType: '',
    title: '',
    description: '',
    ipfsHash: '',
    dataHash: '',
  });

  const loadDoctorData = useCallback(async () => {
    try {
      const info = await contract.doctors(account);
      setDoctorInfo(info);

      const totalRecords = await contract.getTotalRecords();
      const totalPatients = await contract.getTotalPatients();
      const totalDoctors = await contract.getTotalDoctors();
      setStats({
        totalRecords: Number(totalRecords),
        totalPatients: Number(totalPatients),
        totalDoctors: Number(totalDoctors),
      });
    } catch (error) {
      console.error("Error loading doctor data:", error);
    }
  }, [contract, account]);

  useEffect(() => {
    loadDoctorData();
  }, [loadDoctorData]);

  const handleViewPatientRecords = async () => {
    if (!patientAddress.trim()) {
      toast.error("Please enter a patient's address");
      return;
    }

    try {
      setLoading(true);

      // Check if patient exists
      const isPatient = await contract.isPatient(patientAddress);
      if (!isPatient) {
        toast.error("This address is not a registered patient");
        return;
      }

      // Check if doctor has access
      const hasAccess = await contract.hasAccess(patientAddress, account);
      if (!hasAccess) {
        toast.error("You don't have access to this patient's records. Ask them to grant access.");
        return;
      }

      // Load patient info
      const patientInfo = await contract.patients(patientAddress);
      setCurrentPatient({ address: patientAddress, ...patientInfo });

      // Load records
      const recordIds = await contract.getPatientRecordIds(patientAddress);
      const loadedRecords = [];
      for (let i = 0; i < recordIds.length; i++) {
        try {
          const record = await contract.getRecord(recordIds[i]);
          if (record.isActive) {
            loadedRecords.push(record);
          }
        } catch (e) {
          // Record might be inactive
        }
      }
      setPatientRecords(loadedRecords);
      toast.success(`Loaded ${loadedRecords.length} records for ${patientInfo.name}`);
    } catch (error) {
      const message = error.reason || error.message || "Failed to load records";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRecord = async (e) => {
    e.preventDefault();
    if (!currentPatient) {
      toast.error("Please select a patient first");
      return;
    }

    try {
      setLoading(true);
      const tx = await contract.createRecord(
        currentPatient.address,
        recordForm.recordType,
        recordForm.title,
        recordForm.description,
        recordForm.ipfsHash || '',
        recordForm.dataHash || `hash_${Date.now()}`
      );
      toast.info("Transaction submitted...");
      await tx.wait();
      toast.success("Health record created successfully! 📋");
      setShowCreateRecord(false);
      setRecordForm({ recordType: '', title: '', description: '', ipfsHash: '', dataHash: '' });
      
      // Reload records
      await handleViewPatientRecords();
      await loadDoctorData();
    } catch (error) {
      const message = error.reason || error.message || "Failed to create record";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const getRecordTypeClass = (type) => {
    const lower = type.toLowerCase();
    if (lower.includes('lab')) return 'lab-report';
    if (lower.includes('prescription')) return 'prescription';
    if (lower.includes('diagnosis')) return 'diagnosis';
    return 'default';
  };

  const formatTimestamp = (ts) => {
    return new Date(Number(ts) * 1000).toLocaleString();
  };

  return (
    <div className="user-dashboard">
      {/* Doctor Info */}
      {doctorInfo && (
        <div className="card" style={{ background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.1), rgba(139, 92, 246, 0.05))' }}>
          <h2 style={{ marginBottom: '0.5rem' }}>👋 Welcome, {doctorInfo.name}</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            {doctorInfo.specialization} • {doctorInfo.hospital} • License: {doctorInfo.licenseNumber}
          </p>
        </div>
      )}

      {/* Stats */}
      <div className="stats-row">
        <div className="stat-card">
          <div className="stat-value">{stats.totalRecords}</div>
          <div className="stat-label">Total Records (Network)</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.totalPatients}</div>
          <div className="stat-label">Registered Patients</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.totalDoctors}</div>
          <div className="stat-label">Registered Doctors</div>
        </div>
      </div>

      {/* Search Patient */}
      <div className="card">
        <h3 className="section-title">🔍 View Patient Records</h3>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem', fontSize: '0.9rem' }}>
          Enter a patient's wallet address to view their records (access must be granted by the patient).
        </p>
        <div className="inline-form">
          <input
            type="text"
            placeholder="Enter patient's wallet address (0x...)"
            value={patientAddress}
            onChange={(e) => setPatientAddress(e.target.value)}
          />
          <button className="btn btn-primary" onClick={handleViewPatientRecords} disabled={loading}>
            {loading ? <span className="loading-spinner"></span> : '🔍 Search'}
          </button>
        </div>
      </div>

      {/* Patient Records */}
      {currentPatient && (
        <div>
          <div className="card" style={{ marginBottom: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3>📋 Records for: {currentPatient.name}</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '0.25rem' }}>
                  Blood Group: {currentPatient.bloodGroup} | Allergies: {currentPatient.allergies} | Address: {currentPatient.address.slice(0, 10)}...
                </p>
              </div>
              <button className="btn btn-secondary btn-sm" onClick={() => setShowCreateRecord(true)}>
                + New Record
              </button>
            </div>
          </div>

          {patientRecords.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📋</div>
              <h3>No Records Found</h3>
              <p>This patient has no health records yet. Create one using the button above.</p>
            </div>
          ) : (
            <div className="records-grid">
              {patientRecords.map((record, idx) => (
                <div className="record-card" key={idx}>
                  <div className="record-header">
                    <span className={`record-type ${getRecordTypeClass(record.recordType)}`}>
                      {record.recordType}
                    </span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      Record #{record.recordId.toString()}
                    </span>
                  </div>
                  <div className="record-title">{record.title}</div>
                  <div className="record-description">{record.description}</div>
                  <div className="record-meta">
                    <span>🕐 {formatTimestamp(record.timestamp)}</span>
                    <span>👨‍⚕️ Created by: {record.doctor.slice(0, 6)}...{record.doctor.slice(-4)}</span>
                    {record.ipfsHash && <span>📎 IPFS: {record.ipfsHash.slice(0, 10)}...</span>}
                    <span>🔗 Hash: {record.dataHash.slice(0, 10)}...</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Create Record Modal */}
      {showCreateRecord && (
        <div className="modal-overlay" onClick={() => setShowCreateRecord(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>📋 Create Health Record for {currentPatient?.name}</h3>
              <button className="modal-close" onClick={() => setShowCreateRecord(false)}>×</button>
            </div>
            <form onSubmit={handleCreateRecord}>
              <div className="form-group">
                <label>Record Type *</label>
                <select
                  value={recordForm.recordType}
                  onChange={(e) => setRecordForm({ ...recordForm, recordType: e.target.value })}
                  required
                >
                  <option value="">Select type</option>
                  <option value="Lab Report">Lab Report</option>
                  <option value="Prescription">Prescription</option>
                  <option value="Diagnosis">Diagnosis</option>
                  <option value="Vaccination">Vaccination</option>
                  <option value="Surgery Report">Surgery Report</option>
                  <option value="Imaging Report">Imaging Report</option>
                  <option value="Follow-up Note">Follow-up Note</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="form-group">
                <label>Title *</label>
                <input
                  type="text"
                  value={recordForm.title}
                  onChange={(e) => setRecordForm({ ...recordForm, title: e.target.value })}
                  placeholder="e.g., Annual Blood Work Results"
                  required
                />
              </div>
              <div className="form-group">
                <label>Description / Details</label>
                <textarea
                  value={recordForm.description}
                  onChange={(e) => setRecordForm({ ...recordForm, description: e.target.value })}
                  placeholder="Enter medical details, observations, prescriptions..."
                  rows="4"
                />
              </div>
              <div className="form-group">
                <label>IPFS Document Hash (optional)</label>
                <input
                  type="text"
                  value={recordForm.ipfsHash}
                  onChange={(e) => setRecordForm({ ...recordForm, ipfsHash: e.target.value })}
                  placeholder="IPFS hash of uploaded document"
                />
              </div>
              <div className="form-group">
                <label>Data Integrity Hash (optional)</label>
                <input
                  type="text"
                  value={recordForm.dataHash}
                  onChange={(e) => setRecordForm({ ...recordForm, dataHash: e.target.value })}
                  placeholder="SHA-256 hash of the data (auto-generated if empty)"
                />
              </div>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <button type="button" className="btn btn-outline" onClick={() => setShowCreateRecord(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
                  {loading ? <><span className="loading-spinner"></span> Creating...</> : '📋 Create Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default DoctorDashboard;
