import React, { useState } from 'react';
import { toast } from 'react-toastify';

function PatientRegistration({ contract, account, onComplete, onBack }) {
  const [formData, setFormData] = useState({
    name: '',
    dateOfBirth: '',
    bloodGroup: '',
    allergies: '',
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      toast.error("Name is required");
      return;
    }

    try {
      setLoading(true);
      const dobTimestamp = formData.dateOfBirth 
        ? Math.floor(new Date(formData.dateOfBirth).getTime() / 1000) 
        : 0;
      
      const tx = await contract.registerPatient(
        formData.name,
        dobTimestamp,
        formData.bloodGroup || "Not specified",
        formData.allergies || "None"
      );
      
      toast.info("Transaction submitted. Waiting for confirmation...");
      await tx.wait();
      toast.success("Patient registration successful! 🎉");
      onComplete();
    } catch (error) {
      console.error("Registration error:", error);
      const message = error.reason || error.message || "Registration failed";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="registration">
      <div className="registration-card">
        <div className="registration-header">
          <h2>👤 Patient Registration</h2>
          <p>Register on the blockchain to manage your health records securely</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Full Name *</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Enter your full name"
              required
            />
          </div>

          <div className="form-group">
            <label>Date of Birth</label>
            <input
              type="date"
              name="dateOfBirth"
              value={formData.dateOfBirth}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label>Blood Group</label>
            <select name="bloodGroup" value={formData.bloodGroup} onChange={handleChange}>
              <option value="">Select blood group</option>
              <option value="A+">A+</option>
              <option value="A-">A-</option>
              <option value="B+">B+</option>
              <option value="B-">B-</option>
              <option value="AB+">AB+</option>
              <option value="AB-">AB-</option>
              <option value="O+">O+</option>
              <option value="O-">O-</option>
            </select>
          </div>

          <div className="form-group">
            <label>Known Allergies</label>
            <textarea
              name="allergies"
              value={formData.allergies}
              onChange={handleChange}
              placeholder="List any known allergies (e.g., Penicillin, Pollen)"
              rows="3"
            />
          </div>

          <div className="form-group">
            <label>Wallet Address</label>
            <input type="text" value={account} disabled style={{ opacity: 0.6 }} />
          </div>

          <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
            <button type="button" className="btn btn-outline" onClick={onBack}>
              ← Back
            </button>
            <button type="submit" className="btn btn-secondary btn-full" disabled={loading}>
              {loading ? (
                <><span className="loading-spinner"></span> Registering...</>
              ) : (
                <>✅ Register as Patient</>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default PatientRegistration;
