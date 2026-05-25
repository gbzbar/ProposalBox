// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract ProposalBox {
    enum Status { Open, Approved, Rejected }

    struct Proposal {
        address author;
        string title;
        string description;
        string category;
        uint256 budget;
        Status status;
        uint256 upvotes;
        uint256 downvotes;
        uint256 createdAt;
    }

    address public admin;
    Proposal[] public proposals;
    mapping(uint256 => mapping(address => bool)) public hasVoted;
    mapping(address => uint256[]) private myProposals;

    constructor() { admin = msg.sender; }

    function submit(string calldata title, string calldata description, string calldata category, uint256 budget) external returns (uint256) {
        uint256 id = proposals.length;
        proposals.push(Proposal(msg.sender, title, description, category, budget, Status.Open, 0, 0, block.timestamp));
        myProposals[msg.sender].push(id);
        return id;
    }

    function vote(uint256 id, bool upvote) external {
        require(!hasVoted[id][msg.sender], "Already voted");
        require(proposals[id].status == Status.Open, "Not open");
        hasVoted[id][msg.sender] = true;
        if (upvote) proposals[id].upvotes++;
        else proposals[id].downvotes++;
    }

    function decide(uint256 id, bool approve) external {
        require(msg.sender == admin, "Admin only");
        require(proposals[id].status == Status.Open, "Not open");
        proposals[id].status = approve ? Status.Approved : Status.Rejected;
    }

    function getProposal(uint256 id) external view returns (Proposal memory) { return proposals[id]; }
    function getMyProposals() external view returns (uint256[] memory) { return myProposals[msg.sender]; }
    function getRecent(uint256 count) external view returns (Proposal[] memory) {
        uint256 total = proposals.length;
        uint256 n = count > total ? total : count;
        Proposal[] memory result = new Proposal[](n);
        for (uint256 i = 0; i < n; i++) result[i] = proposals[total - 1 - i];
        return result;
    }
    function totalProposals() external view returns (uint256) { return proposals.length; }
}
