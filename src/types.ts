/**
 * Core type definitions for the Mini Solana Validator
 */

/**
 * Represents an account in the Solana ledger
 */
export interface Account {
  pubkey: string;
  lamports: number;
  owner: string;
  data: Buffer;
  executable: boolean;
  rentEpoch: number;
}

/**
 * JSON-RPC 2.0 request structure
 */
export interface JsonRpcRequest {
  jsonrpc: "2.0";
  id: number | string | null;
  method: string;
  params?: any[];
}

/**
 * JSON-RPC 2.0 response structure
 */
export interface JsonRpcResponse {
  jsonrpc: "2.0";
  id: number | string | null;
  result?: any;
  error?: JsonRpcError;
}

/**
 * JSON-RPC error structure
 */
export interface JsonRpcError {
  code: number;
  message: string;
  data?: any;
}

/**
 * Context object included in many RPC responses
 */
export interface RpcContext {
  slot: number;
}

/**
 * Account info returned by getAccountInfo
 */
export interface RpcAccountInfo {
  data: [string, string]; // [base64Data, "base64"]
  executable: boolean;
  lamports: number;
  owner: string;
  rentEpoch: number;
}

/**
 * Token account balance structure
 */
export interface TokenAccountBalance {
  amount: string;
  decimals: number;
  uiAmount: number;
}

/**
 * Signature status structure
 */
export interface SignatureStatus {
  slot: number;
  confirmations: null;
  err: null;
  confirmationStatus: "confirmed";
}

/**
 * Blockhash information
 */
export interface BlockhashInfo {
  blockhash: string;
  lastValidBlockHeight: number;
}

/**
 * Processed transaction record
 */
export interface ProcessedTransaction {
  signature: string;
  slot: number;
  err: null;
}
