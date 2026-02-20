import React, { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-toastify';

function PatientDashboard({ contract, account }) {
  const [activeTab, setActiveTab] = useState('records');
  const [records, setRecords] = useState([]);
  const [authorizedDoctors, setAuthorizedDoctors] = useState([]);
  const [accessLogs, setAccessLogs] = useState([]);
  const [patientInfo, setPatientInfo] = useState(null);
  const [doctorAddress, setDoctorAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [showAddRecord, setShowAddRecord] = useState(false);
  const [recordForm, setRecordForm] = useState({
    recordType: '',
    title: '',
    description: '',
    ipfsHash: '',
    dataHash: '',
  });

  const loadPatientData = useCallback(async () => {
    try {
      setLoading(true);
      
      // Load patient info
      const info = await contract.patients(account);
      setPatientInfo(info);

      // Load records
      const recordIds = await contract.getPatientRecordIds(account);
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
      setRecords(loadedRecords);

      // Load authorized doctors
      try {
        const docs = await contract.getAuthorizedDoctors(account);
        const doctorDetails = [];
        for (let i = 0; i < docs.length; i++) {
          const docInfo = await contract.doctors(docs[i]);
          doctorDetails.push({ address: docs[i], ...docInfo });
        }
        setAuthorizedDoctors(doctorDetails);
      } catch (e) {
        console.error("Error loading doctors:", e);
      }

      // Load access logs
      try {
        const logs = await contract.getAccessLogs(account);
        setAccessLogs([...logs].reverse());
      } catch (e) {
        console.error("Error loading logs:", e);
      }

    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setLoading(false);
    }
  }, [contract, account]);

  useEffect(() => {
    loadPatientData();
  }, [loadPatientData]);

  const handleGrantAccess = async () => {
    if (!doctorAddress.trim()) {
      toast.error("Please enter a doctor's address");
      return;
    }

    try {
      setLoading(true);
      const tx = await contract.grantAccess(doctorAddress);
      toast.info("Transaction submitted...");
      await tx.wait();
      toast.success("Access granted successfully! ✅");
      setDoctorAddress('');
      await loadPatientData();
    } catch (error) {
      const message = error.reason || error.message || "Failed to grant access";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleRevokeAccess = async (docAddr) => {
    try {
      setLoading(true);
      const tx = await contract.revokeAccess(docAddr);
      toast.info("Transaction submitted...");
      await tx.wait();
      toast.success("Access revoked successfully! 🚫");
      await loadPatientData();
    } catch (error) {
      const message = error.reason || error.message || "Failed to revoke access";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleAddRecord = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const tx = await contract.createRecord(
        account,
        recordForm.recordType,
        recordForm.title,
        recordForm.description,
        recordForm.ipfsHash || '',
        recordForm.dataHash || `hash_${Date.now()}`
      );
      toast.info("Transaction submitted...");
      await tx.wait();
      toast.success("Record created successfully! 📋");
      setShowAddRecord(false);
      setRecordForm({ recordType: '', title: '', description: '', ipfsHash: '', dataHash: '' });
      await loadPatientData();
    } catch (error) {
      const message = error.reason || error.message || "Failed to create record";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeactivateRecord = async (recordId) => {
    try {
      setLoading(true);
      const tx = await contract.deactivateRecord(recordId);
      toast.info("Transaction submitted...");
      await tx.wait();
      toast.success("Record deactivated! 🗑️");
      await loadPatientData();
    } catch (error) {
      const message = error.reason || error.message || "Failed to deactivate record";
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

  const getAuditIcon = (action) => {
    switch (action) {
      case 'CREATE': return '📋';
      case 'GRANT_ACCESS': return '✅';
      case 'REVOKE_ACCESS': return '🚫';
      case 'VIEW': return '👁️';
      default: return '📝';
    }
  };

  const getAuditClass = (action) => {
    switch (action) {
      case 'CREATE': return 'create';
      case 'GRANT_ACCESS': return 'grant';
      case 'REVOKE_ACCESS': return 'revoke';
      default: return 'create';
    }
  };

  return (
    <div className="user-dashboard">
      {/* Patient Info */}
      {patientInfo && (
        <div className="card" style={{ background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1), rgba(6, 182, 212, 0.05))' }}>
          <h2 style={{ marginBottom: '0.5rem' }}>👋 Welcome, {patientInfo.name}</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Blood Group: {patientInfo.bloodGroup} | Allergies: {patientInfo.allergies}
          </p>
        </div>
      )}

      {/* Stats */}
      <div className="stats-row">
        <div className="stat-card">
          <div className="stat-value">{records.length}</div>
          <div className="stat-label">Health Records</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{authorizedDoctors.length}</div>
          <div className="stat-label">Authorized Doctors</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{accessLogs.length}</div>
          <div className="stat-label">Audit Log Entries</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs">
        <button className={`tab ${activeTab === 'records' ? 'active' : ''}`} onClick={() => setActiveTab('records')}>
          📋 My Records
        </button>
        <button className={`tab ${activeTab === 'access' ? 'active' : ''}`} onClick={() => setActiveTab('access')}>
          🔐 Access Control
        </button>
        <button className={`tab ${activeTab === 'audit' ? 'active' : ''}`} onClick={() => setActiveTab('audit')}>
          📊 Audit Trail
        </button>
      </div>

      {/* Records Tab */}
      {activeTab === 'records' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 className="section-title">📋 Health Records</h3>
            <button className="btn btn-secondary btn-sm" onClick={() => setShowAddRecord(true)}>
              + Add Record
            </button>
          </div>

          {records.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📋</div>
              <h3>No Records Yet</h3>
              <p>Your health records will appear here once created by you or your authorized doctors.</p>
            </div>
          ) : (
            <div className="records-grid">
              {records.map((record, idx) => (
                <div className="record-card" key={idx}>
                  <div className="record-header">
                    <span className={`record-type ${getRecordTypeClass(record.recordType)}`}>
                      {record.recordType}
                    </span>
                    <button 
                      className="btn btn-danger btn-sm" 
                      onClick={() => handleDeactivateRecord(record.recordId)}
                      style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }}
                    >
                      🗑️ Remove
                    </button>
                  </div>
                  <div className="record-title">{record.title}</div>
                  <div className="record-description">{record.description}</div>
                  <div className="record-meta">
                    <span>🕐 {formatTimestamp(record.timestamp)}</span>
                    <span>👨‍⚕️ {record.doctor.slice(0, 6)}...{record.doctor.slice(-4)}</span>
                    {record.ipfsHash && <span>📎 IPFS: {record.ipfsHash.slice(0, 10)}...</span>}
                    <span>🔗 Hash: {record.dataHash.slice(0, 10)}...</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Add Record Modal */}
          {showAddRecord && (
            <div className="modal-overlay" onClick={() => setShowAddRecord(false)}>
              <div className="modal" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                  <h3>📋 Add Health Record</h3>
                  <button className="modal-close" onClick={() => setShowAddRecord(false)}>×</button>
                </div>
                <form onSubmit={handleAddRecord}>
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
                      <option value="Self Report">Self Report</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Title *</label>
                    <input
                      type="text"
                      value={recordForm.title}
                      onChange={(e) => setRecordForm({ ...recordForm, title: e.target.value })}
                      placeholder="e.g., Blood Test Results"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Description</label>
                    <textarea
                      value={recordForm.description}
                      onChange={(e) => setRecordForm({ ...recordForm, description: e.target.value })}
                      placeholder="Describe the health record details..."
                    />
                  </div>
                  <div className="form-group">
                    <label>IPFS Hash (optional)</label>
                    <input
                      type="text"
                      value={recordForm.ipfsHash}
                      onChange={(e) => setRecordForm({ ...recordForm, ipfsHash: e.target.value })}
                      placeholder="IPFS hash of the document"
                    />
                  </div>
                  <div style={{ display: 'flex', gap: '1rem' }}>
                    <button type="button" className="btn btn-outline" onClick={() => setShowAddRecord(false)}>Cancel</button>
                    <button type="submit" className="btn btn-secondary btn-full" disabled={loading}>
                      {loading ? <><span className="loading-spinner"></span> Creating...</> : '📋 Create Record'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Access Control Tab */}
      {activeTab === 'access' && (
        <div>
          <h3 className="section-title">🔐 Access Control</h3>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem', fontSize: '0.9rem' }}>
            Grant or revoke access for doctors to view and create your health records.
          </p>
          
          <div className="inline-form">
            <input
              type="text"
              placeholder="Enter doctor's wallet address (0x...)"
              value={doctorAddress}
              onChange={(e) => setDoctorAddress(e.target.value)}
            />
            <button className="btn btn-secondary" onClick={handleGrantAccess} disabled={loading}>
              {loading ? <span className="loading-spinner"></span> : '✅ Grant'}
            </button>
          </div>

          {authorizedDoctors.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">🔐</div>
              <h3>No Authorized Doctors</h3>
              <p>Grant access to doctors to allow them to view and create your health records.</p>
            </div>
          ) : (
            <div className="access-list">
              {authorizedDoctors.map((doc, idx) => (
                <div className="access-item" key={idx}>
                  <div className="access-item-info">
                    <div className="access-item-avatar">🩺</div>
                    <div className="access-item-details">
                      <h4>{doc.name}</h4>
                      <p>{doc.address}</p>
                      <span style={{ fontSize: '0.75rem', color: 'var(--primary-light)' }}>
                        {doc.specialization} • {doc.hospital}
                      </span>
                    </div>
                  </div>
                  <button 
                    className="btn btn-danger btn-sm" 
                    onClick={() => handleRevokeAccess(doc.address)}
                    disabled={loading}
                  >
                    🚫 Revoke
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Audit Trail Tab */}
      {activeTab === 'audit' && (
        <div>
          <h3 className="section-title">📊 Audit Trail</h3>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem', fontSize: '0.9rem' }}>
            Complete immutable log of all actions performed on your health records.
          </p>
          
          {accessLogs.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📊</div>
              <h3>No Activity Yet</h3>
              <p>All actions related to your health records will be logged here.</p>
            </div>
          ) : (
            <div className="audit-log">
              {accessLogs.map((log, idx) => (
                <div className="audit-entry" key={idx}>
                  <div className={`audit-icon ${getAuditClass(log.action)}`}>
                    {getAuditIcon(log.action)}
                  </div>
                  <div className="audit-details">
                    <div className="audit-action">
                      {log.action === 'CREATE' && '📋 Record created'}
                      {log.action === 'GRANT_ACCESS' && '✅ Access granted to doctor'}
                      {log.action === 'REVOKE_ACCESS' && '🚫 Access revoked from doctor'}
                      {log.action === 'VIEW' && '👁️ Record viewed'}
                    </div>
                    <div className="audit-time">
                      By: {log.accessor.slice(0, 6)}...{log.accessor.slice(-4)} • {formatTimestamp(log.timestamp)}
                      {log.recordId > 0 && ` • Record #${log.recordId.toString()}`}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default PatientDashboard;
