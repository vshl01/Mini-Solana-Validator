/**
 * Mini Solana Validator - Main Entry Point
 *
 * A production-grade, in-memory Solana-compatible JSON-RPC server
 * that processes real Solana transactions with full signature verification.
 *
 * Supports:
 * - System Program (transfers, account creation)
 * - SPL Token Program (minting, transfers, burns)
 * - Associated Token Account Program (ATA creation)
 */

import express, { Request, Response } from "express";
import { StateManager } from "./state";
import { BlockhashManager } from "./blockhash";
import { handleRpcRequest } from "./rpc";
import { JsonRpcRequest } from "./types";
import { RpcErrorCode } from "./constants";

// Initialize server components
const app = express();
const state = new StateManager();
const blockhashManager = new BlockhashManager();

// Middleware
app.use(express.json({ limit: "10mb" }));

// Request logging middleware (for debugging)
app.use((req: Request, _res: Response, next) => {
  if (req.method === "POST" && req.path === "/") {
    const method = req.body?.method || "unknown";
    console.log(`[${new Date().toISOString()}] RPC Request: ${method}`);
  }
  next();
});

/**
 * Main JSON-RPC 2.0 endpoint
 */
app.post("/", (req: Request, res: Response): void => {
  try {
    // Validate request body
    if (!req.body || typeof req.body !== "object") {
      res.json({
        jsonrpc: "2.0",
        id: null,
        error: {
          code: RpcErrorCode.INVALID_REQUEST,
          message: "Invalid request: body must be a JSON object",
        },
      });
      return;
    }

    const request = req.body as JsonRpcRequest;

    // Validate required fields
    if (!request.method || typeof request.method !== "string") {
      res.json({
        jsonrpc: "2.0",
        id: request.id || null,
        error: {
          code: RpcErrorCode.INVALID_REQUEST,
          message: "Invalid request: missing or invalid method",
        },
      });
      return;
    }

    // Handle the RPC request
    const response = handleRpcRequest(request, state, blockhashManager);

    // Log errors for debugging
    if (response.error) {
      console.error(`[ERROR] ${request.method}: ${response.error.message}`);
    }

    res.json(response);
  } catch (error: any) {
    // Catch-all error handler
    console.error("[FATAL ERROR]", error);
    res.json({
      jsonrpc: "2.0",
      id: null,
      error: {
        code: RpcErrorCode.INVALID_REQUEST,
        message: error.message || "Internal server error",
      },
    });
  }
});

/**
 * Health check endpoint
 */
app.get("/health", (_req: Request, res: Response) => {
  res.json({
    status: "ok",
    slot: state.getSlot(),
    blockHeight: state.getBlockHeight(),
  });
});

/**
 * 404 handler for unsupported paths
 */
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    jsonrpc: "2.0",
    id: null,
    error: {
      code: RpcErrorCode.INVALID_REQUEST,
      message: "Not found. Use POST / for JSON-RPC requests",
    },
  });
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log("╔════════════════════════════════════════════════════════╗");
  console.log("║        Mini Solana Validator - RPC Server             ║");
  console.log("╚════════════════════════════════════════════════════════╝");
  console.log("");
  console.log(`✓ Server listening on port ${PORT}`);
  console.log(`✓ JSON-RPC endpoint: http://localhost:${PORT}/`);
  console.log(`✓ Health check: http://localhost:${PORT}/health`);
  console.log("");
  console.log("Supported Programs:");
  console.log("  • System Program (11111111111111111111111111111111)");
  console.log(
    "  • SPL Token Program (TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA)",
  );
  console.log(
    "  • Associated Token Account Program (ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL)",
  );
  console.log("");
  console.log("Ready to process transactions! 🚀");
  console.log("");
});
