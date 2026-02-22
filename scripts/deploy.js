const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  // Reset database (skip if locked)
  const dbPath = path.join(__dirname, "../backend/negotiations.db");
  if (fs.existsSync(dbPath)) {
    try {
      fs.unlinkSync(dbPath);
      console.log("✓ Database reset successfully");
    } catch (error) {
      console.log("⚠ Database is locked (backend server running). Stop backend and manually delete negotiations.db");
    }
  }

  console.log("Deploying LandRegistry contract...");

  // Get the contract factory
  const LandRegistry = await ethers.getContractFactory("LandRegistry");
  
  // Deploy the contract
  const landRegistry = await LandRegistry.deploy();
  await landRegistry.waitForDeployment();

  const contractAddress = await landRegistry.getAddress();
  console.log("LandRegistry deployed to:", contractAddress);

  // Save contract address and ABI for frontend
  const contractInfo = {
    address: contractAddress,
    abi: LandRegistry.interface.format('json')
  };

  // Create frontend directory if it doesn't exist
  const frontendDir = path.join(__dirname, "../frontend/src");
  if (!fs.existsSync(frontendDir)) {
    fs.mkdirSync(frontendDir, { recursive: true });
  }

  // Write contract info to frontend
  fs.writeFileSync(
    path.join(frontendDir, "contractInfo.json"),
    JSON.stringify(contractInfo, null, 2)
  );

  console.log("Contract info saved to frontend/src/contractInfo.json");

  // Get deployer address (admin)
  const [deployer] = await ethers.getSigners();
  console.log("Admin address:", deployer.address);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });