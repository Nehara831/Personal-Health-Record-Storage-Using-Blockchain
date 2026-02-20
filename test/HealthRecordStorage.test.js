const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("HealthRecordStorage", function () {
  let healthRecord;
  let owner, patient1, patient2, doctor1, doctor2, unauthorized;

  beforeEach(async function () {
    [owner, patient1, patient2, doctor1, doctor2, unauthorized] = await ethers.getSigners();
    
    const HealthRecordStorage = await ethers.getContractFactory("HealthRecordStorage");
    healthRecord = await HealthRecordStorage.deploy();
    await healthRecord.waitForDeployment();
  });

  // ========================================
  // Registration Tests
  // ========================================
  describe("Patient Registration", function () {
    it("Should register a new patient", async function () {
      await healthRecord.connect(patient1).registerPatient(
        "John Doe",
        946684800, // Jan 1, 2000
        "O+",
        "Penicillin"
      );

      const patient = await healthRecord.patients(patient1.address);
      expect(patient.name).to.equal("John Doe");
      expect(patient.bloodGroup).to.equal("O+");
      expect(patient.allergies).to.equal("Penicillin");
      expect(patient.isRegistered).to.equal(true);
    });

    it("Should emit PatientRegistered event", async function () {
      await expect(
        healthRecord.connect(patient1).registerPatient("John Doe", 946684800, "O+", "None")
      ).to.emit(healthRecord, "PatientRegistered");
    });

    it("Should not allow duplicate patient registration", async function () {
      await healthRecord.connect(patient1).registerPatient("John Doe", 946684800, "O+", "None");
      
      await expect(
        healthRecord.connect(patient1).registerPatient("John Doe", 946684800, "O+", "None")
      ).to.be.revertedWith("Patient already registered");
    });

    it("Should not allow empty name", async function () {
      await expect(
        healthRecord.connect(patient1).registerPatient("", 946684800, "O+", "None")
      ).to.be.revertedWith("Name cannot be empty");
    });

    it("Should increment total patients count", async function () {
      await healthRecord.connect(patient1).registerPatient("John Doe", 946684800, "O+", "None");
      await healthRecord.connect(patient2).registerPatient("Jane Doe", 946684800, "A+", "None");
      
      expect(await healthRecord.getTotalPatients()).to.equal(2);
    });
  });

  describe("Doctor Registration", function () {
    it("Should register a new doctor", async function () {
      await healthRecord.connect(doctor1).registerDoctor(
        "Dr. Smith",
        "Cardiology",
        "City Hospital",
        "MD12345"
      );

      const doctor = await healthRecord.doctors(doctor1.address);
      expect(doctor.name).to.equal("Dr. Smith");
      expect(doctor.specialization).to.equal("Cardiology");
      expect(doctor.hospital).to.equal("City Hospital");
      expect(doctor.licenseNumber).to.equal("MD12345");
      expect(doctor.isRegistered).to.equal(true);
    });

    it("Should emit DoctorRegistered event", async function () {
      await expect(
        healthRecord.connect(doctor1).registerDoctor("Dr. Smith", "Cardiology", "City Hospital", "MD12345")
      ).to.emit(healthRecord, "DoctorRegistered");
    });

    it("Should not allow duplicate doctor registration", async function () {
      await healthRecord.connect(doctor1).registerDoctor("Dr. Smith", "Cardiology", "City Hospital", "MD12345");
      
      await expect(
        healthRecord.connect(doctor1).registerDoctor("Dr. Smith", "Cardiology", "City Hospital", "MD12345")
      ).to.be.revertedWith("Doctor already registered");
    });

    it("Should not allow a patient to register as doctor", async function () {
      await healthRecord.connect(patient1).registerPatient("John Doe", 946684800, "O+", "None");
      
      await expect(
        healthRecord.connect(patient1).registerDoctor("Dr. John", "General", "Hospital", "MD99999")
      ).to.be.revertedWith("Address registered as patient");
    });

    it("Should not allow a doctor to register as patient", async function () {
      await healthRecord.connect(doctor1).registerDoctor("Dr. Smith", "Cardiology", "City Hospital", "MD12345");
      
      await expect(
        healthRecord.connect(doctor1).registerPatient("Smith", 946684800, "O+", "None")
      ).to.be.revertedWith("Address registered as doctor");
    });
  });

  // ========================================
  // Access Control Tests
  // ========================================
  describe("Access Control", function () {
    beforeEach(async function () {
      await healthRecord.connect(patient1).registerPatient("John Doe", 946684800, "O+", "None");
      await healthRecord.connect(doctor1).registerDoctor("Dr. Smith", "Cardiology", "City Hospital", "MD12345");
      await healthRecord.connect(doctor2).registerDoctor("Dr. Jones", "Neurology", "General Hospital", "MD67890");
    });

    it("Should grant access to a doctor", async function () {
      await healthRecord.connect(patient1).grantAccess(doctor1.address);
      
      expect(await healthRecord.hasAccess(patient1.address, doctor1.address)).to.equal(true);
    });

    it("Should emit AccessGranted event", async function () {
      await expect(
        healthRecord.connect(patient1).grantAccess(doctor1.address)
      ).to.emit(healthRecord, "AccessGranted");
    });

    it("Should revoke access from a doctor", async function () {
      await healthRecord.connect(patient1).grantAccess(doctor1.address);
      await healthRecord.connect(patient1).revokeAccess(doctor1.address);
      
      expect(await healthRecord.hasAccess(patient1.address, doctor1.address)).to.equal(false);
    });

    it("Should emit AccessRevoked event", async function () {
      await healthRecord.connect(patient1).grantAccess(doctor1.address);
      
      await expect(
        healthRecord.connect(patient1).revokeAccess(doctor1.address)
      ).to.emit(healthRecord, "AccessRevoked");
    });

    it("Should not allow granting access twice", async function () {
      await healthRecord.connect(patient1).grantAccess(doctor1.address);
      
      await expect(
        healthRecord.connect(patient1).grantAccess(doctor1.address)
      ).to.be.revertedWith("Access already granted");
    });

    it("Should return authorized doctors list", async function () {
      await healthRecord.connect(patient1).grantAccess(doctor1.address);
      await healthRecord.connect(patient1).grantAccess(doctor2.address);
      
      const authorizedDocs = await healthRecord.connect(patient1).getAuthorizedDoctors(patient1.address);
      expect(authorizedDocs.length).to.equal(2);
    });
  });

  // ========================================
  // Health Record Tests
  // ========================================
  describe("Health Records", function () {
    beforeEach(async function () {
      await healthRecord.connect(patient1).registerPatient("John Doe", 946684800, "O+", "None");
      await healthRecord.connect(doctor1).registerDoctor("Dr. Smith", "Cardiology", "City Hospital", "MD12345");
      await healthRecord.connect(patient1).grantAccess(doctor1.address);
    });

    it("Should create a new health record by authorized doctor", async function () {
      await healthRecord.connect(doctor1).createRecord(
        patient1.address,
        "Lab Report",
        "Blood Test Results",
        "Complete blood count test results",
        "QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco",
        "abc123hash"
      );

      const record = await healthRecord.connect(patient1).getRecord(0);
      expect(record.title).to.equal("Blood Test Results");
      expect(record.recordType).to.equal("Lab Report");
      expect(record.patient).to.equal(patient1.address);
      expect(record.doctor).to.equal(doctor1.address);
      expect(record.isActive).to.equal(true);
    });

    it("Should allow patient to create their own record", async function () {
      await healthRecord.connect(patient1).createRecord(
        patient1.address,
        "Self Report",
        "Symptom Log",
        "Headache for 3 days",
        "",
        "xyz789hash"
      );

      const record = await healthRecord.connect(patient1).getRecord(0);
      expect(record.title).to.equal("Symptom Log");
    });

    it("Should emit RecordCreated event", async function () {
      await expect(
        healthRecord.connect(doctor1).createRecord(
          patient1.address, "Diagnosis", "Flu Diagnosis", "Seasonal flu", "", "hash123"
        )
      ).to.emit(healthRecord, "RecordCreated");
    });

    it("Should not allow unauthorized doctor to create record", async function () {
      await healthRecord.connect(doctor2).registerDoctor("Dr. Jones", "Neurology", "General Hospital", "MD67890");
      
      await expect(
        healthRecord.connect(doctor2).createRecord(
          patient1.address, "Lab Report", "Test", "Test desc", "", "hash"
        )
      ).to.be.revertedWith("Not authorized to access this patient's records");
    });

    it("Should not allow unauthorized access to records", async function () {
      await healthRecord.connect(doctor1).createRecord(
        patient1.address, "Lab Report", "Blood Test", "CBC", "", "hash123"
      );
      
      await expect(
        healthRecord.connect(unauthorized).getRecord(0)
      ).to.be.revertedWith("Not authorized to view this record");
    });

    it("Should return patient record IDs", async function () {
      await healthRecord.connect(doctor1).createRecord(
        patient1.address, "Lab Report", "Test 1", "Desc", "", "hash1"
      );
      await healthRecord.connect(doctor1).createRecord(
        patient1.address, "Prescription", "Test 2", "Desc", "", "hash2"
      );

      const recordIds = await healthRecord.connect(patient1).getPatientRecordIds(patient1.address);
      expect(recordIds.length).to.equal(2);
    });

    it("Should deactivate a record", async function () {
      await healthRecord.connect(doctor1).createRecord(
        patient1.address, "Lab Report", "Blood Test", "CBC", "", "hash123"
      );
      
      await healthRecord.connect(patient1).deactivateRecord(0);
      
      await expect(
        healthRecord.connect(patient1).getRecord(0)
      ).to.be.revertedWith("Record does not exist or is inactive");
    });

    it("Should verify record integrity", async function () {
      await healthRecord.connect(doctor1).createRecord(
        patient1.address, "Lab Report", "Blood Test", "CBC", "", "hash123"
      );
      
      expect(await healthRecord.verifyRecordIntegrity(0, "hash123")).to.equal(true);
      expect(await healthRecord.verifyRecordIntegrity(0, "wronghash")).to.equal(false);
    });
  });

  // ========================================
  // Audit Trail Tests
  // ========================================
  describe("Audit Trail", function () {
    beforeEach(async function () {
      await healthRecord.connect(patient1).registerPatient("John Doe", 946684800, "O+", "None");
      await healthRecord.connect(doctor1).registerDoctor("Dr. Smith", "Cardiology", "City Hospital", "MD12345");
    });

    it("Should log access grant", async function () {
      await healthRecord.connect(patient1).grantAccess(doctor1.address);
      
      const logs = await healthRecord.connect(patient1).getAccessLogs(patient1.address);
      expect(logs.length).to.equal(1);
      expect(logs[0].action).to.equal("GRANT_ACCESS");
    });

    it("Should log record creation", async function () {
      await healthRecord.connect(patient1).grantAccess(doctor1.address);
      await healthRecord.connect(doctor1).createRecord(
        patient1.address, "Lab Report", "Blood Test", "CBC", "", "hash123"
      );
      
      const logs = await healthRecord.connect(patient1).getAccessLogs(patient1.address);
      expect(logs.length).to.equal(2); // 1 grant + 1 create
      expect(logs[1].action).to.equal("CREATE");
    });

    it("Should not allow unauthorized users to view logs", async function () {
      await expect(
        healthRecord.connect(unauthorized).getAccessLogs(patient1.address)
      ).to.be.revertedWith("Not authorized");
    });
  });

  // ========================================
  // Utility Tests
  // ========================================
  describe("Utility Functions", function () {
    it("Should correctly identify patients and doctors", async function () {
      await healthRecord.connect(patient1).registerPatient("John Doe", 946684800, "O+", "None");
      await healthRecord.connect(doctor1).registerDoctor("Dr. Smith", "Cardiology", "City Hospital", "MD12345");
      
      expect(await healthRecord.isPatient(patient1.address)).to.equal(true);
      expect(await healthRecord.isDoctor(doctor1.address)).to.equal(true);
      expect(await healthRecord.isPatient(unauthorized.address)).to.equal(false);
      expect(await healthRecord.isDoctor(unauthorized.address)).to.equal(false);
    });

    it("Should track total records", async function () {
      await healthRecord.connect(patient1).registerPatient("John Doe", 946684800, "O+", "None");
      await healthRecord.connect(doctor1).registerDoctor("Dr. Smith", "Cardiology", "City Hospital", "MD12345");
      await healthRecord.connect(patient1).grantAccess(doctor1.address);
      
      await healthRecord.connect(doctor1).createRecord(
        patient1.address, "Lab Report", "Test", "Desc", "", "hash"
      );
      
      expect(await healthRecord.getTotalRecords()).to.equal(1);
    });
  });
});
