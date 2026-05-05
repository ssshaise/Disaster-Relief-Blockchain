const hre = require("hardhat");

async function main() {
  const ngoAddress = "0xEFb33FBC6C0Eb10EC3ecd5f5C76EBF4499A07eCf"; 
  const govtAddress = "0xF6B9c07ceC4022247bd7969Bf310Dd542fb7f31B";

  console.log("Deploying DisasterRelief...");

  const disasterRelief = await hre.ethers.deployContract("DisasterRelief", [
    ngoAddress,
    govtAddress,
  ]);

  await disasterRelief.waitForDeployment();

  console.log(
    `DisasterRelief deployed to: ${disasterRelief.target}`
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});