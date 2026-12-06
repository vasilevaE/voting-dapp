import { useState, useEffect } from "react";
import "./App.css";
import {
  connectWallet,
  getContractWithSigner,
  getProvider,
  getContract,
} from "./contract";

function App() {
  const [walletAddress, setWalletAddress] = useState("");
  const [walletError, setWalletError] = useState("");
  const [polls, setPolls] = useState([]);
  const [selectedOptions, setSelectedOptions] = useState({});
  const [votedPolls, setVotedPolls] = useState({});
  const [loading, setLoading] = useState(false);
  const [creatingPoll, setCreatingPoll] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);

  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newOptions, setNewOptions] = useState(["", ""]);
  const [newEndTime, setNewEndTime] = useState("");

  async function loadPolls(address = walletAddress) {
    try {
      const provider = getProvider();
      const contract = getContract(provider);

      const count = Number(await contract.getPollCount());
      const loadedPolls = [];

      for (let i = 0; i < count; i++) {
        const pollData = await contract.getPoll(i);
        const resultsData = await contract.getResults(i);

        const poll = {
          id: Number(pollData.id ?? pollData[0]),
          title: pollData.title ?? pollData[1],
          description: pollData.description ?? pollData[2],
          options: Array.from(pollData.options ?? pollData[3]),
          creator: pollData.creator ?? pollData[4],
          endTime: Number(pollData.endTime ?? pollData[5]),
          totalVotes: Number(pollData.totalVotes ?? pollData[6]),
          results: Array.from(resultsData).map(Number),
          hasVoted: false,
        };

        if (address) {
          poll.hasVoted = await contract.hasVoted(i, address);
        }

        loadedPolls.push(poll);
      }

      setPolls(loadedPolls);

      const votingStatus = {};
      loadedPolls.forEach((poll) => {
        votingStatus[poll.id] = poll.hasVoted;
      });
      setVotedPolls(votingStatus);
    } catch (error) {
      console.error("Could not load polls:", error);
    }
  }

  useEffect(() => {
    loadPolls();

    if (!window.ethereum) return;

    const handleAccountsChanged = async (accounts) => {
      const address = accounts.length > 0 ? accounts[0] : "";
      setWalletAddress(address);
      await loadPolls(address);
    };

    window.ethereum.on("accountsChanged", handleAccountsChanged);

    return () => {
      window.ethereum.removeListener("accountsChanged", handleAccountsChanged);
    };
  }, []);

  async function handleConnectWallet() {
    try {
      setWalletError("");

      const { address } = await connectWallet();
      setWalletAddress(address);
      await loadPolls(address);

      console.log("Wallet connected:", address);
    } catch (error) {
      console.error("Wallet connection failed:", error);
      setWalletError(error.message);
    }
  }

  async function handleVote(pollId) {
    try {
      if (!walletAddress) {
        alert("Please connect your wallet first!");
        return;
      }

      const selectedOption = selectedOptions[pollId];

      if (selectedOption === undefined) {
        alert("Please select an option first!");
        return;
      }

      if (votedPolls[pollId]) {
        alert("You have already voted in this poll!");
        return;
      }

      setLoading(true);

      const contract = await getContractWithSigner();
      const transaction = await contract.vote(pollId, selectedOption);

      console.log("Transaction sent:", transaction.hash);
      await transaction.wait();

      setSelectedOptions((previous) => ({
        ...previous,
        [pollId]: undefined,
      }));

      await loadPolls(walletAddress);
      alert("Your vote was submitted successfully!");
    } catch (error) {
      console.error("Voting failed:", error);

      const message = (
        error.shortMessage ||
        error.reason ||
        error.message ||
        ""
      ).toLowerCase();

      if (message.includes("already voted")) {
        alert("You have already voted in this poll!");
        await loadPolls(walletAddress);
      } else {
        alert("Voting failed. Check the console for details.");
      }
    } finally {
      setLoading(false);
    }
  }

  function updateOption(index, value) {
    setNewOptions((previous) =>
      previous.map((option, i) => (i === index ? value : option)),
    );
  }

  function addOption() {
    if (newOptions.length < 6) {
      setNewOptions((previous) => [...previous, ""]);
    }
  }

  function removeOption(index) {
    if (newOptions.length > 2) {
      setNewOptions((previous) => previous.filter((_, i) => i !== index));
    }
  }

  async function handleCreatePoll(event) {
    event.preventDefault();

    if (!walletAddress) {
      alert("Please connect your wallet first!");
      return;
    }

    const cleanOptions = newOptions.map((option) => option.trim());

    if (!newTitle.trim() || !newDescription.trim()) {
      alert("Please enter a title and description.");
      return;
    }

    if (
      cleanOptions.length < 2 ||
      cleanOptions.length > 6 ||
      cleanOptions.some((option) => !option)
    ) {
      alert("Please provide between 2 and 6 non-empty options.");
      return;
    }

    if (new Date(newEndTime).getTime() <= Date.now()) {
      alert("Please choose a closing date in the future.");
      return;
    }

    try {
      setCreatingPoll(true);

      const endTime = Math.floor(new Date(newEndTime).getTime() / 1000);

      const contract = await getContractWithSigner();

      const transaction = await contract.createPoll(
        newTitle.trim(),
        newDescription.trim(),
        cleanOptions,
        endTime,
      );

      console.log("Poll creation transaction:", transaction.hash);
      await transaction.wait();

      setNewTitle("");
      setNewDescription("");
      setNewOptions(["", ""]);
      setNewEndTime("");
      setShowCreateForm(false);

      await loadPolls(walletAddress);
      alert("Your poll was created successfully!");
    } catch (error) {
      console.error("Poll creation failed:", error);
      alert(
        error.shortMessage ||
          error.reason ||
          "Could not create poll. Check the console for details.",
      );
    } finally {
      setCreatingPoll(false);
    }
  }

  const now = Math.floor(Date.now() / 1000);

  const activePolls = polls.filter((poll) => poll.endTime > now);
  const pastPolls = polls.filter((poll) => poll.endTime <= now);

  const totalVotes = polls.reduce((sum, poll) => sum + poll.totalVotes, 0);

  const participatedCount = Object.values(votedPolls).filter(Boolean).length;

  function renderPoll(poll) {
    const hasVoted = Boolean(votedPolls[poll.id]);
    const isActive = poll.endTime > now;
    const selectedOption = selectedOptions[poll.id];

    return (
      <article className="poll-card" key={poll.id}>
        <div className="poll-card-header">
          <div className="poll-category">POLL #{poll.id + 1}</div>

          <span className={isActive ? "active-badge" : "ended-badge"}>
            <span className="status-dot" />
            {isActive ? "Active" : "Ended"}
          </span>
        </div>

        <h3>{poll.title}</h3>
        <p className="poll-description">{poll.description}</p>

        <div className="poll-meta">
          <span>
            ◉ {poll.totalVotes} {poll.totalVotes === 1 ? "vote" : "votes"}
          </span>
          <span>
            {isActive
              ? `Closes: ${new Date(poll.endTime * 1000).toLocaleString()}`
              : `Ended: ${new Date(poll.endTime * 1000).toLocaleString()}`}
          </span>
        </div>

        <div className="poll-divider" />

        <div className="poll-content">
          <div className="voting-area">
            <h4>
              {hasVoted
                ? "Thank you for participating!"
                : isActive
                ? "Choose your option"
                : "Voting has ended"}
            </h4>

            {hasVoted && (
              <p className="voted-message">
                You have already voted in this poll.
              </p>
            )}

            <div className="options">
              {poll.options.map((option, index) => (
                <button
                  key={index}
                  className={`option ${
                    selectedOption === index ? "selected" : ""
                  }`}
                  onClick={() =>
                    setSelectedOptions((previous) => ({
                      ...previous,
                      [poll.id]: index,
                    }))
                  }
                  disabled={!isActive || hasVoted || loading}
                >
                  <span className="option-radio">
                    {selectedOption === index && (
                      <span className="radio-inner" />
                    )}
                  </span>
                  {option}
                </button>
              ))}
            </div>

            {isActive && (
              <>
                <button
                  className="vote-button"
                  onClick={() => handleVote(poll.id)}
                  disabled={hasVoted || loading || selectedOption === undefined}
                >
                  {loading
                    ? "Submitting vote..."
                    : hasVoted
                    ? "Already voted"
                    : "Submit vote"}
                </button>

                {!walletAddress && (
                  <p className="helper-text">
                    Connect your wallet before submitting your vote.
                  </p>
                )}
              </>
            )}
          </div>

          <div className="results">
            <div className="results-heading">
              <h4>Poll results</h4>
              <span>{poll.totalVotes} total votes</span>
            </div>

            {poll.options.map((option, index) => {
              const votes = poll.results[index] || 0;
              const percentage =
                poll.totalVotes === 0 ? 0 : (votes / poll.totalVotes) * 100;

              return (
                <div className="result-item" key={index}>
                  <div className="result-label">
                    <span>{option}</span>
                    <span>
                      {votes} ({percentage.toFixed(1)}%)
                    </span>
                  </div>

                  <div className="progress-bar">
                    <div
                      className="progress"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="poll-creator">
          Created by: {poll.creator.slice(0, 6)}...
          {poll.creator.slice(-4)}
        </div>
      </article>
    );
  }

  return (
    <div className="app">
      <header className="header">
        <a className="brand" href="/">
          <span className="brand-icon">U</span>
          <span>UniversityVote</span>
        </a>

        <div className="header-actions">
          <button
            className="create-button"
            type="button"
            onClick={() => {
              if (!walletAddress) {
                alert("Please connect your wallet before creating a poll.");
                return;
              }
              setShowCreateForm(true);
            }}
          >
            <span>+</span> Create poll
          </button>

          <button className="wallet-button" onClick={handleConnectWallet}>
            {walletAddress
              ? `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}`
              : "Connect Wallet"}
          </button>
        </div>
      </header>

      <main className="main-content">
        {walletError && <p className="wallet-error">{walletError}</p>}

        <section className="welcome-section">
          <div className="welcome-text">
            <span className="eyebrow">YOUR UNIVERSITY, YOUR VOICE</span>
            <h1>Welcome to UniversityVote</h1>
            <p>
              A place for students to share their opinions, create polls and
              take part in university decisions. Connect your wallet and make
              your voice count.
            </p>
          </div>

          <div className="stats-panel">
            <div className="stat-item">
              <span className="stat-number">{activePolls.length}</span>
              <span className="stat-label">Active polls</span>
            </div>

            <div className="stat-divider" />

            <div className="stat-item">
              <span className="stat-number">{totalVotes}</span>
              <span className="stat-label">Total votes</span>
            </div>

            <div className="stat-divider" />

            <div className="stat-item">
              <span className="stat-number">{participatedCount}</span>
              <span className="stat-label">Polls participated</span>
            </div>
          </div>
        </section>

        <section className="polls-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">HAVE YOUR SAY</span>
              <h2>Active polls</h2>
            </div>
            <span className="poll-count">
              {activePolls.length} {activePolls.length === 1 ? "poll" : "polls"}
            </span>
          </div>

          {activePolls.length > 0 ? (
            activePolls.map(renderPoll)
          ) : (
            <div className="empty-state">
              <h3>No active polls yet</h3>
              <p>Be the first to create a poll for your university!</p>
            </div>
          )}
        </section>

        {pastPolls.length > 0 && (
          <section className="polls-section past-polls-section">
            <div className="section-heading">
              <div>
                <span className="eyebrow">PREVIOUS POLLS</span>
                <h2>Past polls</h2>
              </div>
              <span className="poll-count">
                {pastPolls.length} {pastPolls.length === 1 ? "poll" : "polls"}
              </span>
            </div>

            {pastPolls.map(renderPoll)}
          </section>
        )}
      </main>

      {showCreateForm && (
        <div className="modal-overlay" onClick={() => setShowCreateForm(false)}>
          <div
            className="create-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <span className="eyebrow">NEW POLL</span>
                <h2>Create a poll</h2>
              </div>
              <button
                className="modal-close"
                onClick={() => setShowCreateForm(false)}
                type="button"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleCreatePoll}>
              <label htmlFor="poll-title">Poll title</label>
              <input
                id="poll-title"
                type="text"
                placeholder="e.g. Which topic should we discuss?"
                value={newTitle}
                onChange={(event) => setNewTitle(event.target.value)}
                required
              />

              <label htmlFor="poll-description">Description</label>
              <textarea
                id="poll-description"
                placeholder="Explain what this poll is about..."
                value={newDescription}
                onChange={(event) => setNewDescription(event.target.value)}
                required
                rows="3"
              />

              <div className="options-form-heading">
                <label>Answer options</label>
                <span>{newOptions.length}/6</span>
              </div>

              {newOptions.map((option, index) => (
                <div className="option-input-row" key={index}>
                  <input
                    type="text"
                    placeholder={`Option ${index + 1}`}
                    value={option}
                    onChange={(event) =>
                      updateOption(index, event.target.value)
                    }
                    required
                  />

                  {newOptions.length > 2 && (
                    <button
                      type="button"
                      className="remove-option-button"
                      onClick={() => removeOption(index)}
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}

              <button
                type="button"
                className="add-option-button"
                onClick={addOption}
                disabled={newOptions.length >= 6}
              >
                + Add option
              </button>

              <label htmlFor="poll-end-time">Poll closing date and time</label>
              <input
                id="poll-end-time"
                type="datetime-local"
                value={newEndTime}
                onChange={(event) => setNewEndTime(event.target.value)}
                min={new Date(Date.now() + 60000).toISOString().slice(0, 16)}
                required
              />

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-button"
                  onClick={() => setShowCreateForm(false)}
                  disabled={creatingPoll}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="vote-button"
                  disabled={creatingPoll}
                >
                  {creatingPoll ? "Creating poll..." : "Create poll"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <footer className="footer">
        UniversityVote · A student-powered voting platform
      </footer>
    </div>
  );
}

export default App;
