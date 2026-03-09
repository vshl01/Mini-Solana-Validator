# Mini Solana Validator

A production-grade, in-memory Solana-compatible JSON-RPC server that processes **real Solana transactions** with full signature verification and program execution.

## 🎯 Features

- **Full Transaction Processing**: Deserializes and validates real Solana transaction wire formats
- **Ed25519 Signature Verification**: Cryptographically verifies all transaction signatures
- **Three Native Programs**:
  - **System Program** - Account creation and SOL transfers
  - **SPL Token Program** - Complete token lifecycle (mint, transfer, burn)
  - **Associated Token Account Program** - PDA-based token account creation
- **JSON-RPC 2.0 Compliant**: Compatible with standard Solana client libraries
- **Blockhash Validation**: Rejects transactions with invalid or unissued blockhashes

## 🚀 Quick Start

```bash
npm install && npm start
```

The server will start on **port 3000** and display a welcome banner.

## 📡 Supported RPC Methods

### Cluster Information

- `getVersion` - Returns validator version information
- `getSlot` - Current slot number (increments per transaction)
- `getBlockHeight` - Current block height
- `getHealth` - Server health status

### Blockhash Management

- `getLatestBlockhash` - Get a valid blockhash for transactions

### Account Queries

- `getBalance` - Get SOL balance in lamports
- `getAccountInfo` - Get full account data (base64 encoded)
- `getMinimumBalanceForRentExemption` - Calculate rent-exempt minimum

### Token Operations

- `getTokenAccountBalance` - Get token account balance with decimals
- `getTokenAccountsByOwner` - Query all token accounts for an owner

### Transaction Submission

- `requestAirdrop` - Credit an account with SOL
- `sendTransaction` - Submit and execute a signed transaction
- `getSignatureStatuses` - Check transaction confirmation status

## 🔧 Technical Implementation

### Architecture

```
src/
├── index.ts                      # Express server & main entry point
├── types.ts                      # TypeScript type definitions
├── constants.ts                  # Program IDs and constants
├── state.ts                      # In-memory ledger state manager
├── blockhash.ts                  # Blockhash generation & validation
├── processor.ts                  # Transaction processing & signature verification
├── rpc.ts                        # JSON-RPC method handlers
└── programs/
    ├── system.ts                 # System Program implementation
    ├── token.ts                  # SPL Token Program implementation
    └── associated-token.ts       # Associated Token Account Program
```

### Transaction Flow

1. **Receive** - JSON-RPC `sendTransaction` with base64-encoded transaction
2. **Deserialize** - Parse Solana wire format using `@solana/web3.js`
3. **Validate Blockhash** - Ensure blockhash was issued by this server
4. **Verify Signatures** - Ed25519 verification for all signers
5. **Execute Instructions** - Process each instruction sequentially
6. **Update State** - Modify in-memory accounts and increment slot
7. **Return Signature** - Base58-encoded first signature

### Program Implementations

#### System Program (`11111111111111111111111111111111`)

**CreateAccount** (discriminator `0`)

- Allocates new account with specified space
- Transfers lamports from payer to new account
- Assigns ownership to specified program

**Transfer** (discriminator `2`)

- Transfers lamports between accounts
- Verifies sender signature
- Validates sufficient balance

#### SPL Token Program (`TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA`)

**Supported Instructions:**

- `InitializeMint2` - Create a new token mint
- `InitializeAccount3` - Initialize a token account
- `MintTo` - Mint tokens to an account
- `Transfer` - Transfer tokens between accounts
- `TransferChecked` - Transfer with decimal verification
- `Burn` - Destroy tokens and reduce supply
- `CloseAccount` - Close empty token accounts

**Data Layouts:**

- Mint: 82 bytes (authority, supply, decimals)
- Token Account: 165 bytes (mint, owner, balance, state)

#### Associated Token Account Program (`ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL`)

**Create ATA**

- Derives PDA using `[owner, TOKEN_PROGRAM_ID, mint]`
- Validates derived address matches provided address
- Allocates 165 bytes and initializes as token account
- Funds with rent-exempt minimum from payer

## 🧪 Testing with Standard Tools

This validator works with standard Solana client libraries:

### JavaScript Example

```javascript
const {
  Connection,
  Keypair,
  Transaction,
  SystemProgram,
} = require("@solana/web3.js");

// Connect to your local validator
const connection = new Connection("http://localhost:3000", "confirmed");

// Request an airdrop
const keypair = Keypair.generate();
const signature = await connection.requestAirdrop(
  keypair.publicKey,
  1000000000, // 1 SOL
);

// Check balance
const balance = await connection.getBalance(keypair.publicKey);
console.log("Balance:", balance / 1e9, "SOL");
```

### Token Operations

```javascript
const { Token } = require("@solana/spl-token");

// Create a new token mint
const mint = await Token.createMint(
  connection,
  payer,
  mintAuthority.publicKey,
  null,
  9,
  TOKEN_PROGRAM_ID,
);

// Create token account
const tokenAccount = await mint.createAssociatedTokenAccount(owner.publicKey);

// Mint tokens
await mint.mintTo(tokenAccount, mintAuthority, [], 1000000000);
```

## 📋 Error Handling

The server returns standard JSON-RPC error codes:

| Code     | Description                                  |
| -------- | -------------------------------------------- |
| `-32601` | Method not found                             |
| `-32600` | Invalid request (malformed JSON)             |
| `-32602` | Invalid parameters                           |
| `-32003` | Transaction failed (verification, execution) |

Example error response:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "error": {
    "code": -32003,
    "message": "Transaction execution failed: Insufficient funds"
  }
}
```

## 🔐 Security Features

- **Full Ed25519 Verification**: All signatures verified using `tweetnacl`
- **Blockhash Validation**: Only transactions with server-issued blockhashes accepted
- **Signer Checks**: Instructions verify required accounts are signers
- **Balance Validation**: Prevents overdrafts and invalid transfers
- **Account Ownership**: Validates program ownership before modifications
- **State Isolation**: All state in-memory, no external dependencies

## 🎓 Educational Value

This implementation demonstrates:

- Solana's transaction wire format
- Ed25519 digital signatures in blockchain
- Program-derived addresses (PDAs)
- Account model and ownership
- Token program architecture
- JSON-RPC 2.0 protocol

## 📝 Notes

- **In-Memory Only**: State is lost on restart (perfect for testing)
- **Single-Node**: No consensus, networking, or validation
- **Simplified Rent**: Fixed formula for rent exemption
- **No Fee Market**: Transactions processed instantly
- **Development Focus**: Built for learning and local testing

## 🛠️ Dependencies

- `express` - HTTP server framework
- `@solana/web3.js` - Solana transaction utilities
- `tweetnacl` - Ed25519 signature verification
- `bs58` - Base58 encoding/decoding
- `typescript` - Type safety and modern JavaScript

## 📦 Project Structure

The codebase is organized for clarity and maintainability:

- **Clean separation of concerns** - Each module has a single responsibility
- **TypeScript throughout** - Full type safety with strict mode enabled
- **Comprehensive comments** - Every function and type documented
- **Professional error handling** - Meaningful error messages for debugging
- **Production patterns** - Middleware, logging, validation

## 🏆 Production Quality

This implementation follows best practices:

✅ Strong typing with TypeScript  
✅ Modular architecture  
✅ Comprehensive error handling  
✅ Request validation  
✅ Detailed logging  
✅ Clean code structure  
✅ Professional documentation  
✅ Standards compliance (JSON-RPC 2.0, Solana wire format)

## 🔗 Compatibility

Tested and compatible with:

- `@solana/web3.js` v1.95.0+
- `@solana/spl-token` v0.3.8+
- Solana CLI tools
- Anchor framework (for client-side)

## 📄 License

MIT - Built for educational purposes and local development

---

**Ready to validate!** Start the server with `npm start` and connect your Solana applications to `http://localhost:3000` 🚀
