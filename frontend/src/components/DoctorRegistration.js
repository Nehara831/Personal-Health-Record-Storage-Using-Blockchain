import React, { useState } from 'react';
import { toast } from 'react-toastify';

function DoctorRegistration({ contract, account, onComplete, onBack }) {
  const [formData, setFormData] = useState({
    name: '',
    specialization: '',
    hospital: '',
    licenseNumber: '',
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.name.trim() || !formData.licenseNumber.trim()) {
      toast.error("Name and License Number are required");
      return;
    }

    try {
      setLoading(true);
      
      const tx = await contract.registerDoctor(
        formData.name,
        formData.specialization || "General",
        formData.hospital || "Not specified",
        formData.licenseNumber
      );
      
      toast.info("Transaction submitted. Waiting for confirmation...");
      await tx.wait();
      toast.success("Doctor registration successful! 🎉");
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
          <h2>🩺 Doctor Registration</h2>
          <p>Register as a healthcare provider on the blockchain</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Full Name *</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Enter your full name (e.g., Dr. John Smith)"
              required
            />
          </div>

          <div className="form-group">
            <label>Specialization</label>
            <select name="specialization" value={formData.specialization} onChange={handleChange}>
              <option value="">Select specialization</option>
              <option value="General Practice">General Practice</option>
              <option value="Cardiology">Cardiology</option>
              <option value="Neurology">Neurology</option>
              <option value="Orthopedics">Orthopedics</option>
              <option value="Pediatrics">Pediatrics</option>
              <option value="Dermatology">Dermatology</option>
              <option value="Psychiatry">Psychiatry</option>
              <option value="Oncology">Oncology</option>
              <option value="Radiology">Radiology</option>
              <option value="Surgery">Surgery</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div className="form-group">
            <label>Hospital / Clinic</label>
            <input
              type="text"
              name="hospital"
              value={formData.hospital}
              onChange={handleChange}
              placeholder="Enter hospital or clinic name"
            />
          </div>

          <div className="form-group">
            <label>Medical License Number *</label>
            <input
              type="text"
              name="licenseNumber"
              value={formData.licenseNumber}
              onChange={handleChange}
              placeholder="Enter your medical license number"
              required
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
            <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
              {loading ? (
                <><span className="loading-spinner"></span> Registering...</>
              ) : (
                <>✅ Register as Doctor</>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default DoctorRegistration;
