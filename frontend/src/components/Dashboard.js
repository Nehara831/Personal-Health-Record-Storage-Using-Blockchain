import React from 'react';

function Dashboard({ onSelectRole, account }) {
  return (
    <div className="dashboard">
      <h2>Choose Your Role</h2>
      <p>Select how you want to use MedChain. This will determine your dashboard and available actions.</p>
      
      <div className="role-selection">
        <div className="role-card patient-card" onClick={() => onSelectRole('patient')}>
          <div className="role-card-icon">👤</div>
          <h3>I'm a Patient</h3>
          <p>Register as a patient to store, manage, and control access to your personal health records on the blockchain.</p>
        </div>
        
        <div className="role-card doctor-card" onClick={() => onSelectRole('doctor')}>
          <div className="role-card-icon">🩺</div>
          <h3>I'm a Doctor</h3>
          <p>Register as a healthcare provider to create and view health records for your authorized patients.</p>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
