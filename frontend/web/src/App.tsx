import { ConnectButton } from '@rainbow-me/rainbowkit';
import '@rainbow-me/rainbowkit/styles.css';
import React, { useEffect, useState } from "react";
import { getContractReadOnly, getContractWithSigner } from "./components/useContract";
import "./App.css";
import { useAccount } from 'wagmi';
import { useFhevm, useEncrypt, useDecrypt } from '../fhevm-sdk/src';

interface SentimentData {
  id: string;
  name: string;
  encryptedValue: number;
  publicValue1: number;
  publicValue2: number;
  description: string;
  creator: string;
  timestamp: number;
  isVerified: boolean;
  decryptedValue: number;
  sentimentColor: string;
}

const App: React.FC = () => {
  const { address, isConnected } = useAccount();
  const [loading, setLoading] = useState(true);
  const [sentiments, setSentiments] = useState<SentimentData[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creatingSentiment, setCreatingSentiment] = useState(false);
  const [transactionStatus, setTransactionStatus] = useState<{ visible: boolean; status: "pending" | "success" | "error"; message: string; }>({ 
    visible: false, 
    status: "pending" as const, 
    message: "" 
  });
  const [newSentimentData, setNewSentimentData] = useState({ name: "", sentiment: "", description: "" });
  const [selectedSentiment, setSelectedSentiment] = useState<SentimentData | null>(null);
  const [globalSentiment, setGlobalSentiment] = useState(50);
  const [contractAddress, setContractAddress] = useState("");
  const [fhevmInitializing, setFhevmInitializing] = useState(false);
  const { status, initialize, isInitialized } = useFhevm();
  const { encrypt, isEncrypting} = useEncrypt();
  const { verifyDecryption, isDecrypting: fheIsDecrypting } = useDecrypt();
  const [sentimentChart, setSentimentChart] = useState<number[]>([]);
  const [showIntro, setShowIntro] = useState(true);

  useEffect(() => {
    const initFhevmAfterConnection = async () => {
      if (!isConnected || isInitialized || fhevmInitializing) return;
      try {
        setFhevmInitializing(true);
        await initialize();
      } catch (error) {
        console.error('Failed to initialize FHEVM:', error);
        setTransactionStatus({ 
          visible: true, 
          status: "error", 
          message: "FHEVM initialization failed." 
        });
        setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      } finally {
        setFhevmInitializing(false);
      }
    };
    initFhevmAfterConnection();
  }, [isConnected, isInitialized, initialize, fhevmInitializing]);

  useEffect(() => {
    const loadDataAndContract = async () => {
      try {
        await loadData();
        if (isConnected) {
          const contract = await getContractReadOnly();
          if (contract) setContractAddress(await contract.getAddress());
        }
      } catch (error) {
        console.error('Failed to load data:', error);
      } finally {
        setLoading(false);
      }
    };
    loadDataAndContract();
  }, [isConnected]);

  const loadData = async () => {
    setIsRefreshing(true);
    try {
      const contract = await getContractReadOnly();
      if (!contract) {
        setSentiments([]);
        return;
      }
      const businessIds = await contract.getAllBusinessIds();
      const sentimentsList: SentimentData[] = [];
      for (const businessId of businessIds) {
        try {
          const businessData = await contract.getBusinessData(businessId);
          const sentimentValue = Number(businessData.decryptedValue) || 0;
          const color = getSentimentColor(sentimentValue);
          sentimentsList.push({
            id: businessId,
            name: businessData.name,
            encryptedValue: 0,
            publicValue1: Number(businessData.publicValue1) || 0,
            publicValue2: Number(businessData.publicValue2) || 0,
            description: businessData.description,
            creator: businessData.creator,
            timestamp: Number(businessData.timestamp),
            isVerified: businessData.isVerified,
            decryptedValue: sentimentValue,
            sentimentColor: color
          });
        } catch (e) {
          console.error('Error loading business data:', e);
        }
      }
      setSentiments(sentimentsList);
      updateGlobalSentiment(sentimentsList);
      updateSentimentChart(sentimentsList);
    } catch (e) {
      console.error('Failed to load data from blockchain:', e);
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "Failed to load data from blockchain" 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      setSentiments([]);
    } finally { 
      setIsRefreshing(false); 
    }
  };

  const updateGlobalSentiment = (data: SentimentData[]) => {
    if (data.length === 0) {
      setGlobalSentiment(50);
      return;
    }
    const total = data.reduce((sum, item) => sum + item.decryptedValue, 0);
    setGlobalSentiment(Math.round(total / data.length));
  };

  const updateSentimentChart = (data: SentimentData[]) => {
    const chart = new Array(10).fill(0);
    data.forEach(item => {
      const index = Math.min(9, Math.floor(item.decryptedValue / 10));
      chart[index]++;
    });
    setSentimentChart(chart);
  };

  const getSentimentColor = (value: number) => {
    const hue = (value / 100) * 240;
    return `hsl(${hue}, 100%, 50%)`;
  };

  const handleCreateClick = () => {
    if (!isConnected) {
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "Please connect your wallet" 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return;
    }
    if (!isInitialized || fhevmInitializing) {
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "FHEVM initializing..." 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return;
    }
    setShowCreateModal(true);
  };

  const createSentiment = async () => {
    if (!isConnected || !address) { 
      setTransactionStatus({ visible: true, status: "error", message: "Connect wallet first" });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return; 
    }
    if (!isInitialized) {
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "FHEVM not initialized" 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return;
    }
    setCreatingSentiment(true);
    setTransactionStatus({ visible: true, status: "pending", message: "Creating sentiment with FHE..." });
    try {
      const contract = await getContractWithSigner();
      if (!contract) throw new Error("No contract");
      const sentimentValue = parseInt(newSentimentData.sentiment) || 0;
      const businessId = `sentiment-${Date.now()}`;
      const encryptedResult = await encrypt(contractAddress, address, sentimentValue);
      const tx = await contract.createBusinessData(
        businessId,
        newSentimentData.name,
        encryptedResult.encryptedData,
        encryptedResult.proof,
        0,
        0,
        newSentimentData.description
      );
      setTransactionStatus({ visible: true, status: "pending", message: "Waiting for transaction..." });
      await tx.wait();
      setTransactionStatus({ visible: true, status: "success", message: "Sentiment created!" });
      setTimeout(() => {
        setTransactionStatus({ visible: false, status: "pending", message: "" });
      }, 2000);
      await loadData();
      setShowCreateModal(false);
      setNewSentimentData({ name: "", sentiment: "", description: "" });
    } catch (e: any) {
      const errorMessage = e.message?.includes("user rejected transaction") 
        ? "Transaction rejected" 
        : "Submission failed: " + (e.message || "Unknown error");
      setTransactionStatus({ visible: true, status: "error", message: errorMessage });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
    } finally { 
      setCreatingSentiment(false); 
    }
  };

  const handleDecryptClick = async (businessId: string) => {
    if (!isConnected) {
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "Connect wallet to decrypt" 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return null;
    }
    if (!isInitialized) {
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "FHEVM not initialized" 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return null;
    }
    return await decryptData(businessId);
  };

  const decryptData = async (businessId: string): Promise<number | null> => {
    if (!isConnected || !address) { 
      setTransactionStatus({ visible: true, status: "error", message: "Connect wallet first" });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return null; 
    }
    try {
      const contractRead = await getContractReadOnly();
      if (!contractRead) return null;
      const businessData = await contractRead.getBusinessData(businessId);
      if (businessData.isVerified) {
        const storedValue = Number(businessData.decryptedValue) || 0;
        setTransactionStatus({ 
          visible: true, 
          status: "success", 
          message: "Data already verified" 
        });
        setTimeout(() => {
          setTransactionStatus({ visible: false, status: "pending", message: "" });
        }, 2000);
        return storedValue;
      }
      const contractWrite = await getContractWithSigner();
      if (!contractWrite) return null;
      const encryptedValueHandle = await contractRead.getEncryptedValue(businessId);
      const result = await verifyDecryption(
        [encryptedValueHandle],
        contractAddress,
        (abiEncodedClearValues: string, decryptionProof: string) => 
          contractWrite.verifyDecryption(businessId, abiEncodedClearValues, decryptionProof)
      );
      setTransactionStatus({ visible: true, status: "pending", message: "Verifying decryption..." });
      const clearValue = result.decryptionResult.clearValues[encryptedValueHandle];
      await loadData();
      setTransactionStatus({ visible: true, status: "success", message: "Data verified!" });
      setTimeout(() => {
        setTransactionStatus({ visible: false, status: "pending", message: "" });
      }, 2000);
      return Number(clearValue);
    } catch (e: any) { 
      if (e.message?.includes("Data already verified")) {
        setTransactionStatus({ 
          visible: true, 
          status: "success", 
          message: "Data already verified" 
        });
        setTimeout(() => {
          setTransactionStatus({ visible: false, status: "pending", message: "" });
        }, 2000);
        await loadData();
        return null;
      }
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "Decryption failed: " + (e.message || "Unknown error") 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return null; 
    }
  };

  const handleCheckAvailable = async () => {
    try {
      const contract = await getContractReadOnly();
      if (!contract) throw new Error("No contract");
      const available = await contract.isAvailable();
      if (available) {
        setTransactionStatus({ visible: true, status: "success", message: "FHE Contract is available" });
        setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 2000);
      }
    } catch (e) {
      console.error('Check available failed:', e);
    }
  };

  const renderSentimentSphere = () => {
    const sphereColor = getSentimentColor(globalSentiment);
    return (
      <div className="sentiment-sphere-container">
        <div 
          className="sentiment-sphere" 
          style={{ 
            background: `radial-gradient(circle at 30% 30%, ${sphereColor}, rgba(0,0,0,0.8))`,
            boxShadow: `0 0 60px ${sphereColor}, inset 0 0 40px rgba(255,255,255,0.3)`
          }}
        >
          <div className="sphere-value">{globalSentiment}</div>
          <div className="sphere-label">Global Sentiment</div>
        </div>
      </div>
    );
  };

  const renderSentimentChart = () => {
    const max = Math.max(...sentimentChart, 1);
    return (
      <div className="chart-container">
        <h3>Sentiment Distribution</h3>
        <div className="chart-bars">
          {sentimentChart.map((value, index) => (
            <div key={index} className="chart-bar">
              <div 
                className="bar-fill" 
                style={{ 
                  height: `${(value / max) * 100}%`,
                  background: getSentimentColor(index * 10 + 5)
                }}
              >
                <span className="bar-value">{value}</span>
              </div>
              <div className="bar-label">{index * 10}-{(index + 1) * 10}</div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  if (loading) return (
    <div className="loading-screen">
      <div className="fhe-spinner"></div>
      <p>Loading encrypted sentiment system...</p>
    </div>
  );

  return (
    <div className="app-container" style={{ background: `linear-gradient(135deg, hsl(${globalSentiment * 2.4}, 100%, 10%), hsl(${globalSentiment * 2.4}, 100%, 5%))` }}>
      <header className="app-header">
        <div className="logo">
          <h1>Private Community Sentiment</h1>
        </div>
        <div className="header-actions">
          <button onClick={handleCheckAvailable} className="check-btn">
            Check FHE
          </button>
          <button onClick={handleCreateClick} className={`create-btn ${!isConnected || !isInitialized ? 'disabled' : ''}`}>
            + Add Sentiment
          </button>
          <div className="wallet-connect-wrapper">
            <ConnectButton accountStatus="address" chainStatus="icon" showBalance={false}/>
          </div>
        </div>
      </header>
      <div className="main-content">
        {showIntro && (
          <div className="intro-panel">
            <div className="intro-content">
              <h2>FHE Sentiment Analysis</h2>
              <p>Analyze encrypted Discord/Telegram messages with Fully Homomorphic Encryption. Sentiment scores are processed privately while preserving data confidentiality.</p>
              <div className="intro-features">
                <div className="feature">🔐 Encrypted Text Analysis</div>
                <div className="feature">📊 FHE Heatmap Generation</div>
                <div className="feature">🔄 Anonymous Keyword Aggregation</div>
                <div className="feature">🛡️ Anti-Manipulation Protection</div>
              </div>
              <button onClick={() => setShowIntro(false)} className="close-intro">Got it</button>
            </div>
          </div>
        )}
        <div className="center-sphere">
          {renderSentimentSphere()}
        </div>
        <div className="content-grid">
          <div className="panel">
            <h3>Sentiment Analytics</h3>
            {renderSentimentChart()}
            <div className="stats-grid">
              <div className="stat">
                <div className="stat-label">Total Records</div>
                <div className="stat-value">{sentiments.length}</div>
              </div>
              <div className="stat">
                <div className="stat-label">Verified Data</div>
                <div className="stat-value">{sentiments.filter(s => s.isVerified).length}</div>
              </div>
              <div className="stat">
                <div className="stat-label">Avg Score</div>
                <div className="stat-value">{sentiments.length > 0 ? (sentiments.reduce((a, b) => a + b.decryptedValue, 0) / sentiments.length).toFixed(1) : "0"}</div>
              </div>
            </div>
          </div>
          <div className="panel">
            <div className="panel-header">
              <h3>Sentiment Records</h3>
              <button onClick={loadData} className="refresh-btn" disabled={isRefreshing}>
                {isRefreshing ? "Refreshing..." : "Refresh"}
              </button>
            </div>
            <div className="sentiment-list">
              {sentiments.length === 0 ? (
                <div className="empty-list">
                  <p>No sentiment data yet</p>
                  <button onClick={handleCreateClick} className="create-btn">
                    Create First Record
                  </button>
                </div>
              ) : (
                sentiments.map((item) => (
                  <div 
                    className={`sentiment-item ${selectedSentiment?.id === item.id ? "selected" : ""}`} 
                    key={item.id}
                    onClick={() => setSelectedSentiment(item)}
                  >
                    <div className="sentiment-header">
                      <span className="sentiment-name">{item.name}</span>
                      <span className="sentiment-score" style={{ color: item.sentimentColor }}>{item.decryptedValue}</span>
                    </div>
                    <div className="sentiment-meta">
                      <span>{item.creator.substring(0, 6)}...{item.creator.substring(38)}</span>
                      <span>{new Date(item.timestamp * 1000).toLocaleDateString()}</span>
                    </div>
                    <div className="sentiment-status">
                      {item.isVerified ? "✅ Verified" : "🔒 Encrypted"}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
        {selectedSentiment && (
          <div className="detail-panel">
            <div className="detail-header">
              <h3>Sentiment Details</h3>
              <button onClick={() => setSelectedSentiment(null)} className="close-detail">×</button>
            </div>
            <div className="detail-content">
              <div className="detail-row">
                <span>Name:</span>
                <strong>{selectedSentiment.name}</strong>
              </div>
              <div className="detail-row">
                <span>Creator:</span>
                <strong>{selectedSentiment.creator}</strong>
              </div>
              <div className="detail-row">
                <span>Date:</span>
                <strong>{new Date(selectedSentiment.timestamp * 1000).toLocaleString()}</strong>
              </div>
              <div className="detail-row">
                <span>Description:</span>
                <strong>{selectedSentiment.description}</strong>
              </div>
              <div className="detail-row">
                <span>Sentiment Score:</span>
                <strong style={{ color: selectedSentiment.sentimentColor }}>{selectedSentiment.decryptedValue}</strong>
              </div>
              <div className="detail-row">
                <span>Status:</span>
                <strong>{selectedSentiment.isVerified ? "Verified on-chain" : "Encrypted, not verified"}</strong>
              </div>
              {!selectedSentiment.isVerified && isConnected && (
                <button 
                  onClick={() => handleDecryptClick(selectedSentiment.id)}
                  className="verify-btn"
                  disabled={fheIsDecrypting}
                >
                  {fheIsDecrypting ? "Verifying..." : "Verify Decryption"}
                </button>
              )}
            </div>
          </div>
        )}
        <div className="faq-panel">
          <h3>FAQ</h3>
          <div className="faq-item">
            <div className="faq-question">How does FHE protect my data?</div>
            <div className="faq-answer">FHE allows computation on encrypted data without decryption, ensuring privacy throughout the sentiment analysis process.</div>
          </div>
          <div className="faq-item">
            <div className="faq-question">Is my data stored on-chain?</div>
            <div className="faq-answer">Only encrypted data and proofs are stored on-chain. The decryption happens locally in your browser.</div>
          </div>
          <div className="faq-item">
            <div className="faq-question">How is sentiment calculated?</div>
            <div className="faq-answer">Sentiment scores are integer values (0-100) encrypted with FHE, allowing private aggregation and analysis.</div>
          </div>
        </div>
      </div>
      {showCreateModal && (
        <div className="modal-overlay">
          <div className="create-modal">
            <div className="modal-header">
              <h2>Add Encrypted Sentiment</h2>
              <button onClick={() => setShowCreateModal(false)} className="close-modal">×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Record Name</label>
                <input 
                  type="text" 
                  value={newSentimentData.name} 
                  onChange={(e) => setNewSentimentData({...newSentimentData, name: e.target.value})} 
                  placeholder="Enter name..." 
                />
              </div>
              <div className="form-group">
                <label>Sentiment Score (0-100)</label>
                <input 
                  type="number" 
                  min="0" 
                  max="100" 
                  value={newSentimentData.sentiment} 
                  onChange={(e) => setNewSentimentData({...newSentimentData, sentiment: e.target.value})} 
                  placeholder="Enter sentiment score..." 
                />
                <div className="data-type-label">FHE Encrypted Integer</div>
              </div>
              <div className="form-group">
                <label>Description</label>
                <input 
                  type="text" 
                  value={newSentimentData.description} 
                  onChange={(e) => setNewSentimentData({...newSentimentData, description: e.target.value})} 
                  placeholder="Enter description..." 
                />
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => setShowCreateModal(false)} className="cancel-btn">Cancel</button>
              <button 
                onClick={createSentiment} 
                disabled={creatingSentiment || isEncrypting || !newSentimentData.name || !newSentimentData.sentiment} 
                className="submit-btn"
              >
                {creatingSentiment || isEncrypting ? "Encrypting..." : "Create Encrypted Record"}
              </button>
            </div>
          </div>
        </div>
      )}
      {transactionStatus.visible && (
        <div className="transaction-modal">
          <div className="transaction-content">
            <div className={`transaction-icon ${transactionStatus.status}`}>
              {transactionStatus.status === "pending" && <div className="fhe-spinner"></div>}
              {transactionStatus.status === "success" && <div className="success-icon">✓</div>}
              {transactionStatus.status === "error" && <div className="error-icon">✗</div>}
            </div>
            <div className="transaction-message">{transactionStatus.message}</div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;