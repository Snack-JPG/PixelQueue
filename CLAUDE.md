# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Pixelqueue is an AI image generation queue server that integrates with Claude Code and Cursor via MCP (Model Context Protocol). It provides a queued, cost-controlled system for generating images using AI providers like OpenAI DALL-E 3.

## Architecture

The project uses a monorepo structure with pnpm workspaces containing three main packages:

- **`packages/shared/`** - Common types and schemas (Zod-based) shared between components
- **`packages/mcp-server/`** - MCP server that exposes image generation tools to Claude Code/Cursor
- **`packages/worker/`** - Background worker that processes image generation jobs

### Core Components

- **Queue System**: Uses BullMQ with Redis for job management and processing
- **MCP Integration**: Provides tools (`img.queue`, `img.status`, `img.asset`, `img.list`, `img.cancel`) via MCP protocol
- **Storage**: Supports both S3-compatible storage and local file storage with automatic fallback
- **Image Processing**: Uses Sharp for post-processing (resizing, format conversion)
- **Cost Controls**: Built-in budget tracking and daily spending limits

### Key Data Flow

1. MCP server receives image generation requests via tools
2. Jobs are queued in Redis using BullMQ
3. Worker processes jobs using configured AI providers (OpenAI)
4. Generated images are post-processed and stored
5. Results are returned with metadata including cost and asset URLs

## Development Commands

```bash
# Install dependencies
pnpm install

# Build all packages
pnpm build

# Development mode
pnpm dev:server    # Start MCP server in dev mode
pnpm dev:worker    # Start worker in dev mode

# Production
pnpm start         # Start MCP server in production
```

## Environment Setup

Copy `.env.example` to `.env` and configure:

- `REDIS_URL` - Redis connection string (required)
- `OPENAI_API_KEY` - OpenAI API key for DALL-E 3 (required)
- `S3_*` variables - Optional S3 storage config (falls back to local)
- `WORKER_CONCURRENCY` - Number of concurrent jobs (default: 2)
- `DAILY_BUDGET_USD` - Daily spending limit (default: 10.00)

## Key Files

- **`packages/shared/src/schema.ts`** - Central schema definitions using Zod
- **`packages/mcp-server/src/index.ts`** - MCP server implementation with tool handlers
- **`packages/worker/src/worker.ts`** - Main worker logic and job processing
- **`packages/worker/src/providers/openai.ts`** - OpenAI DALL-E 3 integration
- **`packages/worker/src/storage/s3.ts`** - Storage abstraction (S3 + local fallback)

## Adding New AI Providers

1. Create a new provider file in `packages/worker/src/providers/`
2. Implement the `GenerationResult` interface
3. Update the worker's provider routing logic
4. Add provider-specific configuration to environment variables

## MCP Tool Usage

The server exposes these tools to Claude Code:

- `img.queue` - Queue image generation with custom parameters (prompt, size, style, etc.)
- `img.status` - Check job progress and status
- `img.asset` - Retrieve completed image URL and metadata
- `img.list` - List recent jobs with optional state filtering
- `img.cancel` - Cancel queued or running jobs

## Testing

Start Redis locally, configure environment variables, then run the development commands to test the complete pipeline.