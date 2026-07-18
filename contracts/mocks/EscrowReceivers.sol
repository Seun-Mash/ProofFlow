// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;
interface IEscrow {
    function createAgreement(
        string calldata,
        address,
        uint256,
        uint256
    ) external returns (uint256);
    function submitWork(uint256, string calldata) external;
    function approveAndRelease(uint256) external;
    function withdrawPayment() external;
}
contract DeferredReceiver {
    IEscrow public escrow;
    uint256 public id;
    bool public accept;
    function create(
        IEscrow e,
        address client,
        uint256 amount,
        uint256 deadline
    ) external {
        escrow = e;
        id = e.createAgreement("Deferred", client, amount, deadline);
    }
    function submit() external {
        escrow.submitWork(id, "ipfs://work");
    }
    function setAccept(bool value) external {
        accept = value;
    }
    function withdraw() external {
        escrow.withdrawPayment();
    }
    receive() external payable {
        require(accept, "reject");
    }
}
contract ReentrantReceiver {
    IEscrow public escrow;
    uint256 public id;
    bool public blocked;
    function create(
        IEscrow e,
        address client,
        uint256 amount,
        uint256 deadline
    ) external {
        escrow = e;
        id = e.createAgreement("Reentrant", client, amount, deadline);
    }
    function submit() external {
        escrow.submitWork(id, "ipfs://work");
    }
    receive() external payable {
        try escrow.approveAndRelease(id) {} catch {
            blocked = true;
        }
    }
}
