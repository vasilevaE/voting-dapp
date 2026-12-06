import { useState, useEffect } from "react";
import "./App.css";
import {
  connectWallet,
  getContractWithSigner,
  getProvider,
  getContract,
} from "./contract";

function App() {
  const options = ["Java", "Python", "JavaScript"];

  const [selectedOption, setSelectedOption] = useState("");
  const [walletAddress, setWalletAddress] = useState("");
  const [walletError, setWalletError] = useState("");
  const [results, setResults] = useState({
    Java: 0,
    Python: 0,
    JavaScript: 0,
  });
  const [hasVoted, setHasVoted] = useState(false);
  const [loading, setLoading] = useState(false);

  async function loadResults() {
    try {
      const provider = getProvider();
      const contract = getContract(provider);
      const blockchainResults = await contract.getResults();

      setResults({
        Java: Number(blockchainResults[0]),
        Python: Number(blockchainResults[1]),
        JavaScript: Number(blockchainResults[2]),
      });
    } catch (error) {
      console.error("Could not load results:", error);
    }
  }

  async function checkIfVoted(address) {
    try {
      const contract = await getContractWithSigner();
      const voted = await contract.hasVoted(address);
      setHasVoted(voted);
    } catch (error) {
      console.error("Could not check voting status:", error);
    }
  }

  useEffect(() => {
    loadResults();
  }, []);

  async function handleVote() {
    try {
      if (!walletAddress) {
        alert("Please connect your wallet first!");
        return;
      }

      if (!selectedOption) {
        alert("Please select an option first!");
        return;
      }

      if (hasVoted) {
        alert("You have already voted!");
        return;
      }

      setLoading(true);

      const contract = await getContractWithSigner();
      const optionIndex = options.indexOf(selectedOption);
      const transaction = await contract.vote(optionIndex);

      console.log("Transaction sent:", transaction.hash);
      await transaction.wait();

      setHasVoted(true);
      setSelectedOption("");

      await loadResults();

      alert("Your vote was submitted successfully!");
    } catch (error) {
      console.error("Voting failed:", error);

      const message = error.shortMessage || error.reason || error.message || "";

      if (message.toLowerCase().includes("already voted")) {
        setHasVoted(true);
        alert("You have already voted!");
      } else {
        alert("Voting failed. Check the console for details.");
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleConnectWallet() {
    try {
      setWalletError("");

      const { address } = await connectWallet();
      setWalletAddress(address);

      await checkIfVoted(address);

      console.log("Wallet connected:", address);
    } catch (error) {
      console.error("Wallet connection failed:", error);
      setWalletError(error.message);
    }
  }

  const totalVotes = Object.values(results).reduce(
    (sum, count) => sum + count,
    0,
  );

  const votedPolls = hasVoted ? 1 : 0;

  return (
    <div className="app">
      <header className="header">
        <a className="brand" href="/">
          <span className="brand-icon">U</span>
          <span>UniversityVote</span>
        </a>

        <div className="header-actions">
          <button className="create-button" type="button">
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
              <span className="stat-number">1</span>
              <span className="stat-label">Active poll</span>
            </div>

            <div className="stat-divider" />

            <div className="stat-item">
              <span className="stat-number">{totalVotes}</span>
              <span className="stat-label">Total votes</span>
            </div>

            <div className="stat-divider" />

            <div className="stat-item">
              <span className="stat-number">{votedPolls}</span>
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
            <span className="poll-count">1 poll</span>
          </div>

          <article className="poll-card">
            <div className="poll-card-header">
              <div className="poll-category">STUDENT LIFE</div>
              <span className="active-badge">
                <span className="status-dot" />
                Active
              </span>
            </div>

            <h3>Which programming language do you prefer?</h3>
            <p className="poll-description">
              Choose your favourite programming language and see what other
              students think.
            </p>

            <div className="poll-meta">
              <span>
                <span className="meta-icon">◉</span>
                {totalVotes} {totalVotes === 1 ? "vote" : "votes"}
              </span>
              <span>Open poll</span>
            </div>

            <div className="poll-divider" />

            <div className="poll-content">
              <div className="voting-area">
                <h4>
                  {hasVoted
                    ? "Thank you for participating!"
                    : "Choose your option"}
                </h4>

                {hasVoted && (
                  <p className="voted-message">
                    You have already voted in this poll.
                  </p>
                )}

                <div className="options">
                  {options.map((option) => (
                    <button
                      key={option}
                      className={`option ${
                        selectedOption === option ? "selected" : ""
                      }`}
                      onClick={() => setSelectedOption(option)}
                      disabled={hasVoted || loading}
                    >
                      <span className="option-radio">
                        {selectedOption === option && (
                          <span className="radio-inner" />
                        )}
                      </span>
                      {option}
                    </button>
                  ))}
                </div>

                <button
                  className="vote-button"
                  onClick={handleVote}
                  disabled={hasVoted || loading || !selectedOption}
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
              </div>

              <div className="results">
                <div className="results-heading">
                  <h4>Poll results</h4>
                  <span>{totalVotes} total votes</span>
                </div>

                {options.map((option) => {
                  const percentage =
                    totalVotes === 0 ? 0 : (results[option] / totalVotes) * 100;

                  return (
                    <div className="result-item" key={option}>
                      <div className="result-label">
                        <span>{option}</span>
                        <span>
                          {results[option]} ({percentage.toFixed(1)}%)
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
          </article>
        </section>
      </main>

      <footer className="footer">
        UniversityVote · A student-powered voting platform
      </footer>
    </div>
  );
}

export default App;
