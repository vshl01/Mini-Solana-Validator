#!/bin/bash

# Mini Solana Validator - Automated Test Script
# Tests all RPC methods with curl commands

BASE_URL="http://localhost:3000"
BOLD='\033[1m'
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if server is running
echo -e "${BOLD}Checking if server is running...${NC}"
if ! curl -s -f "$BASE_URL/health" > /dev/null 2>&1; then
    echo -e "${RED}❌ Server is not running on port 3000${NC}"
    echo -e "${YELLOW}Please start the server with: npm start${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Server is running${NC}\n"

# Helper function to run test
run_test() {
    local test_name="$1"
    local method="$2"
    local params="$3"
    
    echo -e "${BOLD}Testing: ${test_name}${NC}"
    
    if [ -z "$params" ]; then
        response=$(curl -s -X POST "$BASE_URL" \
            -H "Content-Type: application/json" \
            -d "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"$method\"}")
    else
        response=$(curl -s -X POST "$BASE_URL" \
            -H "Content-Type: application/json" \
            -d "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"$method\",\"params\":$params}")
    fi
    
    echo "$response" | jq 2>/dev/null || echo "$response"
    
    # Check if response contains error
    if echo "$response" | grep -q '"error"'; then
        echo -e "${RED}⚠ Error response${NC}\n"
    else
        echo -e "${GREEN}✓ Success${NC}\n"
    fi
}

echo "════════════════════════════════════════════════════════════"
echo "  Mini Solana Validator - Automated Test Suite"
echo "════════════════════════════════════════════════════════════"
echo ""

# 1. Cluster Information Tests
echo -e "${YELLOW}[CLUSTER INFORMATION]${NC}"
run_test "getVersion" "getVersion"
run_test "getSlot" "getSlot"
run_test "getBlockHeight" "getBlockHeight"
run_test "getHealth" "getHealth"

# 2. Blockhash Tests
echo -e "${YELLOW}[BLOCKHASH]${NC}"
run_test "getLatestBlockhash" "getLatestBlockhash"

# 3. Account Query Tests
echo -e "${YELLOW}[ACCOUNT QUERIES]${NC}"
run_test "getBalance (System Program)" "getBalance" '["11111111111111111111111111111111"]'

# Request airdrop first
echo -e "${BOLD}Requesting airdrop...${NC}"
airdrop_response=$(curl -s -X POST "$BASE_URL" \
    -H "Content-Type: application/json" \
    -d '{"jsonrpc":"2.0","id":1,"method":"requestAirdrop","params":["11111111111111111111111111111111",1000000000]}')
echo "$airdrop_response" | jq 2>/dev/null || echo "$airdrop_response"
echo -e "${GREEN}✓ Airdrop completed${NC}\n"

run_test "getBalance (after airdrop)" "getBalance" '["11111111111111111111111111111111"]'
run_test "getAccountInfo" "getAccountInfo" '["11111111111111111111111111111111",{"encoding":"base64"}]'
run_test "getMinimumBalanceForRentExemption (165 bytes)" "getMinimumBalanceForRentExemption" '[165]'
run_test "getMinimumBalanceForRentExemption (82 bytes)" "getMinimumBalanceForRentExemption" '[82]'

# 4. Token Query Tests
echo -e "${YELLOW}[TOKEN QUERIES]${NC}"
run_test "getTokenAccountsByOwner (by programId)" "getTokenAccountsByOwner" '["11111111111111111111111111111111",{"programId":"TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"},{"encoding":"base64"}]'

# 5. Transaction Status Tests
echo -e "${YELLOW}[TRANSACTION STATUS]${NC}"
# Get the airdrop signature from earlier
signature=$(echo "$airdrop_response" | jq -r '.result' 2>/dev/null)
if [ ! -z "$signature" ] && [ "$signature" != "null" ]; then
    run_test "getSignatureStatuses" "getSignatureStatuses" "[\"$signature\"]"
else
    echo -e "${YELLOW}Skipping getSignatureStatuses (no valid signature)${NC}\n"
fi

# 6. Error Testing
echo -e "${YELLOW}[ERROR HANDLING]${NC}"
run_test "Method Not Found (error expected)" "invalidMethod"
run_test "Invalid Parameters (error expected)" "getBalance"

# 7. Health Endpoint
echo -e "${YELLOW}[HEALTH ENDPOINT]${NC}"
echo -e "${BOLD}Testing: GET /health${NC}"
health_response=$(curl -s "$BASE_URL/health")
echo "$health_response" | jq 2>/dev/null || echo "$health_response"
echo -e "${GREEN}✓ Success${NC}\n"

# Summary
echo "════════════════════════════════════════════════════════════"
echo -e "${GREEN}✓ All tests completed!${NC}"
echo "════════════════════════════════════════════════════════════"
echo ""
echo "RPC Methods Tested:"
echo "  • getVersion"
echo "  • getSlot"
echo "  • getBlockHeight"
echo "  • getHealth"
echo "  • getLatestBlockhash"
echo "  • getBalance"
echo "  • getAccountInfo"
echo "  • getMinimumBalanceForRentExemption"
echo "  • getTokenAccountsByOwner"
echo "  • requestAirdrop"
echo "  • getSignatureStatuses"
echo ""
echo "For real transaction testing with signatures, run:"
echo "  npm run test:example"
echo ""
