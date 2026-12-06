import { expect } from "chai";
import hre from "hardhat";

const { ethers } = await hre.network.create();

describe("Voting", function () {

  it("Should initialize with three voting options", async function () {
    const voting = await ethers.deployContract("Voting") as any;

    expect(await voting.getOptions()).to.deep.equal([
      "Java",
      "Python",
      "JavaScript"
    ]);
  });

  it("Should allow a user to vote", async function () {
    const voting = await ethers.deployContract("Voting") as any;

    await voting.vote(0);

    expect(await voting.votes(0)).to.equal(1n);
  });

  it("Should update the voting results correctly", async function () {
    const voting = await ethers.deployContract("Voting") as any;
    const [voter1, voter2] = await ethers.getSigners();

    await voting.connect(voter1).vote(0);
    await voting.connect(voter2).vote(1);

    expect(await voting.getResults()).to.deep.equal([
      1n,
      1n,
      0n
    ]);
  });

  it("Should prevent a user from voting twice", async function () {
    const voting = await ethers.deployContract("Voting") as any;

    await voting.vote(0);

    await expect(
      voting.vote(1)
    ).to.be.revertedWith("You have already voted");
  });

  it("Should reject an invalid voting option", async function () {
    const voting = await ethers.deployContract("Voting") as any;

    await expect(
      voting.vote(5)
    ).to.be.revertedWith("Invalid option");
  });

});