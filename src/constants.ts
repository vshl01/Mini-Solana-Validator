/**
 * Constants and program IDs for the Mini Solana Validator
 */

import { PublicKey } from "@solana/web3.js";

/**
 * System Program ID
 */
export const SYSTEM_PROGRAM_ID = new PublicKey(
  "11111111111111111111111111111111",
);

/**
 * SPL Token Program ID
 */
export const TOKEN_PROGRAM_ID = new PublicKey(
  "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
);

/**
 * Associated Token Account Program ID
 */
export const ASSOCIATED_TOKEN_PROGRAM_ID = new PublicKey(
  "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL",
);

/**
 * JSON-RPC error codes
 */
export enum RpcErrorCode {
  METHOD_NOT_FOUND = -32601,
  INVALID_REQUEST = -32600,
  INVALID_PARAMS = -32602,
  TRANSACTION_FAILED = -32003,
}

/**
 * Token account data size in bytes
 */
export const TOKEN_ACCOUNT_SIZE = 165;

/**
 * Mint account data size in bytes
 */
export const MINT_ACCOUNT_SIZE = 82;

/**
 * SPL Token instruction discriminators
 */
export enum TokenInstruction {
  InitializeMint = 0,
  InitializeAccount = 1,
  InitializeMultisig = 2,
  Transfer = 3,
  Approve = 4,
  Revoke = 5,
  SetAuthority = 6,
  MintTo = 7,
  Burn = 8,
  CloseAccount = 9,
  FreezeAccount = 10,
  ThawAccount = 11,
  TransferChecked = 12,
  ApproveChecked = 13,
  MintToChecked = 14,
  BurnChecked = 15,
  InitializeAccount2 = 16,
  SyncNative = 17,
  InitializeAccount3 = 18,
  InitializeMultisig2 = 19,
  InitializeMint2 = 20,
}

/**
 * System Program instruction discriminators
 */
export enum SystemInstruction {
  CreateAccount = 0,
  Assign = 1,
  Transfer = 2,
  CreateAccountWithSeed = 3,
  AdvanceNonceAccount = 4,
  WithdrawNonceAccount = 5,
  InitializeNonceAccount = 6,
  AuthorizeNonceAccount = 7,
  Allocate = 8,
  AllocateWithSeed = 9,
  AssignWithSeed = 10,
  TransferWithSeed = 11,
}

/**
 * Token account state values
 */
export enum TokenAccountState {
  Uninitialized = 0,
  Initialized = 1,
  Frozen = 2,
}
