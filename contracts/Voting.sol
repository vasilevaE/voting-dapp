// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract Voting {
    struct Poll {
        uint256 id;
        string title;
        string description;
        string[] options;
        address creator;
        uint256 endTime;
        uint256 totalVotes;
    }

    // All created polls
    Poll[] private polls;

    // pollId => optionIndex => number of votes
    mapping(uint256 => mapping(uint256 => uint256)) public votes;

    // pollId => voter address => has voted
    mapping(uint256 => mapping(address => bool)) public hasVoted;

    event PollCreated(
        uint256 indexed pollId,
        address indexed creator,
        string title
    );

    event Voted(
        uint256 indexed pollId,
        address indexed voter,
        uint256 optionIndex
    );

    // Create a new poll
    function createPoll(
        string calldata _title,
        string calldata _description,
        string[] calldata _options,
        uint256 _endTime
    ) public {
        require(bytes(_title).length > 0, "Title cannot be empty");
        require(bytes(_description).length > 0, "Description cannot be empty");
        require(
            _options.length >= 2 && _options.length <= 6,
            "Poll must have 2 to 6 options"
        );
        require(_endTime > block.timestamp, "Invalid closing date");

        uint256 pollId = polls.length;

        Poll storage newPoll = polls.push();

        newPoll.id = pollId;
        newPoll.title = _title;
        newPoll.description = _description;
        for (uint256 i = 0; i < _options.length; i++) {
            newPoll.options.push(_options[i]);
        }
        newPoll.creator = msg.sender;
        newPoll.endTime = _endTime;

        emit PollCreated(pollId, msg.sender, _title);
    }

    // Get the number of created polls
    function getPollCount() public view returns (uint256) {
        return polls.length;
    }

    // Get information about one poll
    function getPoll(uint256 _pollId) public view returns (Poll memory) {
        require(_pollId < polls.length, "Poll does not exist");

        return polls[_pollId];
    }

    // Submit a vote
    function vote(uint256 _pollId, uint256 _optionIndex) public {
        require(_pollId < polls.length, "Poll does not exist");

        Poll storage poll = polls[_pollId];

        require(block.timestamp < poll.endTime, "Poll has ended");
        require(!hasVoted[_pollId][msg.sender], "You have already voted");
        require(_optionIndex < poll.options.length, "Invalid option");

        hasVoted[_pollId][msg.sender] = true;
        votes[_pollId][_optionIndex]++;
        poll.totalVotes++;

        emit Voted(_pollId, msg.sender, _optionIndex);
    }

    // Get voting results for a poll
    function getResults(
        uint256 _pollId
    ) public view returns (uint256[] memory) {
        require(_pollId < polls.length, "Poll does not exist");

        uint256[] memory results = new uint256[](polls[_pollId].options.length);

        for (uint256 i = 0; i < results.length; i++) {
            results[i] = votes[_pollId][i];
        }

        return results;
    }
}
