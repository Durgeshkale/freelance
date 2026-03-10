// Create Job Component
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useWeb3 } from '../../context/Web3Context';
import { createJob } from '../../services/jobService';
import './Jobs.css';

const CATEGORIES = [
  'Web Development',
  'Mobile Development',
  'Smart Contract Development',
  'UI/UX Design',
  'Content Writing',
  'Digital Marketing',
  'AI and ML',
  'Data Analysis',
  'Other'
];

const CreateJob = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { account, contract, connectWallet, isConnecting } = useWeb3();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'Web Development',
    skills: '',
    deadline: '',
    paymentAmount: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const validateForm = () => {
    if (!formData.title.trim()) {
      setError('Job title is required');
      return false;
    }
    if (!formData.description.trim()) {
      setError('Job description is required');
      return false;
    }
    if (!formData.paymentAmount || parseFloat(formData.paymentAmount) <= 0) {
      setError('Payment amount must be greater than 0');
      return false;
    }
    if (parseFloat(formData.paymentAmount) < 0.001) {
      setError('Minimum payment is 0.001 ETH');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Check wallet connection
    if (!account) {
      setError('Please connect your wallet first');
      return;
    }

    if (!contract) {
      setError('Contract not initialized. Please reconnect your wallet.');
      return;
    }

    if (!validateForm()) return;

    setIsSubmitting(true);

    try {
      const jobData = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        category: formData.category,
        skills: formData.skills.split(',').map(s => s.trim()).filter(s => s),
        deadline: formData.deadline || null
      };

      const result = await createJob(
        contract,
        jobData,
        formData.paymentAmount,
        user.uid,
        account,
        user.displayName || user.email || 'Unknown'
      );

      if (result.success) {
        setSuccess(`Job created successfully! Transaction: ${result.transactionHash.slice(0, 10)}...`);
        setTimeout(() => {
          navigate('/dashboard/my-jobs');
        }, 2000);
      } else {
        setError(result.error);
      }
    } catch (err) {
      setError(err.message || 'Failed to create job');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConnectWallet = async () => {
    await connectWallet();
  };

  return (
    <div className="create-job-container">
      <div className="create-job-card">
        <div className="card-header">
          <h2>Create New Job</h2>
          <p>Post a job and lock payment in escrow</p>
        </div>

        {!account && (
          <div className="wallet-warning">
            <div className="warning-icon">!</div>
            <div className="warning-content">
              <p>Wallet not connected</p>
              <span>Connect your MetaMask wallet to create a job and lock payment</span>
            </div>
            <button 
              onClick={handleConnectWallet}
              className="btn-connect-small"
              disabled={isConnecting}
            >
              {isConnecting ? 'Connecting...' : 'Connect Wallet'}
            </button>
          </div>
        )}

        {error && <div className="error-message">{error}</div>}
        {success && <div className="success-message">{success}</div>}

        <form onSubmit={handleSubmit} className="job-form">
          <div className="form-group">
            <label htmlFor="title">Job Title *</label>
            <input
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g., Build a DeFi Dashboard"
              disabled={isSubmitting}
              maxLength={100}
            />
          </div>

          <div className="form-group">
            <label htmlFor="description">Description *</label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Describe the job requirements, deliverables, and any specific details..."
              rows={6}
              disabled={isSubmitting}
              maxLength={2000}
            />
            <span className="char-count">{formData.description.length}/2000</span>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="category">Category</label>
              <select
                id="category"
                name="category"
                value={formData.category}
                onChange={handleChange}
                disabled={isSubmitting}
              >
                {CATEGORIES.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="deadline">Deadline (Optional)</label>
              <input
                type="date"
                id="deadline"
                name="deadline"
                value={formData.deadline}
                onChange={handleChange}
                disabled={isSubmitting}
                min={new Date().toISOString().split('T')[0]}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="skills">Required Skills (comma separated)</label>
            <input
              type="text"
              id="skills"
              name="skills"
              value={formData.skills}
              onChange={handleChange}
              placeholder="e.g., React, Solidity, Web3.js"
              disabled={isSubmitting}
            />
          </div>

          <div className="form-group payment-group">
            <label htmlFor="paymentAmount">Payment Amount (ETH) *</label>
            <div className="payment-input-wrapper">
              <input
                type="number"
                id="paymentAmount"
                name="paymentAmount"
                value={formData.paymentAmount}
                onChange={handleChange}
                placeholder="0.00"
                step="0.001"
                min="0.001"
                disabled={isSubmitting}
              />
              <span className="eth-label">ETH</span>
            </div>
            <span className="payment-note">
              This amount will be locked in the smart contract escrow
            </span>
          </div>

          <div className="form-actions">
            <button 
              type="button" 
              className="btn-secondary"
              onClick={() => navigate('/dashboard')}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="btn-primary"
              disabled={isSubmitting || !account}
            >
              {isSubmitting ? 'Creating Job...' : 'Create Job & Lock Payment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateJob;
