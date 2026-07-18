// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract ProofFlowEscrow is ReentrancyGuard {
    enum AgreementStatus {
        Created,
        Funded,
        Submitted,
        RevisionRequested,
        Completed,
        Cancelled
    }
    struct Agreement {
        uint256 id;
        string projectTitle;
        address payable freelancer;
        address client;
        uint256 amount;
        uint256 deadline;
        string deliveryURI;
        string revisionURI;
        AgreementStatus status;
        uint256 createdAt;
        uint256 fundedAt;
        uint256 submittedAt;
        uint256 completedAt;
    }

    error InvalidAgreementId();
    error ZeroAddress();
    error SelfDealingNotAllowed();
    error InvalidAmount();
    error InvalidDeadline();
    error InvalidStringLength();
    error NotFreelancer();
    error NotClient();
    error InvalidState();
    error IncorrectPayment();
    error NothingToWithdraw();
    error TransferFailed();
    event AgreementCreated(
        uint256 indexed agreementId,
        address indexed freelancer,
        address indexed client,
        uint256 amount,
        uint256 deadline
    );
    event AgreementFunded(
        uint256 indexed agreementId,
        address indexed client,
        uint256 amount
    );
    event WorkSubmitted(uint256 indexed agreementId, string deliveryURI);
    event RevisionRequested(uint256 indexed agreementId, string revisionURI);
    event WorkResubmitted(uint256 indexed agreementId, string deliveryURI);
    event AgreementCompleted(uint256 indexed agreementId);
    event PaymentReleased(
        uint256 indexed agreementId,
        address indexed freelancer,
        uint256 amount
    );
    event PaymentDeferred(
        uint256 indexed agreementId,
        address indexed freelancer,
        uint256 amount
    );
    event PaymentWithdrawn(address indexed recipient, uint256 amount);
    event AgreementCancelled(uint256 indexed agreementId);

    mapping(uint256 => Agreement) private agreements;
    mapping(address => uint256[]) private freelancerIds;
    mapping(address => uint256[]) private clientIds;
    mapping(address => uint256) public withdrawable;
    uint256 private count;

    function createAgreement(
        string calldata title,
        address client,
        uint256 amount,
        uint256 deadline
    ) external returns (uint256 id) {
        _validString(title, 100);
        if (client == address(0)) revert ZeroAddress();
        if (client == msg.sender) revert SelfDealingNotAllowed();
        if (amount == 0) revert InvalidAmount();
        if (deadline <= block.timestamp) revert InvalidDeadline();
        id = count++;
        agreements[id] = Agreement(
            id,
            title,
            payable(msg.sender),
            client,
            amount,
            deadline,
            "",
            "",
            AgreementStatus.Created,
            block.timestamp,
            0,
            0,
            0
        );
        freelancerIds[msg.sender].push(id);
        clientIds[client].push(id);
        emit AgreementCreated(id, msg.sender, client, amount, deadline);
    }
    function fundAgreement(uint256 id) external payable {
        Agreement storage a = _get(id);
        _client(a);
        _state(a, AgreementStatus.Created);
        if (msg.value != a.amount) revert IncorrectPayment();
        a.status = AgreementStatus.Funded;
        a.fundedAt = block.timestamp;
        emit AgreementFunded(id, msg.sender, msg.value);
    }
    function submitWork(uint256 id, string calldata uri) external {
        Agreement storage a = _get(id);
        _freelancer(a);
        _state(a, AgreementStatus.Funded);
        _validString(uri, 256);
        a.deliveryURI = uri;
        a.status = AgreementStatus.Submitted;
        a.submittedAt = block.timestamp;
        emit WorkSubmitted(id, uri);
    }
    function requestRevision(uint256 id, string calldata uri) external {
        Agreement storage a = _get(id);
        _client(a);
        _state(a, AgreementStatus.Submitted);
        _validString(uri, 256);
        a.revisionURI = uri;
        a.status = AgreementStatus.RevisionRequested;
        emit RevisionRequested(id, uri);
    }
    function resubmitWork(uint256 id, string calldata uri) external {
        Agreement storage a = _get(id);
        _freelancer(a);
        _state(a, AgreementStatus.RevisionRequested);
        _validString(uri, 256);
        a.deliveryURI = uri;
        a.status = AgreementStatus.Submitted;
        a.submittedAt = block.timestamp;
        emit WorkResubmitted(id, uri);
    }
    function approveAndRelease(uint256 id) external nonReentrant {
        Agreement storage a = _get(id);
        _client(a);
        _state(a, AgreementStatus.Submitted);
        uint256 amount = a.amount;
        address payable recipient = a.freelancer;
        a.status = AgreementStatus.Completed;
        a.completedAt = block.timestamp;
        (bool ok, ) = recipient.call{value: amount}("");
        if (!ok) {
            withdrawable[recipient] += amount;
            emit PaymentDeferred(id, recipient, amount);
        }
        emit AgreementCompleted(id);
        emit PaymentReleased(id, recipient, amount);
    }
    function withdrawPayment() external nonReentrant {
        uint256 amount = withdrawable[msg.sender];
        if (amount == 0) revert NothingToWithdraw();
        withdrawable[msg.sender] = 0;
        (bool ok, ) = payable(msg.sender).call{value: amount}("");
        if (!ok) revert TransferFailed();
        emit PaymentWithdrawn(msg.sender, amount);
    }
    function cancelUnfundedAgreement(uint256 id) external {
        Agreement storage a = _get(id);
        _freelancer(a);
        _state(a, AgreementStatus.Created);
        a.status = AgreementStatus.Cancelled;
        emit AgreementCancelled(id);
    }
    function getAgreement(uint256 id) external view returns (Agreement memory) {
        return _get(id);
    }
    function getAgreementCount() external view returns (uint256) {
        return count;
    }
    function getFreelancerAgreementIds(
        address who
    ) external view returns (uint256[] memory) {
        return freelancerIds[who];
    }
    function getClientAgreementIds(
        address who
    ) external view returns (uint256[] memory) {
        return clientIds[who];
    }
    function _get(uint256 id) private view returns (Agreement storage a) {
        if (id >= count) revert InvalidAgreementId();
        return agreements[id];
    }
    function _freelancer(Agreement storage a) private view {
        if (msg.sender != a.freelancer) revert NotFreelancer();
    }
    function _client(Agreement storage a) private view {
        if (msg.sender != a.client) revert NotClient();
    }
    function _state(Agreement storage a, AgreementStatus s) private view {
        if (a.status != s) revert InvalidState();
    }
    function _validString(string calldata value, uint256 max) private pure {
        uint256 n = bytes(value).length;
        if (n == 0 || n > max) revert InvalidStringLength();
    }
}
