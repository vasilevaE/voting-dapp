
import { network } from "hardhat";

async function main() {
  // Connect to the selected blockchain network
  const { ethers, networkName } = await network.create();

  console.log(`Deploying Voting to ${networkName}...`);

  // Deploy the smart contract
  const voting = await ethers.deployContract("Voting");

  // Wait until deployment is confirmed
  await voting.waitForDeployment();

  // Get the deployed contract address
  const address = await voting.getAddress();

  console.log("Voting deployed successfully!");
  console.log("Contract address:", address);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
