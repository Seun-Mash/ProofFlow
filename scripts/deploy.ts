import { ethers } from "hardhat";
import { mkdir, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";

const EXPECTED_CHAIN_ID = 10143n;
async function main() {
  if (!process.env.DEPLOYER_PRIVATE_KEY)
    throw new Error(
      "DEPLOYER_PRIVATE_KEY is required; deployment was not attempted.",
    );
  const network = await ethers.provider.getNetwork();
  if (network.chainId !== EXPECTED_CHAIN_ID)
    throw new Error(
      `Refusing deployment: connected chain ID ${network.chainId}, expected Monad Testnet ${EXPECTED_CHAIN_ID}.`,
    );
  const [deployer] = await ethers.getSigners();
  const contract = await ethers.deployContract("ProofFlowEscrow");
  const deploymentTx = contract.deploymentTransaction();
  if (!deploymentTx) throw new Error("Deployment transaction unavailable.");
  const receipt = await deploymentTx.wait();
  if (!receipt) throw new Error("Deployment receipt unavailable.");
  const address = await contract.getAddress();
  const code = await ethers.provider.getCode(address);
  if (code === "0x") throw new Error("No bytecode found at deployed address.");
  const manifest = {
    networkName: "Monad Testnet",
    chainId: Number(network.chainId),
    contractName: "ProofFlowEscrow",
    contractAddress: address,
    deploymentTransactionHash: deploymentTx.hash,
    deployerAddress: deployer.address,
    explorerUrl: `https://testnet.monadscan.com/address/${address}`,
    verified: false,
    deployedAt: new Date().toISOString(),
    gitCommit: getCommit(),
  };
  await mkdir("shared/deployments", { recursive: true });
  await writeFile(
    "shared/deployments/monad-testnet.json",
    JSON.stringify(manifest, null, 2) + "\n",
  );
  console.log(`Contract address: ${address}`);
  console.log(`Deployment transaction: ${deploymentTx.hash}`);
  console.log("Deployed bytecode confirmed.");
}
function getCommit() {
  try {
    return execFileSync("git", ["rev-parse", "HEAD"], {
      encoding: "utf8",
    }).trim();
  } catch {
    return "";
  }
}
main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
