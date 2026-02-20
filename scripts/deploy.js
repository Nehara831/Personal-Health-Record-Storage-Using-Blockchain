const hre = require("hardhat");

async function main() {
  console.log("🏥 Deploying HealthRecordStorage...\n");

  const HealthRecordStorage = await hre.ethers.getContractFactory("HealthRecordStorage");
  const healthRecord = await HealthRecordStorage.deploy();
  await healthRecord.waitForDeployment();

  const address = await healthRecord.getAddress();
  console.log(`✅ HealthRecordStorage deployed to: ${address}`);
  console.log(`📋 Network: ${hre.network.name}`);
  
  // Save the contract address for the frontend
  const fs = require("fs");
  const path = require("path");
  
  const contractsDir = path.join(__dirname, "..", "frontend", "src", "contracts");
  
  if (!fs.existsSync(contractsDir)) {
    fs.mkdirSync(contractsDir, { recursive: true });
  }

  // Save contract address
  fs.writeFileSync(
    path.join(contractsDir, "contract-address.json"),
    JSON.stringify({ HealthRecordStorage: address }, undefined, 2)
  );

  // Save contract ABI
  const artifact = await hre.artifacts.readArtifact("HealthRecordStorage");
  fs.writeFileSync(
    path.join(contractsDir, "HealthRecordStorage.json"),
    JSON.stringify(artifact, null, 2)
  );

  console.log(`\n📁 Contract address and ABI saved to frontend/src/contracts/`);
  console.log("\n🚀 Deployment complete!\n");
  
  // Demo: Register some test data
  const [deployer, patient1, doctor1] = await hre.ethers.getSigners();
  
  console.log("📝 Setting up demo data...");
  
  // Register a patient
  await healthRecord.connect(patient1).registerPatient(
    "Alice Johnson",
    946684800,
    "O+",
    "Penicillin, Pollen"
  );
  console.log(`   ✅ Patient registered: Alice Johnson (${patient1.address})`);
  
  // Register a doctor
  await healthRecord.connect(doctor1).registerDoctor(
    "Dr. Robert Smith",
    "Cardiology",
    "City General Hospital",
    "MD-2024-001"
  );
  console.log(`   ✅ Doctor registered: Dr. Robert Smith (${doctor1.address})`);
  
  // Grant access
  await healthRecord.connect(patient1).grantAccess(doctor1.address);
  console.log(`   ✅ Access granted: Alice → Dr. Smith`);
  
  // Create a health record
  await healthRecord.connect(doctor1).createRecord(
    patient1.address,
    "Lab Report",
    "Complete Blood Count (CBC)",
    "All values within normal range. WBC: 7.5, RBC: 4.8, Hemoglobin: 14.2",
    "QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco",
    "a1b2c3d4e5f6789"
  );
  console.log(`   ✅ Health record created: Complete Blood Count`);
  
  console.log("\n🎉 Demo setup complete!\n");
  console.log("=".repeat(50));
  console.log("Contract Address:", address);
  console.log("Patient Address:", patient1.address);
  console.log("Doctor Address:", doctor1.address);
  console.log("=".repeat(50));
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
