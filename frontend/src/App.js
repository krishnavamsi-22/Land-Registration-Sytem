import React, { useState, useEffect } from 'react';
import { connectWallet, getCurrentAccount, getUserRoles, setupAccountChangeListener } from './blockchain';
import AdminDashboard from './components/AdminDashboard';
import SellerDashboard from './components/SellerDashboard';
import GovernmentDashboard from './components/GovernmentDashboard';
import BuyerDashboard from './components/BuyerDashboard';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import './App.css';

function App() {
  const [account, setAccount] = useState(null);
  const [roles, setRoles] = useState({ isAdmin: false, isGovernment: false, isSeller: false, isBuyer: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('buyer');

  useEffect(() => {
    initializeApp();
    setupAccountChangeListener(handleAccountChange);
  }, []);

  const initializeApp = async () => {
    try {
      setLoading(true);
      const currentAccount = await getCurrentAccount();
      
      if (currentAccount) {
        setAccount(currentAccount);
        const userRoles = await getUserRoles(currentAccount);
        setRoles(userRoles);
        
        // Set default active tab based on roles
        if (userRoles.isAdmin) {
          setActiveTab('admin');
        } else if (userRoles.isGovernment) {
          setActiveTab('government');
        } else {
          setActiveTab('buyer');
        }
      }
    } catch (error) {
      console.error('Failed to initialize app:', error);
      setError('Failed to initialize application');
    } finally {
      setLoading(false);
    }
  };

  const handleAccountChange = async (newAccount) => {
    console.log('Account changed to:', newAccount);
    if (newAccount) {
      setAccount(newAccount);
      const userRoles = await getUserRoles(newAccount);
      console.log('New account roles:', userRoles);
      setRoles(userRoles);
      setError('');
    } else {
      setAccount(null);
      setRoles({ isAdmin: false, isGovernment: false, isSeller: false, isBuyer: false });
    }
  };

  const handleConnectWallet = async () => {
    try {
      setLoading(true);
      setError('');
      const connectedAccount = await connectWallet();
      setAccount(connectedAccount);
      const userRoles = await getUserRoles(connectedAccount);
      setRoles(userRoles);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const renderDashboard = () => {
    switch (activeTab) {
      case 'admin':
        return <AdminDashboard account={account} />;
      case 'seller':
        return <SellerDashboard account={account} />;
      case 'government':
        return <GovernmentDashboard account={account} />;
      case 'buyer':
      default:
        return <BuyerDashboard account={account} />;
    }
  };

  if (loading) {
    return (
      <div className="app">
        <div className="loading">
          <h2>Loading...</h2>
          <p>Initializing blockchain connection...</p>
        </div>
      </div>
    );
  }

  if (!account) {
    return (
      <div className="app">
        <div className="connect-wallet">
          <h1>Land Registry System</h1>
          <p>Connect your MetaMask wallet to get started</p>
          {error && <div className="error">{error}</div>}
          <button onClick={handleConnectWallet} className="connect-btn">
            Connect MetaMask
          </button>
          <div className="requirements">
            <h3>Requirements:</h3>
            <ul>
              <li>MetaMask browser extension installed</li>
              <li>Connected to Hardhat local network (Chain ID: 31337)</li>
              <li>Some test ETH for transactions</li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="colored"
      />
      <header className="app-header">
        <h1>Land Registry System</h1>
        <div className="account-info">
          <span>Connected: {account.slice(0, 6)}...{account.slice(-4)}</span>
          <div className="roles">
            {roles.isAdmin && <span className="role admin">Admin</span>}
            {roles.isGovernment && <span className="role government">Government</span>}
          </div>
        </div>
      </header>

      <nav className="nav-tabs">
        <button 
          className={`tab ${activeTab === 'buyer' ? 'active' : ''}`}
          onClick={() => setActiveTab('buyer')}
        >
          🛒 Buy Land
        </button>
        
        <button 
          className={`tab ${activeTab === 'seller' ? 'active' : ''}`}
          onClick={() => setActiveTab('seller')}
        >
          📋 Sell Land
        </button>
        
        {roles.isGovernment && (
          <button 
            className={`tab ${activeTab === 'government' ? 'active' : ''}`}
            onClick={() => setActiveTab('government')}
          >
            Government
          </button>
        )}
        
        {roles.isAdmin && (
          <button 
            className={`tab ${activeTab === 'admin' ? 'active' : ''}`}
            onClick={() => setActiveTab('admin')}
          >
            Admin
          </button>
        )}
      </nav>

      <main className="main-content">
        {error && <div className="error">{error}</div>}
        {renderDashboard()}
      </main>
    </div>
  );
}

export default App;