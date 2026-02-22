import React, { useState } from 'react';
import { addGovernmentEmployee } from '../blockchain';

const AdminDashboard = ({ account }) => {
  const [employeeAddress, setEmployeeAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');

  const handleAddEmployee = async (e) => {
    e.preventDefault();
    
    if (!employeeAddress) {
      setMessage('Please enter an employee address');
      setMessageType('error');
      return;
    }

    try {
      setLoading(true);
      setMessage('');
      
      await addGovernmentEmployee(employeeAddress);
      
      setMessage(`Successfully added ${employeeAddress} as government employee`);
      setMessageType('success');
      setEmployeeAddress('');
    } catch (error) {
      setMessage(`Failed to add employee: ${error.message}`);
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dashboard">
      <h2>Admin Dashboard</h2>
      <p>Welcome, Admin! You can manage government employees from here.</p>
      
      {message && (
        <div className={messageType === 'error' ? 'error' : 'success'}>
          {message}
        </div>
      )}

      <div className="form-section">
        <h3>Add Government Employee</h3>
        <form onSubmit={handleAddEmployee}>
          <div className="form-group">
            <label htmlFor="employeeAddress">Employee Wallet Address:</label>
            <input
              type="text"
              id="employeeAddress"
              value={employeeAddress}
              onChange={(e) => setEmployeeAddress(e.target.value)}
              placeholder="0x..."
              disabled={loading}
            />
          </div>
          <button type="submit" className="btn" disabled={loading}>
            {loading && <span className="loading-spinner"></span>}
            Add Employee
          </button>
        </form>
      </div>

      <div className="info">
        <h4>Admin Privileges:</h4>
        <ul>
          <li>Add government employees who can verify land registrations</li>
          <li>Remove government employees (feature can be added)</li>
          <li>Monitor system activity</li>
        </ul>
      </div>

      <div className="info">
        <h4>How to use:</h4>
        <ol>
          <li>Get the wallet address from the person who will be a government employee</li>
          <li>Enter their address in the form above</li>
          <li>Click "Add Employee" and confirm the transaction in MetaMask</li>
          <li>The employee can now verify land registrations</li>
        </ol>
      </div>
    </div>
  );
};

export default AdminDashboard;