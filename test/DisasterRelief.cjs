const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("DisasterRelief", function () {
  let disasterRelief;
  let owner, ngo, govt, victim, randomPerson;
  let donors;
  const CRISIS_ID = 1;
  const DONATION_AMOUNT = ethers.parseEther("1.0"); // 1 ETH per donor

  before(async function () {
    // 1. Get test accounts provided by Hardhat
    const signers = await ethers.getSigners();
    owner = signers[0];
    ngo = signers[1];
    govt = signers[2];
    victim = signers[3];
    randomPerson = signers[4];
    donors = signers.slice(5, 10); // Grab 5 accounts to act as donors

    // 2. Deploy the contract
    const DisasterRelief = await ethers.getContractFactory("DisasterRelief");
    disasterRelief = await DisasterRelief.deploy(ngo.address, govt.address);
  });

  it("DEMO STEP 1: Receive donations from 5 wallets", async function () {
    // 5 different wallets send 1 ETH each to the contract
    for (let i = 0; i < 5; i++) {
      await donors[i].sendTransaction({
        to: disasterRelief.target,
        value: DONATION_AMOUNT,
      });
    }

    const balance = await ethers.provider.getBalance(disasterRelief.target);
    expect(balance).to.equal(ethers.parseEther("5.0"));
    console.log(`    Contract balance: ${ethers.formatEther(balance)} ETH`);
  });

  it("DEMO STEP 2: Verify from NGO address — funds still locked", async function () {
    // NGO verifies the crisis
    await disasterRelief.connect(ngo).verify(CRISIS_ID);
    
    // Check state to ensure NGO approved, but Govt hasn't
    const crisis = await disasterRelief.crises(CRISIS_ID);
    expect(crisis.ngoApproved).to.be.true;
    expect(crisis.govtApproved).to.be.false;

    // Try to release funds early (should fail)
    await expect(
      disasterRelief.connect(ngo).release(CRISIS_ID, victim.address, ethers.parseEther("5.0"))
    ).to.be.revertedWithCustomError(disasterRelief, "MissingApprovals");
  });

  it("DEMO STEP 3: Verify from government address — funds released", async function () {
    const initialVictimBalance = await ethers.provider.getBalance(victim.address);

    // Govt verifies the crisis
    await disasterRelief.connect(govt).verify(CRISIS_ID);

    // Now both have verified, Govt calls release
    await disasterRelief.connect(govt).release(CRISIS_ID, victim.address, ethers.parseEther("5.0"));

    // Check that victim received the 5 ETH
    const finalVictimBalance = await ethers.provider.getBalance(victim.address);
    expect(finalVictimBalance - initialVictimBalance).to.equal(ethers.parseEther("5.0"));
    console.log(`    Victim received funds successfully!`);
  });

  it("DEMO STEP 4: Try to release from a non-verifier address — must revert", async function () {
    // We will test this by creating a new crisis ID to reset the state
    const NEW_CRISIS_ID = 2;
    await disasterRelief.connect(ngo).verify(NEW_CRISIS_ID);
    await disasterRelief.connect(govt).verify(NEW_CRISIS_ID);

    // A random person tries to call release
    await expect(
      disasterRelief.connect(randomPerson).release(NEW_CRISIS_ID, victim.address, ethers.parseEther("0"))
    ).to.be.revertedWithCustomError(disasterRelief, "NotAuthorized");
  });
});