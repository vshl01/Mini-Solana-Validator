/**
 * SPL Token Program implementation
 * Program ID: TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA
 */

import { PublicKey, TransactionInstruction } from "@solana/web3.js";
import { StateManager } from "../state";
import {
  SYSTEM_PROGRAM_ID,
  TokenInstruction,
  MINT_ACCOUNT_SIZE,
  TOKEN_ACCOUNT_SIZE,
  TokenAccountState,
} from "../constants";

/**
 * Execute an SPL Token Program instruction
 */
export function executeTokenInstruction(
  instruction: TransactionInstruction,
  state: StateManager,
  signers: Set<string>,
): void {
  const data = instruction.data;

  if (data.length < 1) {
    throw new Error("Invalid token instruction data");
  }

  // Read discriminator as u8
  const discriminator = data.readUInt8(0);

  switch (discriminator) {
    case TokenInstruction.InitializeMint2:
      executeInitializeMint2(instruction, state);
      break;

    case TokenInstruction.InitializeAccount3:
      executeInitializeAccount3(instruction, state);
      break;

    case TokenInstruction.MintTo:
      executeMintTo(instruction, state, signers);
      break;

    case TokenInstruction.Transfer:
      executeTransfer(instruction, state, signers);
      break;

    case TokenInstruction.TransferChecked:
      executeTransferChecked(instruction, state, signers);
      break;

    case TokenInstruction.Burn:
      executeBurn(instruction, state, signers);
      break;

    case TokenInstruction.CloseAccount:
      executeCloseAccount(instruction, state, signers);
      break;

    default:
      throw new Error(`Unsupported token instruction: ${discriminator}`);
  }
}

/**
 * InitializeMint2 instruction
 * Format: [u8 disc][u8 decimals][32 bytes mintAuthority][u8 hasFreezeAuth][32 bytes freezeAuthority]
 */
function executeInitializeMint2(
  instruction: TransactionInstruction,
  state: StateManager,
): void {
  const data = instruction.data;

  if (data.length < 67) {
    throw new Error("Invalid InitializeMint2 instruction data");
  }

  const decimals = data.readUInt8(1);
  const mintAuthority = new PublicKey(data.slice(2, 34));
  const hasFreezeAuth = data.readUInt8(34);
  const freezeAuthority = hasFreezeAuth
    ? new PublicKey(data.slice(35, 67))
    : null;

  if (instruction.keys.length < 1) {
    throw new Error("InitializeMint2 requires at least 1 account");
  }

  const mintPubkey = instruction.keys[0].pubkey.toBase58();
  const mintAccount = state.getAccount(mintPubkey);

  if (!mintAccount) {
    throw new Error("Mint account does not exist");
  }

  if (mintAccount.data.length !== MINT_ACCOUNT_SIZE) {
    throw new Error("Invalid mint account size");
  }

  // Check if already initialized
  const isInitialized = mintAccount.data[MINT_ACCOUNT_SIZE - 32] === 1;
  if (isInitialized) {
    throw new Error("Mint already initialized");
  }

  // Create mint data layout (82 bytes)
  const mintData = Buffer.alloc(MINT_ACCOUNT_SIZE);

  // mintAuthorityOption (u32 LE) - 1 if present
  mintData.writeUInt32LE(1, 0);
  // mintAuthority (32 bytes)
  Buffer.from(mintAuthority.toBytes()).copy(mintData, 4);
  // supply (u64 LE)
  mintData.writeBigUInt64LE(BigInt(0), 36);
  // decimals (u8)
  mintData.writeUInt8(decimals, 44);
  // isInitialized (u8)
  mintData.writeUInt8(1, 45);
  // freezeAuthorityOption (u32 LE)
  mintData.writeUInt32LE(hasFreezeAuth, 46);
  // freezeAuthority (32 bytes)
  if (freezeAuthority) {
    Buffer.from(freezeAuthority.toBytes()).copy(mintData, 50);
  }

  mintAccount.data = mintData;
  state.setAccount(mintPubkey, mintAccount);
}

/**
 * InitializeAccount3 instruction
 * Format: [u8 disc][32 bytes owner]
 */
function executeInitializeAccount3(
  instruction: TransactionInstruction,
  state: StateManager,
): void {
  const data = instruction.data;

  if (data.length < 33) {
    throw new Error("Invalid InitializeAccount3 instruction data");
  }

  const owner = new PublicKey(data.slice(1, 33));

  if (instruction.keys.length < 2) {
    throw new Error("InitializeAccount3 requires at least 2 accounts");
  }

  const tokenAccountPubkey = instruction.keys[0].pubkey.toBase58();
  const mintPubkey = instruction.keys[1].pubkey.toBase58();

  const tokenAccount = state.getAccount(tokenAccountPubkey);
  if (!tokenAccount) {
    throw new Error("Token account does not exist");
  }

  if (tokenAccount.data.length !== TOKEN_ACCOUNT_SIZE) {
    throw new Error("Invalid token account size");
  }

  // Create token account data layout (165 bytes)
  const tokenData = Buffer.alloc(TOKEN_ACCOUNT_SIZE);

  // mint (32 bytes)
  Buffer.from(new PublicKey(mintPubkey).toBytes()).copy(tokenData, 0);
  // owner (32 bytes)
  Buffer.from(owner.toBytes()).copy(tokenData, 32);
  // amount (u64 LE)
  tokenData.writeBigUInt64LE(BigInt(0), 64);
  // delegate option (36 bytes) - 0 means none
  tokenData.writeUInt32LE(0, 72);
  // state (u8) - 1 = initialized
  tokenData.writeUInt8(TokenAccountState.Initialized, 108);
  // isNative option (12 bytes) - 0 means none
  tokenData.writeUInt32LE(0, 109);
  // delegatedAmount (u64 LE)
  tokenData.writeBigUInt64LE(BigInt(0), 121);
  // closeAuthority option (36 bytes) - 0 means none
  tokenData.writeUInt32LE(0, 129);

  tokenAccount.data = tokenData;
  state.setAccount(tokenAccountPubkey, tokenAccount);
}

/**
 * MintTo instruction
 * Format: [u8 disc][u64 amount LE]
 */
function executeMintTo(
  instruction: TransactionInstruction,
  state: StateManager,
  signers: Set<string>,
): void {
  const data = instruction.data;

  if (data.length < 9) {
    throw new Error("Invalid MintTo instruction data");
  }

  const amount = data.readBigUInt64LE(1);

  if (instruction.keys.length < 3) {
    throw new Error("MintTo requires at least 3 accounts");
  }

  const mintPubkey = instruction.keys[0].pubkey.toBase58();
  const destinationPubkey = instruction.keys[1].pubkey.toBase58();
  const authorityPubkey = instruction.keys[2].pubkey.toBase58();

  // Verify authority is a signer
  if (!signers.has(authorityPubkey)) {
    throw new Error("Authority must be a signer");
  }

  const mintAccount = state.getAccount(mintPubkey);
  if (!mintAccount || mintAccount.data.length !== MINT_ACCOUNT_SIZE) {
    throw new Error("Invalid mint account");
  }

  // Verify authority matches mint authority
  const mintAuthority = new PublicKey(mintAccount.data.slice(4, 36)).toBase58();
  if (mintAuthority !== authorityPubkey) {
    throw new Error("Invalid mint authority");
  }

  const destinationAccount = state.getAccount(destinationPubkey);
  if (
    !destinationAccount ||
    destinationAccount.data.length !== TOKEN_ACCOUNT_SIZE
  ) {
    throw new Error("Invalid destination token account");
  }

  // Update destination balance
  const currentAmount = destinationAccount.data.readBigUInt64LE(64);
  const newAmount = currentAmount + amount;
  destinationAccount.data.writeBigUInt64LE(newAmount, 64);
  state.setAccount(destinationPubkey, destinationAccount);

  // Update mint supply
  const currentSupply = mintAccount.data.readBigUInt64LE(36);
  const newSupply = currentSupply + amount;
  mintAccount.data.writeBigUInt64LE(newSupply, 36);
  state.setAccount(mintPubkey, mintAccount);
}

/**
 * Transfer instruction
 * Format: [u8 disc][u64 amount LE]
 */
function executeTransfer(
  instruction: TransactionInstruction,
  state: StateManager,
  signers: Set<string>,
): void {
  const data = instruction.data;

  if (data.length < 9) {
    throw new Error("Invalid Transfer instruction data");
  }

  const amount = data.readBigUInt64LE(1);

  if (instruction.keys.length < 3) {
    throw new Error("Transfer requires at least 3 accounts");
  }

  const sourcePubkey = instruction.keys[0].pubkey.toBase58();
  const destinationPubkey = instruction.keys[1].pubkey.toBase58();
  const ownerPubkey = instruction.keys[2].pubkey.toBase58();

  // Verify owner is a signer
  if (!signers.has(ownerPubkey)) {
    throw new Error("Owner must be a signer");
  }

  const sourceAccount = state.getAccount(sourcePubkey);
  if (!sourceAccount || sourceAccount.data.length !== TOKEN_ACCOUNT_SIZE) {
    throw new Error("Invalid source token account");
  }

  // Verify owner matches
  const sourceOwner = new PublicKey(
    sourceAccount.data.slice(32, 64),
  ).toBase58();
  if (sourceOwner !== ownerPubkey) {
    throw new Error("Invalid token account owner");
  }

  const destinationAccount = state.getAccount(destinationPubkey);
  if (
    !destinationAccount ||
    destinationAccount.data.length !== TOKEN_ACCOUNT_SIZE
  ) {
    throw new Error("Invalid destination token account");
  }

  // Check sufficient balance
  const sourceAmount = sourceAccount.data.readBigUInt64LE(64);
  if (sourceAmount < amount) {
    throw new Error("Insufficient token balance");
  }

  // Perform transfer
  const newSourceAmount = sourceAmount - amount;
  sourceAccount.data.writeBigUInt64LE(newSourceAmount, 64);
  state.setAccount(sourcePubkey, sourceAccount);

  const destAmount = destinationAccount.data.readBigUInt64LE(64);
  const newDestAmount = destAmount + amount;
  destinationAccount.data.writeBigUInt64LE(newDestAmount, 64);
  state.setAccount(destinationPubkey, destinationAccount);
}

/**
 * TransferChecked instruction
 * Format: [u8 disc][u64 amount LE][u8 decimals]
 */
function executeTransferChecked(
  instruction: TransactionInstruction,
  state: StateManager,
  signers: Set<string>,
): void {
  const data = instruction.data;

  if (data.length < 10) {
    throw new Error("Invalid TransferChecked instruction data");
  }

  const amount = data.readBigUInt64LE(1);
  const decimals = data.readUInt8(9);

  if (instruction.keys.length < 4) {
    throw new Error("TransferChecked requires at least 4 accounts");
  }

  const sourcePubkey = instruction.keys[0].pubkey.toBase58();
  const mintPubkey = instruction.keys[1].pubkey.toBase58();
  const destinationPubkey = instruction.keys[2].pubkey.toBase58();
  const ownerPubkey = instruction.keys[3].pubkey.toBase58();

  // Verify owner is a signer
  if (!signers.has(ownerPubkey)) {
    throw new Error("Owner must be a signer");
  }

  const mintAccount = state.getAccount(mintPubkey);
  if (!mintAccount || mintAccount.data.length !== MINT_ACCOUNT_SIZE) {
    throw new Error("Invalid mint account");
  }

  // Verify decimals
  const mintDecimals = mintAccount.data.readUInt8(44);
  if (mintDecimals !== decimals) {
    throw new Error("Decimals mismatch");
  }

  const sourceAccount = state.getAccount(sourcePubkey);
  if (!sourceAccount || sourceAccount.data.length !== TOKEN_ACCOUNT_SIZE) {
    throw new Error("Invalid source token account");
  }

  // Verify owner matches
  const sourceOwner = new PublicKey(
    sourceAccount.data.slice(32, 64),
  ).toBase58();
  if (sourceOwner !== ownerPubkey) {
    throw new Error("Invalid token account owner");
  }

  const destinationAccount = state.getAccount(destinationPubkey);
  if (
    !destinationAccount ||
    destinationAccount.data.length !== TOKEN_ACCOUNT_SIZE
  ) {
    throw new Error("Invalid destination token account");
  }

  // Check sufficient balance
  const sourceAmount = sourceAccount.data.readBigUInt64LE(64);
  if (sourceAmount < amount) {
    throw new Error("Insufficient token balance");
  }

  // Perform transfer
  const newSourceAmount = sourceAmount - amount;
  sourceAccount.data.writeBigUInt64LE(newSourceAmount, 64);
  state.setAccount(sourcePubkey, sourceAccount);

  const destAmount = destinationAccount.data.readBigUInt64LE(64);
  const newDestAmount = destAmount + amount;
  destinationAccount.data.writeBigUInt64LE(newDestAmount, 64);
  state.setAccount(destinationPubkey, destinationAccount);
}

/**
 * Burn instruction
 * Format: [u8 disc][u64 amount LE]
 */
function executeBurn(
  instruction: TransactionInstruction,
  state: StateManager,
  signers: Set<string>,
): void {
  const data = instruction.data;

  if (data.length < 9) {
    throw new Error("Invalid Burn instruction data");
  }

  const amount = data.readBigUInt64LE(1);

  if (instruction.keys.length < 3) {
    throw new Error("Burn requires at least 3 accounts");
  }

  const tokenAccountPubkey = instruction.keys[0].pubkey.toBase58();
  const mintPubkey = instruction.keys[1].pubkey.toBase58();
  const ownerPubkey = instruction.keys[2].pubkey.toBase58();

  // Verify owner is a signer
  if (!signers.has(ownerPubkey)) {
    throw new Error("Owner must be a signer");
  }

  const tokenAccount = state.getAccount(tokenAccountPubkey);
  if (!tokenAccount || tokenAccount.data.length !== TOKEN_ACCOUNT_SIZE) {
    throw new Error("Invalid token account");
  }

  // Verify owner matches
  const accountOwner = new PublicKey(
    tokenAccount.data.slice(32, 64),
  ).toBase58();
  if (accountOwner !== ownerPubkey) {
    throw new Error("Invalid token account owner");
  }

  const mintAccount = state.getAccount(mintPubkey);
  if (!mintAccount || mintAccount.data.length !== MINT_ACCOUNT_SIZE) {
    throw new Error("Invalid mint account");
  }

  // Check sufficient balance
  const currentAmount = tokenAccount.data.readBigUInt64LE(64);
  if (currentAmount < amount) {
    throw new Error("Insufficient token balance");
  }

  // Burn tokens
  const newAmount = currentAmount - amount;
  tokenAccount.data.writeBigUInt64LE(newAmount, 64);
  state.setAccount(tokenAccountPubkey, tokenAccount);

  // Reduce mint supply
  const currentSupply = mintAccount.data.readBigUInt64LE(36);
  const newSupply = currentSupply - amount;
  mintAccount.data.writeBigUInt64LE(newSupply, 36);
  state.setAccount(mintPubkey, mintAccount);
}

/**
 * CloseAccount instruction
 * Format: [u8 disc]
 */
function executeCloseAccount(
  instruction: TransactionInstruction,
  state: StateManager,
  signers: Set<string>,
): void {
  if (instruction.keys.length < 3) {
    throw new Error("CloseAccount requires at least 3 accounts");
  }

  const accountPubkey = instruction.keys[0].pubkey.toBase58();
  const destinationPubkey = instruction.keys[1].pubkey.toBase58();
  const ownerPubkey = instruction.keys[2].pubkey.toBase58();

  // Verify owner is a signer
  if (!signers.has(ownerPubkey)) {
    throw new Error("Owner must be a signer");
  }

  const account = state.getAccount(accountPubkey);
  if (!account) {
    throw new Error("Account does not exist");
  }

  // For token accounts, verify balance is zero
  if (account.data.length === TOKEN_ACCOUNT_SIZE) {
    const balance = account.data.readBigUInt64LE(64);
    if (balance > 0) {
      throw new Error("Token account balance must be zero");
    }

    // Verify owner matches
    const accountOwner = new PublicKey(account.data.slice(32, 64)).toBase58();
    if (accountOwner !== ownerPubkey) {
      throw new Error("Invalid token account owner");
    }
  }

  // Transfer remaining lamports to destination
  let destination = state.getAccount(destinationPubkey);
  if (!destination) {
    destination = {
      pubkey: destinationPubkey,
      lamports: 0,
      owner: SYSTEM_PROGRAM_ID.toBase58(),
      data: Buffer.alloc(0),
      executable: false,
      rentEpoch: 0,
    };
  }
  destination.lamports += account.lamports;
  state.setAccount(destinationPubkey, destination);

  // Delete the account
  state.deleteAccount(accountPubkey);
}

/**
 * Parse token account data and return balance information
 */
export function parseTokenAccountBalance(data: Buffer): {
  amount: bigint;
  decimals: number;
} {
  if (data.length !== TOKEN_ACCOUNT_SIZE) {
    throw new Error("Invalid token account data");
  }

  const amount = data.readBigUInt64LE(64);

  return { amount, decimals: 0 }; // We'll get decimals from the mint
}

/**
 * Get decimals from a mint account
 */
export function getMintDecimals(mintData: Buffer): number {
  if (mintData.length !== MINT_ACCOUNT_SIZE) {
    throw new Error("Invalid mint account data");
  }
  return mintData.readUInt8(44);
}
