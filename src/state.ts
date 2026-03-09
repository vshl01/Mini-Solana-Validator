/**
 * State management for accounts, transactions, and blockchain state
 */

import { PublicKey } from "@solana/web3.js";
import { Account, ProcessedTransaction } from "./types";
import { SYSTEM_PROGRAM_ID } from "./constants";

/**
 * Manages the in-memory state of the mini Solana validator
 */
export class StateManager {
  private accounts: Map<string, Account> = new Map();
  private processedTransactions: Map<string, ProcessedTransaction> = new Map();
  private slot: number = 1;
  private blockHeight: number = 1;

  constructor() {
    // Initialize with default state
  }

  /**
   * Get the current slot
   */
  getSlot(): number {
    return this.slot;
  }

  /**
   * Get the current block height
   */
  getBlockHeight(): number {
    return this.blockHeight;
  }

  /**
   * Increment slot after processing a transaction
   */
  incrementSlot(): void {
    this.slot++;
    this.blockHeight++;
  }

  /**
   * Get an account by public key (returns null if doesn't exist)
   */
  getAccount(pubkey: string): Account | null {
    return this.accounts.get(pubkey) || null;
  }

  /**
   * Get an account or create a default one if it doesn't exist
   */
  getOrCreateAccount(pubkey: string): Account {
    let account = this.accounts.get(pubkey);
    if (!account) {
      account = {
        pubkey,
        lamports: 0,
        owner: SYSTEM_PROGRAM_ID.toBase58(),
        data: Buffer.alloc(0),
        executable: false,
        rentEpoch: 0,
      };
      // Don't set in map yet - let the transaction explicitly create it
    }
    return account;
  }

  /**
   * Set or update an account
   */
  setAccount(pubkey: string, account: Account): void {
    this.accounts.set(pubkey, account);
  }

  /**
   * Delete an account
   */
  deleteAccount(pubkey: string): void {
    this.accounts.delete(pubkey);
  }

  /**
   * Check if an account exists (has lamports or data)
   */
  accountExists(pubkey: string): boolean {
    const account = this.accounts.get(pubkey);
    return (
      account !== undefined && (account.lamports > 0 || account.data.length > 0)
    );
  }

  /**
   * Get all token accounts owned by a specific owner
   */
  getTokenAccountsByOwner(
    ownerPubkey: string,
    mintPubkey?: string,
    programId?: string,
  ): Array<{ pubkey: string; account: Account }> {
    const results: Array<{ pubkey: string; account: Account }> = [];

    for (const [pubkey, account] of this.accounts.entries()) {
      // Filter by program ID if specified
      if (programId && account.owner !== programId) {
        continue;
      }

      // Check if this is a token account (165 bytes)
      if (account.data.length !== 165) {
        continue;
      }

      // Parse token account data to check owner
      const accountOwner = new PublicKey(account.data.slice(32, 64)).toBase58();
      if (accountOwner !== ownerPubkey) {
        continue;
      }

      // Filter by mint if specified
      if (mintPubkey) {
        const accountMint = new PublicKey(account.data.slice(0, 32)).toBase58();
        if (accountMint !== mintPubkey) {
          continue;
        }
      }

      results.push({ pubkey, account });
    }

    return results;
  }

  /**
   * Record a processed transaction
   */
  recordTransaction(signature: string): void {
    this.processedTransactions.set(signature, {
      signature,
      slot: this.slot,
      err: null,
    });
  }

  /**
   * Get a processed transaction
   */
  getTransaction(signature: string): ProcessedTransaction | null {
    return this.processedTransactions.get(signature) || null;
  }

  /**
   * Credit lamports to an account (for airdrops)
   */
  airdrop(pubkey: string, lamports: number): void {
    let account = this.getAccount(pubkey);
    if (!account) {
      account = {
        pubkey,
        lamports: 0,
        owner: SYSTEM_PROGRAM_ID.toBase58(),
        data: Buffer.alloc(0),
        executable: false,
        rentEpoch: 0,
      };
    }
    account.lamports += lamports;
    this.setAccount(pubkey, account);
  }
}
