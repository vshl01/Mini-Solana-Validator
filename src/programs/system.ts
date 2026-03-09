/**
 * System Program implementation
 * Program ID: 11111111111111111111111111111111
 */

import { PublicKey, TransactionInstruction } from "@solana/web3.js";
import { StateManager } from "../state";
import { SystemInstruction, SYSTEM_PROGRAM_ID } from "../constants";

/**
 * Execute a System Program instruction
 */
export function executeSystemInstruction(
  instruction: TransactionInstruction,
  state: StateManager,
  signers: Set<string>,
): void {
  const data = instruction.data;

  if (data.length < 4) {
    throw new Error("Invalid system instruction data");
  }

  // Read discriminator as u32 little-endian
  const discriminator = data.readUInt32LE(0);

  switch (discriminator) {
    case SystemInstruction.CreateAccount:
      executeCreateAccount(instruction, state, signers);
      break;

    case SystemInstruction.Transfer:
      executeTransfer(instruction, state, signers);
      break;

    default:
      throw new Error(`Unsupported system instruction: ${discriminator}`);
  }
}

/**
 * CreateAccount instruction
 * Format: [u32 disc][u64 lamports][u64 space][32-byte owner pubkey]
 */
function executeCreateAccount(
  instruction: TransactionInstruction,
  state: StateManager,
  signers: Set<string>,
): void {
  const data = instruction.data;

  if (data.length < 52) {
    throw new Error("Invalid CreateAccount instruction data");
  }

  const lamports = Number(data.readBigUInt64LE(4));
  const space = Number(data.readBigUInt64LE(12));
  const ownerPubkey = new PublicKey(data.slice(20, 52)).toBase58();

  if (instruction.keys.length < 2) {
    throw new Error("CreateAccount requires at least 2 accounts");
  }

  const payerPubkey = instruction.keys[0].pubkey.toBase58();
  const newAccountPubkey = instruction.keys[1].pubkey.toBase58();

  // Verify new account is a signer
  if (!signers.has(newAccountPubkey)) {
    throw new Error("New account must be a signer");
  }

  // Check if account already exists
  if (state.accountExists(newAccountPubkey)) {
    throw new Error("Account already exists");
  }

  // Get payer account - must exist and have balance
  const payerAccount = state.getAccount(payerPubkey);
  if (!payerAccount) {
    throw new Error("Payer account does not exist");
  }

  // Check payer has sufficient balance
  if (payerAccount.lamports < lamports) {
    throw new Error("Insufficient funds");
  }

  // Debit payer
  payerAccount.lamports -= lamports;
  state.setAccount(payerPubkey, payerAccount);

  // Create new account
  const newAccount = {
    pubkey: newAccountPubkey,
    lamports,
    owner: ownerPubkey,
    data: Buffer.alloc(space),
    executable: false,
    rentEpoch: 0,
  };
  state.setAccount(newAccountPubkey, newAccount);
}

/**
 * Transfer instruction
 * Format: [u32 disc][u64 lamports]
 */
function executeTransfer(
  instruction: TransactionInstruction,
  state: StateManager,
  signers: Set<string>,
): void {
  const data = instruction.data;

  if (data.length < 12) {
    throw new Error("Invalid Transfer instruction data");
  }

  const lamports = Number(data.readBigUInt64LE(4));

  if (instruction.keys.length < 2) {
    throw new Error("Transfer requires at least 2 accounts");
  }

  const fromPubkey = instruction.keys[0].pubkey.toBase58();
  const toPubkey = instruction.keys[1].pubkey.toBase58();

  // Verify sender is a signer
  if (!signers.has(fromPubkey)) {
    throw new Error("Sender must be a signer");
  }

  // Get accounts - sender must exist
  const fromAccount = state.getAccount(fromPubkey);
  if (!fromAccount) {
    throw new Error("Sender account does not exist");
  }

  // Get or create receiver account
  let toAccount = state.getAccount(toPubkey);
  if (!toAccount) {
    toAccount = {
      pubkey: toPubkey,
      lamports: 0,
      owner: SYSTEM_PROGRAM_ID.toBase58(),
      data: Buffer.alloc(0),
      executable: false,
      rentEpoch: 0,
    };
  }

  // Check sufficient balance
  if (fromAccount.lamports < lamports) {
    throw new Error("Insufficient funds");
  }

  // Perform transfer
  fromAccount.lamports -= lamports;
  toAccount.lamports += lamports;

  state.setAccount(fromPubkey, fromAccount);
  state.setAccount(toPubkey, toAccount);
}
