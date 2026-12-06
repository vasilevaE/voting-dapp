
import { expect } from "chai";
import hre from "hardhat";

const { ethers } = await hre.network.create();

describe("Voting", function () {

  async function deployVoting() {
    const voting = await ethers.deployContract("Voting");
    return voting as any;
  }

  async function createTestPoll(voting: any, title = "Test poll") {
    const latestBlock = await ethers.provider.getBlock("latest");
    const endTime = BigInt(latestBlock!.timestamp + 3600);

    await voting.createPoll(
      title,
      "This is a test poll",
      ["Yes", "No", "Not sure"],
      endTime
    );
  }

  it("Should allow a user to create a poll", async function () {
    const voting = await deployVoting();

    await createTestPoll(voting);

    expect(await voting.getPollCount()).to.equal(1n);

    const poll = await voting.getPoll(0);

    expect(poll.title).to.equal("Test poll");
    expect(poll.description).to.equal("This is a test poll");
    expect(poll.options).to.deep.equal(["Yes", "No", "Not sure"]);
    expect(poll.creator).to.equal(
      (await ethers.getSigners())[0].address
    );
  });

  it("Should allow multiple polls to be created", async function () {
    const voting = await deployVoting();

    await createTestPoll(voting, "First poll");
    await createTestPoll(voting, "Second poll");

    expect(await voting.getPollCount()).to.equal(2n);

    const firstPoll = await voting.getPoll(0);
    const secondPoll = await voting.getPoll(1);

    expect(firstPoll.title).to.equal("First poll");
    expect(secondPoll.title).to.equal("Second poll");
  });

  it("Should allow users to vote and update results", async function () {
    const voting = await deployVoting();

    const [, voter1, voter2] = await ethers.getSigners();

    await createTestPoll(voting);

    await voting.connect(voter1).vote(0, 0);
    await voting.connect(voter2).vote(0, 1);

    expect(await voting.getResults(0)).to.deep.equal([
      1n,
      1n,
      0n
    ]);

    const poll = await voting.getPoll(0);
    expect(poll.totalVotes).to.equal(2n);
  });

  it("Should prevent a user from voting twice in the same poll", async function () {
    const voting = await deployVoting();

    const [, voter1] = await ethers.getSigners();

    await createTestPoll(voting);

    await voting.connect(voter1).vote(0, 0);

    await expect(
      voting.connect(voter1).vote(0, 1)
    ).to.be.revertedWith("You have already voted");
  });

  it("Should allow a user to vote in different polls", async function () {
    const voting = await deployVoting();

    const [, voter1] = await ethers.getSigners();

    await createTestPoll(voting, "First poll");
    await createTestPoll(voting, "Second poll");

    await voting.connect(voter1).vote(0, 0);
    await voting.connect(voter1).vote(1, 1);

    expect(await voting.getResults(0)).to.deep.equal([
      1n,
      0n,
      0n
    ]);

    expect(await voting.getResults(1)).to.deep.equal([
      0n,
      1n,
      0n
    ]);
  });

  it("Should reject a poll with fewer than two options", async function () {
    const voting = await deployVoting();

    const latestBlock = await ethers.provider.getBlock("latest");
    const endTime = BigInt(latestBlock!.timestamp + 3600);

    await expect(
      voting.createPoll(
        "Invalid poll",
        "Description",
        ["Only one option"],
        endTime
      )
    ).to.be.revertedWith("Poll must have 2 to 6 options");
  });

  it("Should reject an invalid option", async function () {
    const voting = await deployVoting();

    const [, voter1] = await ethers.getSigners();

    await createTestPoll(voting);

    await expect(
      voting.connect(voter1).vote(0, 5)
    ).to.be.revertedWith("Invalid option");
  });

  it("Should reject voting in a poll that does not exist", async function () {
    const voting = await deployVoting();

    const [, voter1] = await ethers.getSigners();

    await expect(
      voting.connect(voter1).vote(0, 0)
    ).to.be.revertedWith("Poll does not exist");
  });

  it("Should reject a poll with an expired closing date", async function () {
    const voting = await deployVoting();

    const latestBlock = await ethers.provider.getBlock("latest");
    const endTime = BigInt(latestBlock!.timestamp + 2);

    await voting.createPoll(
      "Expiring poll",
      "This poll will expire",
      ["Yes", "No"],
      endTime
    );

    await ethers.provider.send("evm_increaseTime", [3]);
    await ethers.provider.send("evm_mine", []);

    const [, voter1] = await ethers.getSigners();

    await expect(
      voting.connect(voter1).vote(0, 0)
    ).to.be.revertedWith("Poll has ended");
  });

});
