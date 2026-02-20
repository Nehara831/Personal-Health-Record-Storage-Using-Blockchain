// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";

contract HealthRecordStorage is AccessControl {
    
    bytes32 public constant ADMIN_ROLE = DEFAULT_ADMIN_ROLE;

    struct Patient {
        address patientAddress;
        string name;
        uint256 dateOfBirth;
        string bloodGroup;
        string allergies;
        bool isRegistered;
        uint256 registeredAt;
    }

    struct Doctor {
        address doctorAddress;
        string name;
        string specialization;
        string hospital;
        string licenseNumber;
        bool isRegistered;
        uint256 registeredAt;
    }

    struct HealthRecord {
        uint256 recordId;
        address patient;
        address doctor;
        string recordType;
        string title;
        string description;
        string ipfsHash;
        string dataHash;
        uint256 timestamp;
        bool isActive;
    }

    struct AccessLog {
        address accessor;
        uint256 recordId;
        string action;
        uint256 timestamp;
    }

    uint256 private _recordIdCounter;
    
    mapping(address => Patient) public patients;
    mapping(address => uint256[]) private patientRecordIds;
    mapping(address => Doctor) public doctors;
    mapping(uint256 => HealthRecord) public healthRecords;
    mapping(address => mapping(address => bool)) private accessPermissions;
    mapping(address => address[]) private authorizedDoctors;
    mapping(address => AccessLog[]) private accessLogs;
    
    address[] private allPatients;
    address[] private allDoctors;

    event PatientRegistered(address indexed patient, string name, uint256 timestamp);
    event DoctorRegistered(address indexed doctor, string name, string specialization, uint256 timestamp);
    event RecordCreated(uint256 indexed recordId, address indexed patient, address indexed doctor, string recordType, uint256 timestamp);
    event RecordUpdated(uint256 indexed recordId, address indexed updatedBy, uint256 timestamp);
    event AccessGranted(address indexed patient, address indexed doctor, uint256 timestamp);
    event AccessRevoked(address indexed patient, address indexed doctor, uint256 timestamp);
    event RecordAccessed(uint256 indexed recordId, address indexed accessor, uint256 timestamp);

    modifier onlyRegisteredPatient() {
        require(patients[msg.sender].isRegistered, "Not a registered patient");
        _;
    }

    modifier onlyRegisteredDoctor() {
        require(doctors[msg.sender].isRegistered, "Not a registered doctor");
        _;
    }

    modifier onlyAuthorized(address _patient) {
        require(
            msg.sender == _patient || accessPermissions[_patient][msg.sender],
            "Not authorized to access this patient's records"
        );
        _;
    }

    constructor() {
        _grantRole(ADMIN_ROLE, msg.sender);
    }

    function registerPatient(
        string memory _name,
        uint256 _dateOfBirth,
        string memory _bloodGroup,
        string memory _allergies
    ) external {
        require(!patients[msg.sender].isRegistered, "Patient already registered");
        require(!doctors[msg.sender].isRegistered, "Address registered as doctor");
        require(bytes(_name).length > 0, "Name cannot be empty");

        patients[msg.sender] = Patient({
            patientAddress: msg.sender,
            name: _name,
            dateOfBirth: _dateOfBirth,
            bloodGroup: _bloodGroup,
            allergies: _allergies,
            isRegistered: true,
            registeredAt: block.timestamp
        });

        allPatients.push(msg.sender);
        emit PatientRegistered(msg.sender, _name, block.timestamp);
    }

    function registerDoctor(
        string memory _name,
        string memory _specialization,
        string memory _hospital,
        string memory _licenseNumber
    ) external {
        require(!doctors[msg.sender].isRegistered, "Doctor already registered");
        require(!patients[msg.sender].isRegistered, "Address registered as patient");
        require(bytes(_name).length > 0, "Name cannot be empty");
        require(bytes(_licenseNumber).length > 0, "License number required");

        doctors[msg.sender] = Doctor({
            doctorAddress: msg.sender,
            name: _name,
            specialization: _specialization,
            hospital: _hospital,
            licenseNumber: _licenseNumber,
            isRegistered: true,
            registeredAt: block.timestamp
        });

        allDoctors.push(msg.sender);
        emit DoctorRegistered(msg.sender, _name, _specialization, block.timestamp);
    }

    function grantAccess(address _doctor) external onlyRegisteredPatient {
        require(doctors[_doctor].isRegistered, "Doctor not registered");
        require(!accessPermissions[msg.sender][_doctor], "Access already granted");

        accessPermissions[msg.sender][_doctor] = true;
        authorizedDoctors[msg.sender].push(_doctor);

        accessLogs[msg.sender].push(AccessLog({
            accessor: _doctor,
            recordId: 0,
            action: "GRANT_ACCESS",
            timestamp: block.timestamp
        }));

        emit AccessGranted(msg.sender, _doctor, block.timestamp);
    }

    function revokeAccess(address _doctor) external onlyRegisteredPatient {
        require(accessPermissions[msg.sender][_doctor], "Access not granted");

        accessPermissions[msg.sender][_doctor] = false;
        
        address[] storage docs = authorizedDoctors[msg.sender];
        for (uint256 i = 0; i < docs.length; i++) {
            if (docs[i] == _doctor) {
                docs[i] = docs[docs.length - 1];
                docs.pop();
                break;
            }
        }

        accessLogs[msg.sender].push(AccessLog({
            accessor: _doctor,
            recordId: 0,
            action: "REVOKE_ACCESS",
            timestamp: block.timestamp
        }));

        emit AccessRevoked(msg.sender, _doctor, block.timestamp);
    }

    function hasAccess(address _patient, address _doctor) external view returns (bool) {
        return accessPermissions[_patient][_doctor];
    }

    function getAuthorizedDoctors(address _patient) external view onlyAuthorized(_patient) returns (address[] memory) {
        return authorizedDoctors[_patient];
    }

    function createRecord(
        address _patient,
        string memory _recordType,
        string memory _title,
        string memory _description,
        string memory _ipfsHash,
        string memory _dataHash
    ) external onlyAuthorized(_patient) {
        require(patients[_patient].isRegistered, "Patient not registered");
        require(bytes(_title).length > 0, "Title cannot be empty");
        require(bytes(_recordType).length > 0, "Record type cannot be empty");

        uint256 newRecordId = _recordIdCounter;
        _recordIdCounter++;

        healthRecords[newRecordId] = HealthRecord({
            recordId: newRecordId,
            patient: _patient,
            doctor: msg.sender,
            recordType: _recordType,
            title: _title,
            description: _description,
            ipfsHash: _ipfsHash,
            dataHash: _dataHash,
            timestamp: block.timestamp,
            isActive: true
        });

        patientRecordIds[_patient].push(newRecordId);

        accessLogs[_patient].push(AccessLog({
            accessor: msg.sender,
            recordId: newRecordId,
            action: "CREATE",
            timestamp: block.timestamp
        }));

        emit RecordCreated(newRecordId, _patient, msg.sender, _recordType, block.timestamp);
    }

    function getRecord(uint256 _recordId) external view returns (HealthRecord memory) {
        HealthRecord memory record = healthRecords[_recordId];
        require(record.isActive, "Record does not exist or is inactive");
        require(
            msg.sender == record.patient || accessPermissions[record.patient][msg.sender] || hasRole(ADMIN_ROLE, msg.sender),
            "Not authorized to view this record"
        );
        return record;
    }

    function getPatientRecordIds(address _patient) external view onlyAuthorized(_patient) returns (uint256[] memory) {
        return patientRecordIds[_patient];
    }

    function getPatientRecordCount(address _patient) external view returns (uint256) {
        return patientRecordIds[_patient].length;
    }

    function deactivateRecord(uint256 _recordId) external {
        require(healthRecords[_recordId].patient == msg.sender, "Only patient can deactivate");
        require(healthRecords[_recordId].isActive, "Record already inactive");
        healthRecords[_recordId].isActive = false;
        emit RecordUpdated(_recordId, msg.sender, block.timestamp);
    }

    function getAccessLogs(address _patient) external view returns (AccessLog[] memory) {
        require(msg.sender == _patient || hasRole(ADMIN_ROLE, msg.sender), "Not authorized");
        return accessLogs[_patient];
    }

    function getAccessLogCount(address _patient) external view returns (uint256) {
        require(msg.sender == _patient || hasRole(ADMIN_ROLE, msg.sender), "Not authorized");
        return accessLogs[_patient].length;
    }

    function getTotalPatients() external view returns (uint256) {
        return allPatients.length;
    }

    function getTotalDoctors() external view returns (uint256) {
        return allDoctors.length;
    }

    function getTotalRecords() external view returns (uint256) {
        return _recordIdCounter;
    }

    function isPatient(address _addr) external view returns (bool) {
        return patients[_addr].isRegistered;
    }

    function isDoctor(address _addr) external view returns (bool) {
        return doctors[_addr].isRegistered;
    }

    function verifyRecordIntegrity(uint256 _recordId, string memory _dataHash) external view returns (bool) {
        require(healthRecords[_recordId].isActive, "Record inactive");
        return keccak256(abi.encodePacked(healthRecords[_recordId].dataHash)) == keccak256(abi.encodePacked(_dataHash));
    }
}
