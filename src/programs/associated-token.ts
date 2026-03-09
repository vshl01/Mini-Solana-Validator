/**
 * Associated Token Account (ATA) Program implementation
 * Program ID: ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL
 */

import { PublicKey, TransactionInstruction } from "@solana/web3.js";
import { StateManager } from "../state";
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
  TOKEN_ACCOUNT_SIZE,
  TokenAccountState,
} from "../constants";

/**
 * Find the associated token address for the given wallet and mint
 */
export function findAssociatedTokenAddress(
  walletAddress: PublicKey,
  tokenMintAddress: PublicKey,
): PublicKey {
  const seeds = [
    walletAddress.toBuffer(),
    TOKEN_PROGRAM_ID.toBuffer(),
    tokenMintAddress.toBuffer(),
  ];

  const [address] = PublicKey.findProgramAddressSync(
    seeds,
    ASSOCIATED_TOKEN_PROGRAM_ID,
  );
  return address;
}

/**
 * Execute an Associated Token Account Program instruction
 */
export function executeAssociatedTokenInstruction(
  instruction: TransactionInstruction,
  state: StateManager,
  signers: Set<string>,
): void {
  // ATA Create instruction (discriminator 0 or empty)
  executeCreateAssociatedTokenAccount(instruction, state, signers);
}

/**
 * Create Associated Token Account instruction
 * Accounts: [payer, ata, owner, mint, systemProgram, tokenProgram]
 */
function executeCreateAssociatedTokenAccount(
  instruction: TransactionInstruction,
  state: StateManager,
  signers: Set<string>,
): void {
  if (instruction.keys.length < 6) {
    throw new Error(
      "CreateAssociatedTokenAccount requires at least 6 accounts",
    );
  }

  const payerPubkey = instruction.keys[0].pubkey.toBase58();
  const ataPubkey = instruction.keys[1].pubkey.toBase58();
  const ownerPubkey = instruction.keys[2].pubkey;
  const mintPubkey = instruction.keys[3].pubkey;

  // Verify payer is a signer
  if (!signers.has(payerPubkey)) {
    throw new Error("Payer must be a signer");
  }

  // Derive the expected ATA address
  const expectedAta = findAssociatedTokenAddress(ownerPubkey, mintPubkey);
  if (expectedAta.toBase58() !== ataPubkey) {
    throw new Error("Provided ATA address does not match derived address");
  }

  // Check if ATA already exists
  if (state.accountExists(ataPubkey)) {
    throw new Error("Associated token account already exists");
  }

  // Calculate rent-exempt minimum
  const rentExemptMinimum =
    getMinimumBalanceForRentExemption(TOKEN_ACCOUNT_SIZE);

  // Get payer account - must exist
  const payerAccount = state.getAccount(payerPubkey);
  if (!payerAccount) {
    throw new Error("Payer account does not exist");
  }

  if (payerAccount.lamports < rentExemptMinimum) {
    throw new Error("Insufficient funds for rent");
  }

  // Debit payer
  payerAccount.lamports -= rentExemptMinimum;
  state.setAccount(payerPubkey, payerAccount);

  // Create the ATA account
  const ataAccount = {
    pubkey: ataPubkey,
    lamports: rentExemptMinimum,
    owner: TOKEN_PROGRAM_ID.toBase58(),
    data: Buffer.alloc(TOKEN_ACCOUNT_SIZE),
    executable: false,
    rentEpoch: 0,
  };

  // Initialize token account data
  const tokenData = ataAccount.data;

  // mint (32 bytes)
  Buffer.from(mintPubkey.toBytes()).copy(tokenData, 0);
  // owner (32 bytes)
  Buffer.from(ownerPubkey.toBytes()).copy(tokenData, 32);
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

  ataAccount.data = tokenData;
  state.setAccount(ataPubkey, ataAccount);
}

/**
 * Calculate minimum balance for rent exemption
 */
export function getMinimumBalanceForRentExemption(dataSize: number): number {
  // Simple formula: (dataSize + 128) * 2
  return (dataSize + 128) * 2;
}
