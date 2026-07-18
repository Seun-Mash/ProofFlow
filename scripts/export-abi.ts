import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { format } from "prettier";
async function main() {
  const artifactPath = path.join(
    "artifacts",
    "contracts",
    "ProofFlowEscrow.sol",
    "ProofFlowEscrow.json",
  );
  const artifact = JSON.parse(await readFile(artifactPath, "utf8"));
  await mkdir(path.join("shared", "contracts"), { recursive: true });
  await writeFile(
    path.join("shared", "contracts", "ProofFlowEscrow.abi.json"),
    JSON.stringify(artifact.abi, null, 2) + "\n",
  );
  const typedAbi = await format(
    `export const proofFlowEscrowAbi = ${JSON.stringify(artifact.abi, null, 2)} as const;\n`,
    { parser: "typescript" },
  );
  await writeFile(
    path.join("shared", "contracts", "ProofFlowEscrow.ts"),
    typedAbi,
  );
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
