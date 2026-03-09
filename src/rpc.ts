/**
 * JSON-RPC method handlers
 */

import bs58 from "bs58";
import { StateManager } from "./state";
import { BlockhashManager } from "./blockhash";
import { processTransaction } from "./processor";
import { RpcErrorCode } from "./constants";
import {
  JsonRpcRequest,
  JsonRpcResponse,
  RpcAccountInfo,
  TokenAccountBalance,
  SignatureStatus,
} from "./types";
import { getMintDecimals, parseTokenAccountBalance } from "./programs/token";
import { getMinimumBalanceForRentExemption } from "./programs/associated-token";

/**
 * Handle a JSON-RPC request
 */
export function handleRpcRequest(
  request: JsonRpcRequest,
  state: StateManager,
  blockhashManager: BlockhashManager,
): JsonRpcResponse {
  const { jsonrpc, id, method, params } = request;

  // Validate JSON-RPC version
  if (jsonrpc !== "2.0") {
    return createErrorResponse(
      id,
      RpcErrorCode.INVALID_REQUEST,
      "Invalid JSON-RPC version",
    );
  }

  try {
    let result: any;

    switch (method) {
      // Cluster Info
      case "getVersion":
        result = getVersion();
        break;

      case "getSlot":
        result = getSlot(state);
        break;

      case "getBlockHeight":
        result = getBlockHeight(state);
        break;

      case "getHealth":
        result = getHealth();
        break;

      // Blockhash
      case "getLatestBlockhash":
        result = getLatestBlockhash(state, blockhashManager, params);
        break;

      // Account Queries
      case "getBalance":
        result = getBalance(state, params);
        break;

      case "getAccountInfo":
        result = getAccountInfo(state, params);
        break;

      case "getMinimumBalanceForRentExemption":
        result = getMinimumBalanceForRentExemptionRpc(params);
        break;

      // Token Queries
      case "getTokenAccountBalance":
        result = getTokenAccountBalance(state, params);
        break;

      case "getTokenAccountsByOwner":
        result = getTokenAccountsByOwner(state, params);
        break;

      // Transaction Submission
      case "requestAirdrop":
        result = requestAirdrop(state, params);
        break;

      case "sendTransaction":
        result = sendTransaction(state, blockhashManager, params);
        break;

      case "getSignatureStatuses":
        result = getSignatureStatuses(state, params);
        break;

      default:
        return createErrorResponse(
          id,
          RpcErrorCode.METHOD_NOT_FOUND,
          "Method not found",
        );
    }

    return {
      jsonrpc: "2.0",
      id,
      result,
    };
  } catch (error: any) {
    const errorMessage = error.message || "Unknown error";

    // Check if this is a transaction execution error
    if (
      errorMessage.includes("Transaction execution failed") ||
      errorMessage.includes("signature") ||
      errorMessage.includes("Insufficient") ||
      errorMessage.includes("Invalid")
    ) {
      return createErrorResponse(
        id,
        RpcErrorCode.TRANSACTION_FAILED,
        errorMessage,
      );
    }

    return createErrorResponse(id, RpcErrorCode.INVALID_PARAMS, errorMessage);
  }
}

/**
 * Create an error response
 */
function createErrorResponse(
  id: number | string | null,
  code: number,
  message: string,
): JsonRpcResponse {
  return {
    jsonrpc: "2.0",
    id,
    error: { code, message },
  };
}

// ===== RPC Method Implementations =====

/**
 * getVersion
 */
function getVersion(): any {
  return {
    "solana-core": "1.18.0",
    "feature-set": 4215500110,
  };
}

/**
 * getSlot
 */
function getSlot(state: StateManager): number {
  return state.getSlot();
}

/**
 * getBlockHeight
 */
function getBlockHeight(state: StateManager): number {
  return state.getBlockHeight();
}

/**
 * getHealth
 */
function getHealth(): string {
  return "ok";
}

/**
 * getLatestBlockhash
 */
function getLatestBlockhash(
  state: StateManager,
  blockhashManager: BlockhashManager,
  _params?: any[],
): any {
  const blockhashInfo = blockhashManager.getLatestBlockhash();

  return {
    context: { slot: state.getSlot() },
    value: {
      blockhash: blockhashInfo.blockhash,
      lastValidBlockHeight: blockhashInfo.lastValidBlockHeight,
    },
  };
}

/**
 * getBalance
 */
function getBalance(state: StateManager, params?: any[]): any {
  if (!params || params.length < 1) {
    throw new Error("Missing required parameter: pubkey");
  }

  const pubkey = params[0];
  const account = state.getAccount(pubkey);
  const lamports = account ? account.lamports : 0;

  return {
    context: { slot: state.getSlot() },
    value: lamports,
  };
}

/**
 * getAccountInfo
 */
function getAccountInfo(state: StateManager, params?: any[]): any {
  if (!params || params.length < 1) {
    throw new Error("Missing required parameter: pubkey");
  }

  const pubkey = params[0];
  const account = state.getAccount(pubkey);

  if (!account || (account.lamports === 0 && account.data.length === 0)) {
    return {
      context: { slot: state.getSlot() },
      value: null,
    };
  }

  const accountInfo: RpcAccountInfo = {
    data: [account.data.toString("base64"), "base64"],
    executable: account.executable,
    lamports: account.lamports,
    owner: account.owner,
    rentEpoch: account.rentEpoch,
  };

  return {
    context: { slot: state.getSlot() },
    value: accountInfo,
  };
}

/**
 * getMinimumBalanceForRentExemption
 */
function getMinimumBalanceForRentExemptionRpc(params?: any[]): number {
  if (!params || params.length < 1) {
    throw new Error("Missing required parameter: dataSize");
  }

  const dataSize = params[0];
  return getMinimumBalanceForRentExemption(dataSize);
}

/**
 * getTokenAccountBalance
 */
function getTokenAccountBalance(state: StateManager, params?: any[]): any {
  if (!params || params.length < 1) {
    throw new Error("Missing required parameter: pubkey");
  }

  const pubkey = params[0];
  const account = state.getAccount(pubkey);

  if (!account || account.data.length !== 165) {
    throw new Error("Invalid token account");
  }

  // Parse token account data
  const { amount } = parseTokenAccountBalance(account.data);

  // Get mint to retrieve decimals
  const mintPubkey = account.data.slice(0, 32);
  const mintAccount = state.getAccount(bs58.encode(mintPubkey));

  let decimals = 0;
  if (mintAccount && mintAccount.data.length === 82) {
    decimals = getMintDecimals(mintAccount.data);
  }

  const amountString = amount.toString();
  const uiAmount = Number(amount) / Math.pow(10, decimals);

  const balance: TokenAccountBalance = {
    amount: amountString,
    decimals,
    uiAmount,
  };

  return {
    context: { slot: state.getSlot() },
    value: balance,
  };
}

/**
 * getTokenAccountsByOwner
 */
function getTokenAccountsByOwner(state: StateManager, params?: any[]): any {
  if (!params || params.length < 2) {
    throw new Error("Missing required parameters");
  }

  const ownerPubkey = params[0];
  const filter = params[1];

  let mintPubkey: string | undefined;
  let programId: string | undefined;

  if (filter.mint) {
    mintPubkey = filter.mint;
  } else if (filter.programId) {
    programId = filter.programId;
  }

  const tokenAccounts = state.getTokenAccountsByOwner(
    ownerPubkey,
    mintPubkey,
    programId,
  );

  const value = tokenAccounts.map(({ pubkey, account }) => {
    const accountInfo: RpcAccountInfo = {
      data: [account.data.toString("base64"), "base64"],
      executable: account.executable,
      lamports: account.lamports,
      owner: account.owner,
      rentEpoch: account.rentEpoch,
    };

    return {
      pubkey,
      account: accountInfo,
    };
  });

  return {
    context: { slot: state.getSlot() },
    value,
  };
}

/**
 * requestAirdrop
 */
function requestAirdrop(state: StateManager, params?: any[]): string {
  if (!params || params.length < 2) {
    throw new Error("Missing required parameters");
  }

  const pubkey = params[0];
  const lamports = params[1];

  state.airdrop(pubkey, lamports);

  // Generate a unique signature for the airdrop
  const signature = bs58.encode(
    Buffer.from(`airdrop_${pubkey}_${Date.now()}_${Math.random()}`),
  );
  state.recordTransaction(signature);

  return signature;
}

/**
 * sendTransaction
 */
function sendTransaction(
  state: StateManager,
  blockhashManager: BlockhashManager,
  params?: any[],
): string {
  if (!params || params.length < 1) {
    throw new Error("Missing required parameter: transaction");
  }

  const encodedTx = params[0];
  // Options like skipPreflight can be added here if needed

  // Process the transaction
  const signature = processTransaction(encodedTx, state, blockhashManager);

  return signature;
}

/**
 * getSignatureStatuses
 */
function getSignatureStatuses(state: StateManager, params?: any[]): any {
  if (!params || params.length < 1 || !Array.isArray(params[0])) {
    throw new Error("Missing required parameter: signatures array");
  }

  const signatures = params[0];

  const statuses = signatures.map((signature: string) => {
    const tx = state.getTransaction(signature);

    if (!tx) {
      return null;
    }

    const status: SignatureStatus = {
      slot: tx.slot,
      confirmations: null,
      err: null,
      confirmationStatus: "confirmed",
    };

    return status;
  });

  return {
    context: { slot: state.getSlot() },
    value: statuses,
  };
}
