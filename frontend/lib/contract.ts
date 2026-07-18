import { isAddress, type Address } from "viem";
import { proofFlowEscrowAbi } from "../../shared/contracts/ProofFlowEscrow";
import deploymentManifest from "../../shared/deployments/monad-testnet.json";

export { proofFlowEscrowAbi };

export const deployment = deploymentManifest;

export const proofFlowEscrowAddress = deploymentManifest.contractAddress as Address;
export const proofFlowEscrowChainId = deploymentManifest.chainId;

export interface ContractConfig {
  address: Address;
  chainId: number;
  rpcUrl: string;
}

export interface ConfigValidationResult {
  ok: boolean;
  errors: string[];
  config: ContractConfig | null;
}

/**
 * Startup validation. Never falls back to a placeholder address, hardcoded RPC,
 * or default chain — a failure here must render a configuration-error screen instead.
 */
export function validateContractConfig(rpcUrl: string | undefined): ConfigValidationResult {
  const errors: string[] = [];

  if (!deploymentManifest.contractAddress || !isAddress(deploymentManifest.contractAddress)) {
    errors.push("The contract address is missing or is not a valid address in shared/deployments/monad-testnet.json.");
  }
  if (!deploymentManifest.chainId) {
    errors.push("The chain ID is missing from shared/deployments/monad-testnet.json.");
  }
  if (!proofFlowEscrowAbi || proofFlowEscrowAbi.length < 1) {
    errors.push("The contract ABI is missing or empty.");
  }
  if (!rpcUrl) {
    errors.push("NEXT_PUBLIC_MONAD_RPC_URL is not set.");
  }

  if (errors.length > 0) {
    return { ok: false, errors, config: null };
  }

  return {
    ok: true,
    errors: [],
    config: {
      address: deploymentManifest.contractAddress as Address,
      chainId: deploymentManifest.chainId,
      rpcUrl: rpcUrl as string,
    },
  };
}
