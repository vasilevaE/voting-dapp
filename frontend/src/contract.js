
import { ethers } from "ethers";
import votingArtifact from "./contracts/Voting.json";

// Address of our deployed smart contract
const CONTRACT_ADDRESS =
  "0x5FbDB2315678afecb367f032d93F642f64180aa3"; // Replace with your deployed contract address

// Connect to the local blockchain
export function getProvider() {
  return new ethers.JsonRpcProvider("http://127.0.0.1:8545");
}

// Connect to the deployed Voting contract
export function getContract(provider) {
  return new ethers.Contract(
    CONTRACT_ADDRESS,
    votingArtifact,
    provider
  );
}


export async function connectWallet() {
  // Check whether MetaMask is installed
  if (!window.ethereum) {
    throw new Error("Please install MetaMask!");
  }

  // Ask MetaMask to connect
  const accounts = await window.ethereum.request({
    method: "eth_requestAccounts",
  });

  // Create a provider using MetaMask
  const provider = new ethers.BrowserProvider(window.ethereum);

  // Get the connected wallet signer
  const signer = await provider.getSigner();

  return {
    provider,
    signer,
    address: accounts[0],
  };
}


export async function getContractWithSigner() {
  if (!window.ethereum) {
    throw new Error("Please install MetaMask!");
  }

  const provider = new ethers.BrowserProvider(window.ethereum);
  const signer = await provider.getSigner();

  return new ethers.Contract(
    CONTRACT_ADDRESS,
    votingArtifact,
    signer
  );
}

