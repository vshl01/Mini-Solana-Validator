/**
 * Example client demonstrating Mini Solana Validator capabilities
 *
 * This file shows how to interact with the validator using standard
 * Solana client libraries.
 */

import {
  Connection,
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  LAMPORTS_PER_SOL,
} from "@solana/web3.js";
import { TOKEN_PROGRAM_ID } from "@solana/spl-token";

// Connect to the local validator (disable WebSocket to avoid ws errors)
const connection = new Connection("http://localhost:3000", {
  commitment: "confirmed",
  wsEndpoint: undefined, // Disable WebSocket
});

/**
 * Example 1: Basic RPC methods
 */
async function testBasicRpc() {
  console.log("=== Testing Basic RPC Methods ===\n");

  // Get version
  const version = await connection.getVersion();
  console.log("✓ Version:", version);

  // Get slot
  const slot = await connection.getSlot();
  console.log("✓ Slot:", slot);

  // Get block height
  const blockHeight = await connection.getBlockHeight();
  console.log("✓ Block Height:", blockHeight);

  // Get latest blockhash
  const { blockhash } = await connection.getLatestBlockhash();
  console.log("✓ Latest Blockhash:", blockhash);

  console.log("");
}

/**
 * Example 2: SOL transfers
 */
async function testSolTransfers() {
  console.log("=== Testing SOL Transfers ===\n");

  // Create keypairs
  const sender = Keypair.generate();
  const receiver = Keypair.generate();

  console.log("Sender:", sender.publicKey.toBase58());
  console.log("Receiver:", receiver.publicKey.toBase58());

  // Airdrop to sender
  console.log("\n✓ Requesting airdrop...");
  await connection.requestAirdrop(sender.publicKey, 2 * LAMPORTS_PER_SOL);

  // Check balance
  const senderBalance = await connection.getBalance(sender.publicKey);
  console.log("✓ Sender balance:", senderBalance / LAMPORTS_PER_SOL, "SOL");

  // Transfer SOL
  console.log("\n✓ Transferring 1 SOL...");
  const transaction = new Transaction().add(
    SystemProgram.transfer({
      fromPubkey: sender.publicKey,
      toPubkey: receiver.publicKey,
      lamports: LAMPORTS_PER_SOL,
    }),
  );

  // Get recent blockhash
  const { blockhash } = await connection.getLatestBlockhash();
  transaction.recentBlockhash = blockhash;
  transaction.feePayer = sender.publicKey;

  // Sign transaction
  transaction.sign(sender);

  // Send transaction
  const rawTransaction = transaction.serialize();
  const signature = await connection.sendRawTransaction(rawTransaction, {
    skipPreflight: true,
  });
  console.log("✓ Transaction signature:", signature);

  // Wait a bit for transaction to process
  await new Promise((resolve) => setTimeout(resolve, 500));

  // Check balances
  const newSenderBalance = await connection.getBalance(sender.publicKey);
  const receiverBalance = await connection.getBalance(receiver.publicKey);
  console.log("✓ Sender balance:", newSenderBalance / LAMPORTS_PER_SOL, "SOL");
  console.log("✓ Receiver balance:", receiverBalance / LAMPORTS_PER_SOL, "SOL");

  console.log("");
}

/**
 * Example 3: Token operations
 *
 * Note: Token operations using @solana/spl-token helper functions require WebSocket support.
 * This validator only supports HTTP JSON-RPC, so we'll demonstrate the RPC methods instead.
 */
async function testTokenOperations() {
  console.log("=== Testing Token Query Methods ===\n");

  const owner = Keypair.generate();

  console.log("✓ Testing getTokenAccountsByOwner (empty)...");
  const tokenAccounts = await connection.getTokenAccountsByOwner(
    owner.publicKey,
    { programId: TOKEN_PROGRAM_ID },
  );
  console.log("✓ Token accounts found:", tokenAccounts.value.length);
  console.log(
    "✓ Result:",
    tokenAccounts.value.length === 0 ? "Empty (expected)" : "Has accounts",
  );

  console.log("\n✓ Testing getMinimumBalanceForRentExemption...");
  const rentMint = await connection.getMinimumBalanceForRentExemption(82); // Mint size
  const rentToken = await connection.getMinimumBalanceForRentExemption(165); // Token account size
  console.log("✓ Rent for mint (82 bytes):", rentMint, "lamports");
  console.log("✓ Rent for token account (165 bytes):", rentToken, "lamports");

  console.log(
    "\nNote: Full token operations (mint creation, minting tokens, etc.)",
  );
  console.log(
    "require sending real transactions. The validator supports this via",
  );
  console.log("sendTransaction RPC method with proper signature verification.");

  console.log("");
}

/**
 * Example 4: Account creation
 */
async function testAccountCreation() {
  console.log("=== Testing Account Creation ===\n");

  const payer = Keypair.generate();
  const newAccount = Keypair.generate();

  // Airdrop to payer
  await connection.requestAirdrop(payer.publicKey, 2 * LAMPORTS_PER_SOL);

  console.log("✓ Creating new account...");
  const transaction = new Transaction().add(
    SystemProgram.createAccount({
      fromPubkey: payer.publicKey,
      newAccountPubkey: newAccount.publicKey,
      lamports: await connection.getMinimumBalanceForRentExemption(100),
      space: 100,
      programId: SystemProgram.programId,
    }),
  );

  // Get recent blockhash
  const { blockhash } = await connection.getLatestBlockhash();
  transaction.recentBlockhash = blockhash;
  transaction.feePayer = payer.publicKey;

  // Sign transaction
  transaction.sign(payer, newAccount);

  // Send transaction
  const rawTransaction = transaction.serialize();
  await connection.sendRawTransaction(rawTransaction, {
    skipPreflight: true,
  });

  // Wait for transaction to process
  await new Promise((resolve) => setTimeout(resolve, 500));

  // Verify account was created
  const accountInfo = await connection.getAccountInfo(newAccount.publicKey);
  console.log("✓ Account created with", accountInfo?.data.length, "bytes");
  console.log("✓ Account lamports:", accountInfo?.lamports);

  console.log("");
}

/**
 * Run all examples
 */
async function main() {
  console.log("╔═══════════════════════════════════════════════════════════╗");
  console.log("║     Mini Solana Validator - Example Client               ║");
  console.log("╚═══════════════════════════════════════════════════════════╝");
  console.log("");

  try {
    await testBasicRpc();
    await testSolTransfers();
    await testTokenOperations();
    await testAccountCreation();

    console.log("═══════════════════════════════════════════════════════════");
    console.log("✓ All examples completed successfully!");
    console.log("═══════════════════════════════════════════════════════════");
  } catch (error) {
    console.error("\n❌ Error:", error);
    process.exit(1);
  }
}

// Run if this file is executed directly
if (require.main === module) {
  main();
}

export {
  testBasicRpc,
  testSolTransfers,
  testTokenOperations,
  testAccountCreation,
};
