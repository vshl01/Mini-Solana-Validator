/**
 * Blockhash management for transaction validation
 */

import bs58 from "bs58";
import { BlockhashInfo } from "./types";

/**
 * Manages blockhashes for the mini Solana validator
 */
export class BlockhashManager {
  private validBlockhashes: Map<string, number> = new Map();
  private blockHeight: number = 0;

  constructor() {
    this.generateNewBlockhash();
  }

  /**
   * Generate a new blockhash
   */
  private generateNewBlockhash(): string {
    // Generate a random 32-byte hash and encode as base58
    const randomBytes = Buffer.alloc(32);
    for (let i = 0; i < 32; i++) {
      randomBytes[i] = Math.floor(Math.random() * 256);
    }
    const blockhash = bs58.encode(randomBytes);

    this.validBlockhashes.set(blockhash, this.blockHeight);

    return blockhash;
  }

  /**
   * Get the latest blockhash
   */
  getLatestBlockhash(): BlockhashInfo {
    // Generate a new blockhash for each request to ensure uniqueness
    this.blockHeight++;
    const blockhash = this.generateNewBlockhash();

    return {
      blockhash,
      lastValidBlockHeight: this.blockHeight + 150, // Valid for 150 blocks
    };
  }

  /**
   * Check if a blockhash is valid (was issued by this server)
   */
  isValidBlockhash(blockhash: string): boolean {
    return this.validBlockhashes.has(blockhash);
  }

  /**
   * Update block height (should be called after processing transactions)
   */
  updateBlockHeight(height: number): void {
    this.blockHeight = height;

    // Clean up old blockhashes (older than 150 blocks)
    for (const [hash, blockHeight] of this.validBlockhashes.entries()) {
      if (this.blockHeight - blockHeight > 150) {
        this.validBlockhashes.delete(hash);
      }
    }
  }
}
