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

  // Read the real results from the blockchain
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

  // Check whether the connected wallet has already voted
  async function checkIfVoted(address) {
    try {
      const contract = await getContractWithSigner();
      const voted = await contract.hasVoted(address);
      setHasVoted(voted);
    } catch (error) {
      console.error("Could not check voting status:", error);
    }
  }

  // Load results when the app starts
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

      console.log("Vote successfully recorded!");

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

  return (
    <div className="app">
      <header className="header">
        <h1>VoteChain</h1>
        <button className="wallet-button" onClick={handleConnectWallet}>
          {walletAddress
            ? `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}`
            : "Connect Wallet"}
        </button>
      </header>

      {walletError && (
        <p style={{ color: "red", textAlign: "center" }}>{walletError}</p>
      )}

      <main className="voting-container">
        <h2>Decentralized Voting</h2>

        <p className="description">Which programming language do you prefer?</p>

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
              {option}
            </button>
          ))}
        </div>

        <button
          className="vote-button"
          onClick={handleVote}
          disabled={hasVoted || loading}
        >
          {loading
            ? "Submitting..."
            : hasVoted
            ? "Already Voted"
            : "Submit Vote"}
        </button>

        <section className="results">
          <h3>Voting Results</h3>

          <p className="total-votes">Total votes: {totalVotes}</p>

          {options.map((option) => {
            const percentage =
              totalVotes === 0 ? 0 : (results[option] / totalVotes) * 100;

            return (
              <div className="result-item" key={option}>
                <div className="result-label">
                  <span>{option}</span>
                  <span>
                    {results[option]} votes ({percentage.toFixed(1)}%)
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
        </section>
      </main>
    </div>
  );
}

export default App;
