// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract Voting {
    // Available voting options
    string[] public options;

    // Number of votes for each option
    mapping(uint => uint) public votes;

    // Tracks whether an address has already voted
    mapping(address => bool) public hasVoted;

    // Event emitted whenever someone votes
    event Voted(address voter, uint optionIndex);

    // Constructor: executed once when the contract is deployed
    constructor() {
        options.push("Java");
        options.push("Python");
        options.push("JavaScript");
    }

    // Submit a vote
    function vote(uint optionIndex) public {
        // Check that the user hasn't voted before
        require(!hasVoted[msg.sender], "You have already voted");

        // Check that the selected option exists
        require(optionIndex < options.length, "Invalid option");

        // Mark this address as having voted
        hasVoted[msg.sender] = true;

        // Increase the selected option's vote count
        votes[optionIndex]++;

        // Emit an event
        emit Voted(msg.sender, optionIndex);
    }

    // Return all voting options
    function getOptions() public view returns (string[] memory) {
        return options;
    }

    // Return the results of the poll
    function getResults() public view returns (uint[] memory) {
        uint[] memory results = new uint[](options.length);

        for (uint i = 0; i < options.length; i++) {
            results[i] = votes[i];
        }

        return results;
    }
}
