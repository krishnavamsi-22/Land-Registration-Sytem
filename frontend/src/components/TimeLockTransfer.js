import React, { useState, useEffect } from 'react';
import { getTimeLockInfo, executeTransfer } from '../blockchain';

const TimeLockTransfer = ({ landId, onUpdate }) => {
  const [timeLock, setTimeLock] = useState(null);
  const [timeRemaining, setTimeRemaining] = useState('');
  const [canExecute, setCanExecute] = useState(false);

  useEffect(() => {
    if (landId) {
      loadTimeLockInfo();
      const interval = setInterval(updateTimeRemaining, 1000);
      return () => clearInterval(interval);
    }
  }, [landId]);

  const loadTimeLockInfo = async () => {
    try {
      const info = await getTimeLockInfo(landId);
      if (info && info.landId > 0 && !info.executed) {
        setTimeLock(info);
      }
    } catch (error) {
      console.error('Error loading time lock info:', error);
    }
  };

  const updateTimeRemaining = () => {
    if (!timeLock) return;

    const now = Math.floor(Date.now() / 1000);
    const remaining = timeLock.unlockTime - now;

    if (remaining <= 0) {
      setTimeRemaining('Ready to execute');
      setCanExecute(true);
    } else {
      const days = Math.floor(remaining / 86400);
      const hours = Math.floor((remaining % 86400) / 3600);
      const minutes = Math.floor((remaining % 3600) / 60);
      const seconds = remaining % 60;
      setTimeRemaining(`${days}d ${hours}h ${minutes}m ${seconds}s`);
      setCanExecute(false);
    }
  };

  const handleExecuteTransfer = async () => {
    try {
      await executeTransfer(landId);
      alert('Transfer executed successfully!');
      setTimeLock(null);
      if (onUpdate) onUpdate();
    } catch (error) {
      alert('Failed to execute transfer: ' + error.message);
    }
  };

  if (!timeLock) {
    return null;
  }

  return (
    <div style={styles.container}>
      <h3>⏱ Time-Locked Transfer</h3>
      <div style={styles.info}>
        <p><strong>From:</strong> {timeLock.from.substring(0, 20)}...</p>
        <p><strong>To:</strong> {timeLock.to.substring(0, 20)}...</p>
        <p><strong>Unlock Time:</strong> {new Date(timeLock.unlockTime * 1000).toLocaleString()}</p>
        <div style={canExecute ? styles.ready : styles.waiting}>
          <p><strong>Status:</strong> {timeRemaining}</p>
        </div>
      </div>
      {canExecute && (
        <button onClick={handleExecuteTransfer} style={styles.button}>
          Execute Transfer Now
        </button>
      )}
      {!canExecute && (
        <p style={styles.note}>
          This transfer is in a cooling period to allow time for legal verification and prevent fraudulent transfers.
        </p>
      )}
    </div>
  );
};

const styles = {
  container: {
    marginTop: '20px',
    padding: '20px',
    border: '2px solid #17a2b8',
    borderRadius: '8px',
    backgroundColor: '#d1ecf1'
  },
  info: {
    marginTop: '15px',
    marginBottom: '15px'
  },
  ready: {
    padding: '15px',
    backgroundColor: '#d4edda',
    color: '#155724',
    borderRadius: '4px',
    marginTop: '10px',
    textAlign: 'center',
    fontSize: '18px',
    fontWeight: 'bold'
  },
  waiting: {
    padding: '15px',
    backgroundColor: '#fff3cd',
    color: '#856404',
    borderRadius: '4px',
    marginTop: '10px',
    textAlign: 'center',
    fontSize: '18px',
    fontWeight: 'bold'
  },
  button: {
    width: '100%',
    padding: '12px',
    backgroundColor: '#28a745',
    color: '#fff',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '16px',
    fontWeight: 'bold'
  },
  note: {
    marginTop: '10px',
    fontSize: '13px',
    color: '#0c5460',
    textAlign: 'center',
    fontStyle: 'italic'
  }
};

export default TimeLockTransfer;
