pragma solidity ^0.8.24;

import { FHE, euint32, externalEuint32 } from "@fhevm/solidity/lib/FHE.sol";
import { ZamaEthereumConfig } from "@fhevm/solidity/config/ZamaConfig.sol";

contract FHEMoodGauge is ZamaEthereumConfig {
    
    struct MoodData {
        string source;                  
        euint32 encryptedMood;         
        uint256 timestamp;             
        uint32 decryptedMood;          
        bool isVerified;               
    }
    
    mapping(string => MoodData) public moodData;
    string[] public moodIds;
    
    event MoodDataCreated(string indexed moodId, address indexed creator);
    event DecryptionVerified(string indexed moodId, uint32 decryptedMood);
    
    constructor() ZamaEthereumConfig() {
    }
    
    function createMoodData(
        string calldata moodId,
        string calldata source,
        externalEuint32 encryptedMood,
        bytes calldata inputProof
    ) external {
        require(bytes(moodData[moodId].source).length == 0, "Mood data already exists");
        require(FHE.isInitialized(FHE.fromExternal(encryptedMood, inputProof)), "Invalid encrypted input");
        
        moodData[moodId] = MoodData({
            source: source,
            encryptedMood: FHE.fromExternal(encryptedMood, inputProof),
            timestamp: block.timestamp,
            decryptedMood: 0,
            isVerified: false
        });
        
        FHE.allowThis(moodData[moodId].encryptedMood);
        FHE.makePubliclyDecryptable(moodData[moodId].encryptedMood);
        
        moodIds.push(moodId);
        emit MoodDataCreated(moodId, msg.sender);
    }
    
    function verifyDecryption(
        string calldata moodId, 
        bytes memory abiEncodedClearValue,
        bytes memory decryptionProof
    ) external {
        require(bytes(moodData[moodId].source).length > 0, "Mood data does not exist");
        require(!moodData[moodId].isVerified, "Data already verified");
        
        bytes32[] memory cts = new bytes32[](1);
        cts[0] = FHE.toBytes32(moodData[moodId].encryptedMood);
        
        FHE.checkSignatures(cts, abiEncodedClearValue, decryptionProof);
        
        uint32 decodedValue = abi.decode(abiEncodedClearValue, (uint32));
        
        moodData[moodId].decryptedMood = decodedValue;
        moodData[moodId].isVerified = true;
        
        emit DecryptionVerified(moodId, decodedValue);
    }
    
    function getEncryptedMood(string calldata moodId) external view returns (euint32) {
        require(bytes(moodData[moodId].source).length > 0, "Mood data does not exist");
        return moodData[moodId].encryptedMood;
    }
    
    function getMoodData(string calldata moodId) external view returns (
        string memory source,
        uint256 timestamp,
        bool isVerified,
        uint32 decryptedMood
    ) {
        require(bytes(moodData[moodId].source).length > 0, "Mood data does not exist");
        MoodData storage data = moodData[moodId];
        
        return (
            data.source,
            data.timestamp,
            data.isVerified,
            data.decryptedMood
        );
    }
    
    function getAllMoodIds() external view returns (string[] memory) {
        return moodIds;
    }
    
    function isAvailable() public pure returns (bool) {
        return true;
    }
}