// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title FreelanceEscrow
 * @dev A trustless payment system with IPFS deliverables and on-chain reputation.
 */
contract FreelanceEscrow is ReentrancyGuard {
    
    enum JobStatus { Open, InProgress, Submitted, Completed, Disputed }

    struct Job {
        uint256 id;
        address payable client;
        address payable freelancer;
        uint256 amount;
        string ipfsHash; 
        JobStatus status;
        bool isPaid;
    }

    uint256 public jobCount;
    mapping(uint256 => Job) public jobs;
    mapping(address => uint256) public reputation;

    // Events for Frontend/Firebase syncing
    event JobCreated(uint256 indexed jobId, address indexed client, uint256 amount);
    event JobAccepted(uint256 indexed jobId, address indexed freelancer);
    event WorkSubmitted(uint256 indexed jobId, string ipfsHash);
    event PaymentReleased(uint256 indexed jobId, address indexed freelancer, uint256 amount);
    event DisputeOpened(uint256 indexed jobId);

    modifier onlyClient(uint256 _jobId) {
        require(msg.sender == jobs[_jobId].client, "Not the client");
        _;
    }

    modifier onlyFreelancer(uint256 _jobId) {
        require(msg.sender == jobs[_jobId].freelancer, "Not the assigned freelancer");
        _;
    }

    /**
     * @notice Step 1: Client locks funds into the contract
     */
    function createJob() external payable returns (uint256) {
        require(msg.value > 0, "Must lock some payment");

        jobCount++;
        jobs[jobCount] = Job({
            id: jobCount,
            client: payable(msg.sender),
            freelancer: payable(address(0)),
            amount: msg.value,
            ipfsHash: "",
            status: JobStatus.Open,
            isPaid: false
        });

        emit JobCreated(jobCount, msg.sender, msg.value);
        return jobCount;
    }

    /**
     * @notice Step 2: Freelancer claims the job
     */
    function acceptJob(uint256 _jobId) external {
        Job storage job = jobs[_jobId];
        require(job.status == JobStatus.Open, "Job not open");
        require(msg.sender != job.client, "Client cannot be freelancer");

        job.freelancer = payable(msg.sender);
        job.status = JobStatus.InProgress;

        emit JobAccepted(_jobId, msg.sender);
    }
