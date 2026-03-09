# Mini Solana Validator - Test Commands

Complete collection of curl commands to test all RPC methods.

## Prerequisites

Start the server first:

```bash
npm start
```

---

## 1. Cluster Information Methods

### getVersion

Get the validator version information.

```bash
curl -X POST http://localhost:3000 \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "getVersion"
  }'
```

**Expected Response:**

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": { "solana-core": "1.18.0", "feature-set": 4215500110 }
}
```

---

### getSlot

Get the current slot number.

```bash
curl -X POST http://localhost:3000 \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 2,
    "method": "getSlot"
  }'
```

**Expected Response:**

```json
{ "jsonrpc": "2.0", "id": 2, "result": 1 }
```

---

### getBlockHeight

Get the current block height.

```bash
curl -X POST http://localhost:3000 \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 3,
    "method": "getBlockHeight"
  }'
```

**Expected Response:**

```json
{ "jsonrpc": "2.0", "id": 3, "result": 1 }
```

---

### getHealth

Check server health status.

```bash
curl -X POST http://localhost:3000 \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 4,
    "method": "getHealth"
  }'
```

**Expected Response:**

```json
{ "jsonrpc": "2.0", "id": 4, "result": "ok" }
```

---

## 2. Blockhash Methods

### getLatestBlockhash

Get the latest blockhash for transactions.

```bash
curl -X POST http://localhost:3000 \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 5,
    "method": "getLatestBlockhash"
  }'
```

**Expected Response:**

```json
{
  "jsonrpc": "2.0",
  "id": 5,
  "result": {
    "context": { "slot": 1 },
    "value": {
      "blockhash": "3FAisvhnoejpLtudmDa1uq4jnBXC2oTdAyxhCKd8dxu4",
      "lastValidBlockHeight": 151
    }
  }
}
```

**With commitment parameter:**

```bash
curl -X POST http://localhost:3000 \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 5,
    "method": "getLatestBlockhash",
    "params": [{"commitment": "confirmed"}]
  }'
```

---

## 3. Account Query Methods

### getBalance

Get the SOL balance for an account.

```bash
curl -X POST http://localhost:3000 \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 6,
    "method": "getBalance",
    "params": ["11111111111111111111111111111111"]
  }'
```

**Expected Response:**

```json
{
  "jsonrpc": "2.0",
  "id": 6,
  "result": { "context": { "slot": 1 }, "value": 0 }
}
```

---

### getAccountInfo

Get detailed account information.

```bash
curl -X POST http://localhost:3000 \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 7,
    "method": "getAccountInfo",
    "params": [
      "11111111111111111111111111111111",
      {"encoding": "base64"}
    ]
  }'
```

**Expected Response (for non-existent account):**

```json
{
  "jsonrpc": "2.0",
  "id": 7,
  "result": { "context": { "slot": 1 }, "value": null }
}
```

---

### getMinimumBalanceForRentExemption

Calculate minimum balance needed for rent exemption.

```bash
curl -X POST http://localhost:3000 \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 8,
    "method": "getMinimumBalanceForRentExemption",
    "params": [165]
  }'
```

**Expected Response:**

```json
{ "jsonrpc": "2.0", "id": 8, "result": 586 }
```

**For different data sizes:**

```bash
# For mint account (82 bytes)
curl -X POST http://localhost:3000 \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":8,"method":"getMinimumBalanceForRentExemption","params":[82]}'

# Response: {"jsonrpc":"2.0","id":8,"result":420}
```

---

## 4. Token Query Methods

### getTokenAccountBalance

Get token account balance (requires token account to exist first).

```bash
curl -X POST http://localhost:3000 \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 9,
    "method": "getTokenAccountBalance",
    "params": ["<TOKEN_ACCOUNT_PUBKEY>"]
  }'
```

**Expected Response (after creating token account):**

```json
{
  "jsonrpc": "2.0",
  "id": 9,
  "result": {
    "context": { "slot": 5 },
    "value": {
      "amount": "1000000000",
      "decimals": 9,
      "uiAmount": 1.0
    }
  }
}
```

**Error Response (if account doesn't exist):**

```json
{
  "jsonrpc": "2.0",
  "id": 9,
  "error": {
    "code": -32602,
    "message": "Invalid token account"
  }
}
```

---

### getTokenAccountsByOwner

Query all token accounts for an owner.

**Filter by programId:**

```bash
curl -X POST http://localhost:3000 \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 10,
    "method": "getTokenAccountsByOwner",
    "params": [
      "11111111111111111111111111111111",
      {"programId": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"},
      {"encoding": "base64"}
    ]
  }'
```

**Filter by mint:**

```bash
curl -X POST http://localhost:3000 \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 10,
    "method": "getTokenAccountsByOwner",
    "params": [
      "<OWNER_PUBKEY>",
      {"mint": "<MINT_PUBKEY>"},
      {"encoding": "base64"}
    ]
  }'
```

**Expected Response:**

```json
{
  "jsonrpc": "2.0",
  "id": 10,
  "result": {
    "context": { "slot": 1 },
    "value": []
  }
}
```

---

## 5. Transaction Submission Methods

### requestAirdrop

Request an airdrop of lamports to an account.

```bash
curl -X POST http://localhost:3000 \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 11,
    "method": "requestAirdrop",
    "params": [
      "11111111111111111111111111111111",
      1000000000
    ]
  }'
```

**Expected Response:**

```json
{ "jsonrpc": "2.0", "id": 11, "result": "airdrop_signature_base58" }
```

**Then verify the balance:**

```bash
curl -X POST http://localhost:3000 \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 12,
    "method": "getBalance",
    "params": ["11111111111111111111111111111111"]
  }'
```

---

### sendTransaction

Send a signed transaction (requires real transaction data).

```bash
curl -X POST http://localhost:3000 \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 13,
    "method": "sendTransaction",
    "params": [
      "<BASE64_ENCODED_TRANSACTION>",
      {"encoding": "base64"}
    ]
  }'
```

**Expected Response (on success):**

```json
{ "jsonrpc": "2.0", "id": 13, "result": "<SIGNATURE_BASE58>" }
```

**Error Response (invalid signature):**

```json
{
  "jsonrpc": "2.0",
  "id": 13,
  "error": {
    "code": -32003,
    "message": "Transaction execution failed: Invalid signature..."
  }
}
```

**Note:** To test this properly, use the example client:

```bash
npm run test:example
```

---

### getSignatureStatuses

Check the status of transactions by signature.

```bash
curl -X POST http://localhost:3000 \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 14,
    "method": "getSignatureStatuses",
    "params": [
      ["<SIGNATURE1>", "<SIGNATURE2>"]
    ]
  }'
```

**Expected Response:**

```json
{
  "jsonrpc": "2.0",
  "id": 14,
  "result": {
    "context": { "slot": 5 },
    "value": [
      {
        "slot": 3,
        "confirmations": null,
        "err": null,
        "confirmationStatus": "confirmed"
      },
      null
    ]
  }
}
```

---

## 6. Error Testing

### Test Method Not Found

```bash
curl -X POST http://localhost:3000 \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 15,
    "method": "invalidMethod"
  }'
```

**Expected Response:**

```json
{
  "jsonrpc": "2.0",
  "id": 15,
  "error": {
    "code": -32601,
    "message": "Method not found"
  }
}
```

---

### Test Invalid Request

```bash
curl -X POST http://localhost:3000 \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "1.0",
    "id": 16,
    "method": "getSlot"
  }'
```

**Expected Response:**

```json
{
  "jsonrpc": "2.0",
  "id": 16,
  "error": {
    "code": -32600,
    "message": "Invalid JSON-RPC version"
  }
}
```

---

### Test Invalid Parameters

```bash
curl -X POST http://localhost:3000 \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 17,
    "method": "getBalance"
  }'
```

**Expected Response:**

```json
{
  "jsonrpc": "2.0",
  "id": 17,
  "error": {
    "code": -32602,
    "message": "Missing required parameter: pubkey"
  }
}
```

---

## 7. Health Check Endpoint

### HTTP GET /health

```bash
curl http://localhost:3000/health
```

**Expected Response:**

```json
{
  "status": "ok",
  "slot": 1,
  "blockHeight": 1
}
```

---

## 8. Complete Test Sequence

Run all tests in sequence:

```bash
#!/bin/bash

BASE_URL="http://localhost:3000"

echo "Testing Mini Solana Validator..."
echo ""

# 1. Get Version
echo "1. Testing getVersion..."
curl -s -X POST $BASE_URL -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"getVersion"}' | jq
echo ""

# 2. Get Slot
echo "2. Testing getSlot..."
curl -s -X POST $BASE_URL -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":2,"method":"getSlot"}' | jq
echo ""

# 3. Get Block Height
echo "3. Testing getBlockHeight..."
curl -s -X POST $BASE_URL -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":3,"method":"getBlockHeight"}' | jq
echo ""

# 4. Get Health
echo "4. Testing getHealth..."
curl -s -X POST $BASE_URL -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":4,"method":"getHealth"}' | jq
echo ""

# 5. Get Latest Blockhash
echo "5. Testing getLatestBlockhash..."
curl -s -X POST $BASE_URL -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":5,"method":"getLatestBlockhash"}' | jq
echo ""

# 6. Get Balance
echo "6. Testing getBalance..."
curl -s -X POST $BASE_URL -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":6,"method":"getBalance","params":["11111111111111111111111111111111"]}' | jq
echo ""

# 7. Request Airdrop
echo "7. Testing requestAirdrop..."
curl -s -X POST $BASE_URL -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":7,"method":"requestAirdrop","params":["11111111111111111111111111111111",1000000000]}' | jq
echo ""

# 8. Get Balance After Airdrop
echo "8. Testing getBalance after airdrop..."
curl -s -X POST $BASE_URL -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":8,"method":"getBalance","params":["11111111111111111111111111111111"]}' | jq
echo ""

# 9. Get Account Info
echo "9. Testing getAccountInfo..."
curl -s -X POST $BASE_URL -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":9,"method":"getAccountInfo","params":["11111111111111111111111111111111",{"encoding":"base64"}]}' | jq
echo ""

# 10. Get Minimum Balance for Rent Exemption
echo "10. Testing getMinimumBalanceForRentExemption..."
curl -s -X POST $BASE_URL -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":10,"method":"getMinimumBalanceForRentExemption","params":[165]}' | jq
echo ""

# 11. Get Token Accounts By Owner (empty result expected)
echo "11. Testing getTokenAccountsByOwner..."
curl -s -X POST $BASE_URL -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":11,"method":"getTokenAccountsByOwner","params":["11111111111111111111111111111111",{"programId":"TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"},{"encoding":"base64"}]}' | jq
echo ""

# 12. Test Method Not Found
echo "12. Testing error: Method not found..."
curl -s -X POST $BASE_URL -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":12,"method":"invalidMethod"}' | jq
echo ""

# 13. Health Check
echo "13. Testing /health endpoint..."
curl -s $BASE_URL/health | jq
echo ""

echo "All tests completed!"
```

Save this as `test-all.sh`, make it executable with `chmod +x test-all.sh`, and run it.

---

## 9. Using with jq (Pretty Output)

If you have `jq` installed, pipe the output for pretty formatting:

```bash
curl -s -X POST http://localhost:3000 \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"getVersion"}' | jq
```

---

## 10. One-Liners for Quick Testing

```bash
# Quick health check
curl -s http://localhost:3000/health | jq

# Quick slot check
curl -s -X POST http://localhost:3000 -H "Content-Type: application/json" -d '{"jsonrpc":"2.0","id":1,"method":"getSlot"}' | jq

# Quick airdrop
curl -s -X POST http://localhost:3000 -H "Content-Type: application/json" -d '{"jsonrpc":"2.0","id":1,"method":"requestAirdrop","params":["11111111111111111111111111111111",1000000000]}' | jq

# Quick balance check
curl -s -X POST http://localhost:3000 -H "Content-Type: application/json" -d '{"jsonrpc":"2.0","id":1,"method":"getBalance","params":["11111111111111111111111111111111"]}' | jq
```

---

## Notes

- All requests must use `POST` method
- Content-Type must be `application/json`
- The server must be running on port 3000
- For real transaction testing, use the example client: `npm run test:example`
- Slot and block height increment after each transaction
- Blockhashes are unique per request
