import React, { useEffect, useState } from 'react';
import './TransactionForm.css';
import { addTransaction } from '../api/blockchain.api';

const TransactionForm = ({ wallet, onTransactionAdded }) => {
  const [formData, setFormData] = useState({
    toAddress: '',
    amount: '',
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    setMessage('');
  }, [wallet?.publicKey]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setMessage('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      if (!wallet?.publicKey || !wallet?.signTransaction) {
        throw new Error('Create a wallet before submitting a transaction');
      }

      const amount = Number(formData.amount);

      if (!Number.isFinite(amount) || amount <= 0) {
        throw new Error('Amount must be a positive number');
      }

      const timestamp = Date.now();
      const signedTransaction = await wallet.signTransaction({
        toAddress: formData.toAddress,
        amount,
        timestamp,
      });

      await addTransaction({
        fromAddress: wallet.publicKey,
        toAddress: formData.toAddress,
        amount,
        signature: signedTransaction.signature,
        timestamp: signedTransaction.timestamp,
      });

      setMessage('Transaction added successfully!');
      setFormData({ toAddress: '', amount: '' });
      onTransactionAdded();
    } catch (err) {
      setMessage(err.message || 'Failed to add transaction');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="transaction-form">
      <h2 className="panel-title">Create Transaction</h2>

      <div className="wallet-summary">
        <span className="wallet-summary-label">Sender Wallet</span>
        <div className="wallet-summary-value">
          {wallet?.publicKey || 'Generate a wallet first'}
        </div>
      </div>
      
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="toAddress">To Address</label>
          <input
            type="text"
            id="toAddress"
            name="toAddress"
            value={formData.toAddress}
            onChange={handleChange}
            placeholder="e.g., address2"
            required
          />
        </div>

        <div className="form-hint">
          The transaction is signed locally with your wallet before it is sent to the API.
        </div>
        
        <div className="form-group">
          <label htmlFor="amount">Amount</label>
          <input
            type="number"
            id="amount"
            name="amount"
            value={formData.amount}
            onChange={handleChange}
            placeholder="e.g., 100"
            step="0.01"
            min="0"
            required
          />
        </div>
        
        {message && (
          <div className={`form-message ${message.includes('success') ? 'success' : 'error'}`}>
            {message}
          </div>
        )}
        
        <button type="submit" className="submit-button" disabled={loading}>
          {loading ? 'Adding...' : 'Add Transaction'}
        </button>
      </form>
    </div>
  );
};

export default TransactionForm;
