# Decentralized Voting DApp

A simple decentralized voting application built with **Solidity, Hardhat, React, and ethers.js**. Users can connect their MetaMask wallet and vote.

Votes are stored on the blockchain through a smart contract, and the results are retrieved directly from the blockchain and displayed in the frontend.

## Technology Stack

- **Backend**
  - [Solidity](https://docs.soliditylang.org/) for writing the voting smart contract.
  - [Hardhat](https://hardhat.org/) for compiling, testing, and deploying smart contracts.
  - [Hardhat Network](https://hardhat.org/hardhat-network/docs) as a local Ethereum blockchain for development and testing.
  - [ethers.js](https://docs.ethers.org/) to connect and interact with the Ethereum blockchain and smart contract.

- **Frontend**
  - [React](https://react.dev/) for building the user interface.
  - [JavaScript](https://developer.mozilla.org/en-US/docs/Web/JavaScript) for frontend logic.
  - [Vite](https://vite.dev/) as the frontend development server and build tool.
  - [MetaMask](https://metamask.io/) for wallet connection and transaction confirmation.

## Architecture

The application consists of three main parts: the frontend, the wallet, and the blockchain.

### Architecture Diagram

```mermaid
flowchart TD
    A["User"] --> B["React Frontend"]
    B --> C["ethers.js"]

    C <-->|"Connect wallet and sign transactions"| D["MetaMask"]

    C -->|"Read data and send transactions"| E["Voting Smart Contract"]
    E -->|"Deployed on"| F["Hardhat Local Blockchain"]

    F -->|"Stores voting data"| E
    E -->|"Returns options and results"| C
    C -->|"Updates interface"| B
```

### How the Technologies Work Together

1. **React Frontend:** Displays the voting options, wallet connection button, and voting results.
2. **MetaMask:** Allows users to connect their Ethereum wallet and approve voting transactions.
3. **ethers.js:** Connects the React application to the blockchain. It communicates with the smart contract and handles wallet interactions.
4. **Solidity Smart Contract:** Contains the voting logic. It checks whether a wallet has already voted, validates the selected option, and records the vote.
5. **Hardhat:** Provides the local Ethereum blockchain and the tools needed to compile, test, and deploy the smart contract.

The frontend uses ethers.js to read voting options and results from the smart contract. When a user votes, MetaMask asks them to approve the transaction. Once confirmed, the smart contract updates the voting data on the blockchain.

## Getting Started

### Prerequisites

Make sure you have installed:

- [Node.js](https://nodejs.org/)
- [Git](https://git-scm.com/)
- [MetaMask](https://metamask.io/) browser extension

### 1. Clone the Repository

```bash
git clone https://github.com/vasilevaE/voting-dapp.git
cd voting-dapp
```

### 2. Install Dependencies

Install the smart contract project dependencies:

```bash
npm install
```

Install the frontend dependencies:

```bash
cd frontend
npm install
cd ..
```

### 3. Start the Local Blockchain

Open a terminal in the project root and run:

```bash
npx hardhat node
```

This starts a local Ethereum blockchain at `http://127.0.0.1:8545`.

Keep this terminal running.

### 4. Deploy the Smart Contract

Open a second terminal in the project root and run:

```bash
npx hardhat run scripts/deploy.ts --network localhost
```

After deployment, the terminal displays the smart contract address.

Make sure the deployed contract address matches the address configured in:

```text
frontend/src/contract.js
```

**Important:** Every time you restart the local Hardhat blockchain, you need to deploy the smart contract again and update the address if it changes.

### 5. Configure MetaMask

Add a custom network in MetaMask with the following settings:

| Setting | Value |
|---|---|
| Network Name | Hardhat Localhost |
| RPC URL | `http://127.0.0.1:8545` |
| Chain ID | `31337` |
| Currency Symbol | ETH |

For local testing, you can import one of the test accounts provided by Hardhat into MetaMask.

**Warning:** Hardhat test accounts and their private keys are public and must only be used for local development. Never use them to store real funds.

### 6. Start the Frontend

Open a third terminal:

```bash
cd frontend
npm run dev
```

Open the local URL displayed in the terminal (usually `http://localhost:5173`) in your browser.

You can now connect MetaMask and start voting!
