/**
 * Transaction processor with signature verification
 */

import { Transaction } from "@solana/web3.js";
import nacl from "tweetnacl";
import { StateManager } from "./state";
import { BlockhashManager } from "./blockhash";
import {
  SYSTEM_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
  ASSOCIATED_TOKEN_PROGRAM_ID,
} from "./constants";
import { executeSystemInstruction } from "./programs/system";
import { executeTokenInstruction } from "./programs/token";
import { executeAssociatedTokenInstruction } from "./programs/associated-token";

/**
 * Process a Solana transaction
 */
export function processTransaction(
  encodedTx: string,
  state: StateManager,
  blockhashManager: BlockhashManager,
): string {
  // Decode base64 transaction
  const txBuffer = Buffer.from(encodedTx, "base64");

  // Deserialize transaction
  let transaction: Transaction;
  try {
    transaction = Transaction.from(txBuffer);
  } catch (error) {
    throw new Error(`Failed to deserialize transaction: ${error}`);
  }

  // Verify the transaction has a valid blockhash from this server
  if (!transaction.recentBlockhash) {
    throw new Error("Transaction missing recent blockhash");
  }

  if (!blockhashManager.isValidBlockhash(transaction.recentBlockhash)) {
    throw new Error("Invalid blockhash: not issued by this server");
  }

  // Verify all signatures
  const message = transaction.serializeMessage();
  const signers = new Set<string>();

  if (!transaction.signatures || transaction.signatures.length === 0) {
    throw new Error("Transaction has no signatures");
  }

  for (let i = 0; i < transaction.signatures.length; i++) {
    const signature = transaction.signatures[i];

    // Check for missing/invalid signature (all zeros)
    const signatureBuffer = Buffer.from(signature.signature || []);
    if (
      signatureBuffer.length !== 64 ||
      signatureBuffer.every((byte) => byte === 0)
    ) {
      throw new Error(`Missing or invalid signature at index ${i}`);
    }

    const publicKey = signature.publicKey;
    const publicKeyBuffer = publicKey.toBuffer();

    // Verify signature using ed25519
    const isValid = nacl.sign.detached.verify(
      message,
      signatureBuffer,
      publicKeyBuffer,
    );

    if (!isValid) {
      throw new Error(
        `Invalid signature for public key ${publicKey.toBase58()}`,
      );
    }

    signers.add(publicKey.toBase58());
  }

  // Execute all instructions in order
  try {
    for (const instruction of transaction.instructions) {
      const programId = instruction.programId.toBase58();

      if (programId === SYSTEM_PROGRAM_ID.toBase58()) {
        executeSystemInstruction(instruction, state, signers);
      } else if (programId === TOKEN_PROGRAM_ID.toBase58()) {
        executeTokenInstruction(instruction, state, signers);
      } else if (programId === ASSOCIATED_TOKEN_PROGRAM_ID.toBase58()) {
        executeAssociatedTokenInstruction(instruction, state, signers);
      } else {
        throw new Error(`Unsupported program: ${programId}`);
      }
    }
  } catch (error) {
    throw new Error(`Transaction execution failed: ${error}`);
  }

  // Increment slot after successful transaction
  state.incrementSlot();

  // Update blockhash manager with new block height
  blockhashManager.updateBlockHeight(state.getBlockHeight());

  // Return the first signature as the transaction signature (base58 encoded)
  const bs58 = require("bs58");
  const signatureBase58 = bs58.encode(transaction.signatures[0].signature!);

  // Record the transaction
  state.recordTransaction(signatureBase58);

  return signatureBase58;
}
