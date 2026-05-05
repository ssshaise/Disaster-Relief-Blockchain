// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract DisasterRelief {
    // REQUIREMENT 57: Authorised verifiers
    address public ngoVerifier;
    address public govtVerifier;
    
    // Ensures only our two verifiers can trigger certain functions
    mapping(address => bool) public isVerifier;

    struct Crisis {
        bool ngoApproved;
        bool govtApproved;
        bool fundsReleased;
    }

    // Tracks the status of each emergency crisis
    mapping(uint256 => Crisis) public crises;

    // Custom errors for gas efficiency
    error NotAuthorized();
    error AlreadyVerified();
    error AlreadyReleased();
    error MissingApprovals();
    error TransferFailed();

    modifier onlyVerifiers() {
        if (!isVerifier[msg.sender]) revert NotAuthorized();
        _;
    }

    constructor(address _ngoVerifier, address _govtVerifier) {
        ngoVerifier = _ngoVerifier;
        govtVerifier = _govtVerifier;
        
        isVerifier[_ngoVerifier] = true;
        isVerifier[_govtVerifier] = true;
    }

    // REQUIREMENT 58: Donation function — public deposit, no restriction
    // By making this 'payable', anyone can send ETH to this function
    function donate() public payable {
        // Funds simply sit in the contract balance until released
    }

    // REQUIREMENT 59: Callable only by the two verifier addresses
    function verify(uint256 crisisId) public onlyVerifiers {
        if (crises[crisisId].fundsReleased) revert AlreadyReleased();

        if (msg.sender == ngoVerifier) {
            if (crises[crisisId].ngoApproved) revert AlreadyVerified();
            crises[crisisId].ngoApproved = true;
        } else if (msg.sender == govtVerifier) {
            if (crises[crisisId].govtApproved) revert AlreadyVerified();
            crises[crisisId].govtApproved = true;
        }
    }

    // REQUIREMENT 60: Executes only when both have verified
    function release(uint256 crisisId, address payable recipient, uint256 amount) public onlyVerifiers {
        if (!crises[crisisId].ngoApproved || !crises[crisisId].govtApproved) {
            revert MissingApprovals();
        }
        if (crises[crisisId].fundsReleased) revert AlreadyReleased();
        
        crises[crisisId].fundsReleased = true;

        (bool success, ) = recipient.call{value: amount}("");
        if (!success) revert TransferFailed();
    }

    // Allow the contract to receive ETH directly without calling donate()
    receive() external payable {}
}