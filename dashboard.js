// Dashboard Component - Main dashboard view
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useWeb3 } from '../../context/Web3Context';
import { getJobsByClient, getJobsByFreelancer } from '../../services/jobService';
import { getReputation } from '../../services/userService';
import './Dashboard.css';

const Dashboard = () => {
  const { user } = useAuth();
  const { account, formatAddress, contract } = useWeb3();
  const [stats, setStats] = useState({
    activeJobs: 0,
    completed: 0,
    reputation: 0,
    totalEarned: '0'
  });

  useEffect(() => {
    const fetchStats = async () => {
      if (!user?.uid) return;
      
      try {
        // Fetch jobs as client
        const clientResult = await getJobsByClient(user.uid);
        // Fetch jobs as freelancer
        const freelancerResult = await getJobsByFreelancer(user.uid);
        
        let activeJobs = 0;
        let completed = 0;
        let totalEarned = 0;
        
        if (clientResult.success) {
          const clientJobs = clientResult.jobs;
          activeJobs += clientJobs.filter(j => j.status === 'Open' || j.status === 'InProgress' || j.status === 'Submitted').length;
          completed += clientJobs.filter(j => j.status === 'Completed').length;
        }
        
        if (freelancerResult.success) {
          const freelancerJobs = freelancerResult.jobs;
          activeJobs += freelancerJobs.filter(j => j.status === 'InProgress' || j.status === 'Submitted').length;
          const completedFreelancerJobs = freelancerJobs.filter(j => j.status === 'Completed');
          completed += completedFreelancerJobs.length;
          // Calculate total earned from completed freelancer jobs
          totalEarned = completedFreelancerJobs.reduce((sum, job) => {
            return sum + (parseFloat(job.paymentAmount) || 0);
          }, 0);
        }
        
        // Fetch on-chain reputation
        let reputation = 0;
        if (contract && account) {
          const repResult = await getReputation(contract, account);
          reputation = repResult.reputation || 0;
        }
        
        setStats({
          activeJobs,
          completed,
          reputation,
          totalEarned: totalEarned.toFixed(4)
        });
      } catch (err) {
        console.error('Error fetching stats:', err);
      }
    };

    fetchStats();
  }, [user, contract, account]);

  return (
    <div className="dashboard-container">
      <main className="dashboard-main">
        <div className="welcome-section">
          <h2>Welcome, {user?.displayName || 'User'}!</h2>
          <p>Your decentralized freelance platform dashboard</p>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon">📋</div>
            <div className="stat-info">
              <span className="stat-value">{stats.activeJobs}</span>
              <span className="stat-label">Active Jobs</span>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">✅</div>
            <div className="stat-info">
              <span className="stat-value">{stats.completed}</span>
              <span className="stat-label">Completed</span>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">⭐</div>
            <div className="stat-info">
              <span className="stat-value">{stats.reputation}</span>
              <span className="stat-label">Reputation</span>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">💰</div>
            <div className="stat-info">
              <span className="stat-value">{stats.totalEarned} ETH</span>
              <span className="stat-label">Total Earned</span>
            </div>
          </div>
        </div>

        <div className="quick-actions">
          <h3>Quick Actions</h3>
          <div className="action-buttons">
            <Link to="/dashboard/create-job" className="action-btn">
              <span className="action-icon">+</span>
              Create Job
            </Link>
            <Link to="/dashboard/browse-jobs" className="action-btn">
              <span className="action-icon">~</span>
              Browse Jobs
            </Link>
            <Link to="/dashboard/my-jobs" className="action-btn">
              <span className="action-icon">#</span>
              My Jobs
            </Link>
          </div>
        </div>

        <div className="profile-section">
          <h3>Profile Information</h3>
          <div className="profile-info">
            <div className="info-row">
              <span className="info-label">Email:</span>
              <span className="info-value">{user?.email}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Wallet:</span>
              <span className="info-value">
                {user?.walletAddress || account ? 
                  formatAddress(user?.walletAddress || account) : 
                  'Not connected'}
              </span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
