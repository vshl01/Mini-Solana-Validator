# Quick Test Reference

## Start Server

```bash
npm start
```

## Run All Tests

```bash
./test-all.sh
```

## Quick Individual Tests

### 1. Health Check

```bash
curl http://localhost:3000/health
```

### 2. Get Version

```bash
curl -X POST http://localhost:3000 -H "Content-Type: application/json" -d '{"jsonrpc":"2.0","id":1,"method":"getVersion"}'
```

### 3. Get Slot

```bash
curl -X POST http://localhost:3000 -H "Content-Type: application/json" -d '{"jsonrpc":"2.0","id":1,"method":"getSlot"}'
```

### 4. Get Block Height

```bash
curl -X POST http://localhost:3000 -H "Content-Type: application/json" -d '{"jsonrpc":"2.0","id":1,"method":"getBlockHeight"}'
```

### 5. Get Latest Blockhash

```bash
curl -X POST http://localhost:3000 -H "Content-Type: application/json" -d '{"jsonrpc":"2.0","id":1,"method":"getLatestBlockhash"}'
```

### 6. Request Airdrop (1 SOL)

```bash
curl -X POST http://localhost:3000 -H "Content-Type: application/json" -d '{"jsonrpc":"2.0","id":1,"method":"requestAirdrop","params":["11111111111111111111111111111111",1000000000]}'
```

### 7. Get Balance

```bash
curl -X POST http://localhost:3000 -H "Content-Type: application/json" -d '{"jsonrpc":"2.0","id":1,"method":"getBalance","params":["11111111111111111111111111111111"]}'
```

### 8. Get Account Info

```bash
curl -X POST http://localhost:3000 -H "Content-Type: application/json" -d '{"jsonrpc":"2.0","id":1,"method":"getAccountInfo","params":["11111111111111111111111111111111",{"encoding":"base64"}]}'
```

### 9. Get Rent Exemption (165 bytes)

```bash
curl -X POST http://localhost:3000 -H "Content-Type: application/json" -d '{"jsonrpc":"2.0","id":1,"method":"getMinimumBalanceForRentExemption","params":[165]}'
```

### 10. Get Token Accounts by Owner

```bash
curl -X POST http://localhost:3000 -H "Content-Type: application/json" -d '{"jsonrpc":"2.0","id":1,"method":"getTokenAccountsByOwner","params":["11111111111111111111111111111111",{"programId":"TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"},{"encoding":"base64"}]}'
```

## With Pretty Output (requires jq)

```bash
curl -s -X POST http://localhost:3000 -H "Content-Type: application/json" -d '{"jsonrpc":"2.0","id":1,"method":"getVersion"}' | jq
```

## Full Test Suite

For complete transaction testing with real signatures:

```bash
npm run test:example
```

## Documentation

- Full test commands: [TEST_COMMANDS.md](TEST_COMMANDS.md)
- Implementation details: [IMPLEMENTATION.md](IMPLEMENTATION.md)
- Quick start guide: [QUICKSTART.md](QUICKSTART.md)
- User documentation: [README.md](README.md)
