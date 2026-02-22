import React, { useState, useEffect } from 'react';
import { getAllLands, getLandDocuments, verifyDocument } from '../blockchain';

const DocumentVerification = ({ onUpdate }) => {
  const [landsWithDocs, setLandsWithDocs] = useState([]);
  const [selectedLand, setSelectedLand] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadLandsWithDocuments();
  }, []);

  const loadLandsWithDocuments = async () => {
    try {
      setLoading(true);
      const lands = await getAllLands();
      
      const landsData = [];
      for (const land of lands) {
        const docs = await getLandDocuments(land.id);
        const unverifiedDocs = docs.filter(doc => !doc.verified);
        if (unverifiedDocs.length > 0) {
          landsData.push({
            ...land,
            unverifiedCount: unverifiedDocs.length,
            totalDocs: docs.length
          });
        }
      }
      
      setLandsWithDocs(landsData);
    } catch (error) {
      console.error('Error loading lands:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleViewDocuments = async (land) => {
    try {
      const docs = await getLandDocuments(land.id);
      setDocuments(docs);
      setSelectedLand(land);
    } catch (error) {
      alert('Failed to load documents: ' + error.message);
    }
  };

  const handleVerifyDocument = async (landId, docIndex) => {
    try {
      await verifyDocument(landId, docIndex);
      alert('Document verified successfully!');
      
      const docs = await getLandDocuments(landId);
      setDocuments(docs);
      loadLandsWithDocuments();
      if (onUpdate) onUpdate();
    } catch (error) {
      alert('Failed to verify document: ' + error.message);
    }
  };

  return (
    <div style={styles.container}>
      <h2>Document Verification</h2>
      <p>Review and verify land documents for authenticity</p>

      {loading && <p>Loading...</p>}

      {landsWithDocs.length === 0 && !loading && (
        <div style={styles.info}>
          <p>No documents pending verification</p>
        </div>
      )}

      {!selectedLand ? (
        <div>
          <h3>Lands with Unverified Documents ({landsWithDocs.length})</h3>
          <table style={styles.table}>
            <thead>
              <tr>
                <th>Land ID</th>
                <th>Location</th>
                <th>Owner</th>
                <th>Unverified Docs</th>
                <th>Total Docs</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {landsWithDocs.map((land) => (
                <tr key={land.id}>
                  <td>{land.id}</td>
                  <td>{land.location}</td>
                  <td>{land.owner.substring(0, 10)}...</td>
                  <td style={styles.warning}>{land.unverifiedCount}</td>
                  <td>{land.totalDocs}</td>
                  <td>
                    <button onClick={() => handleViewDocuments(land)} style={styles.button}>
                      Review Documents
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div>
          <button onClick={() => setSelectedLand(null)} style={styles.backButton}>
            ← Back to List
          </button>
          
          <h3>Documents for Land #{selectedLand.id}</h3>
          <p><strong>Location:</strong> {selectedLand.location}</p>
          <p><strong>Owner:</strong> {selectedLand.owner}</p>

          <table style={styles.table}>
            <thead>
              <tr>
                <th>Version</th>
                <th>Type</th>
                <th>Hash</th>
                <th>Upload Date</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {documents.map((doc, index) => (
                <tr key={index}>
                  <td>{doc.version}</td>
                  <td>{doc.documentType}</td>
                  <td title={doc.documentHash}>{doc.documentHash.substring(0, 15)}...</td>
                  <td>{new Date(doc.uploadTime * 1000).toLocaleDateString()}</td>
                  <td>
                    {doc.verified ? (
                      <span style={styles.verified}>✓ Verified</span>
                    ) : (
                      <span style={styles.pending}>⏳ Pending</span>
                    )}
                  </td>
                  <td>
                    {!doc.verified && (
                      <button
                        onClick={() => handleVerifyDocument(selectedLand.id, index)}
                        style={styles.verifyButton}
                      >
                        Verify
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div style={styles.info}>
            <h4>Verification Guidelines:</h4>
            <ul>
              <li>Check document authenticity against official records</li>
              <li>Verify document type matches content</li>
              <li>Ensure document hash is correct</li>
              <li>Confirm document is legally valid</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};

const styles = {
  container: {
    padding: '20px'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    marginTop: '20px'
  },
  button: {
    padding: '8px 16px',
    backgroundColor: '#007bff',
    color: '#fff',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer'
  },
  backButton: {
    padding: '8px 16px',
    backgroundColor: '#6c757d',
    color: '#fff',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    marginBottom: '20px'
  },
  verifyButton: {
    padding: '6px 12px',
    backgroundColor: '#28a745',
    color: '#fff',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer'
  },
  verified: {
    color: '#28a745',
    fontWeight: 'bold'
  },
  pending: {
    color: '#ffc107',
    fontWeight: 'bold'
  },
  warning: {
    color: '#dc3545',
    fontWeight: 'bold'
  },
  info: {
    backgroundColor: '#f8f9fa',
    padding: '15px',
    borderRadius: '4px',
    marginTop: '20px'
  }
};

export default DocumentVerification;
