# PixelQueue 🎨

An AI-powered image generation queue server with Model Context Protocol (MCP) integration for Claude Code and Cursor. Generate images with cost controls, queue management, and seamless IDE integration.

![PixelQueue Demo](https://img.shields.io/badge/AI-Image_Generation-blue?style=for-the-badge)
![MCP Compatible](https://img.shields.io/badge/MCP-Compatible-green?style=for-the-badge)
![Claude Code](https://img.shields.io/badge/Claude-Code-orange?style=for-the-badge)

## ✨ Features

- 🚀 **Queue-based processing** with BullMQ and Redis
- 🤖 **MCP integration** for Claude Code and Cursor
- 💰 **Cost tracking** and daily budget limits
- ☁️ **Flexible storage** (S3 + local fallback)
- 🔄 **Real-time status** monitoring
- 🎯 **Multiple AI providers** (OpenAI DALL-E 3)
- 🖼️ **HTTP asset server** for cross-project access
- 📊 **Progress tracking** and job management

## 🏗️ Architecture

```
┌─────────────────┐    ┌──────────────┐    ┌─────────────────┐
│   Claude Code   │────│  MCP Server  │────│   Redis Queue   │
│     Cursor      │    │   (Tools)    │    │    (BullMQ)     │
└─────────────────┘    └──────────────┘    └─────────────────┘
                              │                       │
                              └───────────────────────┼─────────┐
                                                     │         │
┌─────────────────┐    ┌──────────────┐    ┌─────────▼─────────▼┐
│   HTTP Server   │────│    Storage   │    │      Worker       │
│  (Asset URLs)   │    │ (S3/Local)   │    │  (Image Gen)      │
└─────────────────┘    └──────────────┘    └───────────────────┘
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- Redis server
- OpenAI API key

### Installation

1. **Clone and install dependencies:**
```bash
git clone https://github.com/Snack-JPG/PixelQueue.git
cd PixelQueue
pnpm install
```

2. **Configure environment:**
```bash
cp .env.example .env
# Edit .env with your settings
```

3. **Start Redis** (if not running):
```bash
# macOS with Homebrew
brew services start redis

# Docker
docker run -d -p 6379:6379 redis:alpine

# Linux
sudo systemctl start redis
```

4. **Start the services:**

**Terminal 1 - Worker (Image Processing):**
```bash
pnpm dev:worker
```

**Terminal 2 - Asset Server (HTTP URLs):**
```bash
ASSET_SERVER_PORT=3010 pnpm -F worker dev:server
```

**Terminal 3 - MCP Server (Claude/Cursor Integration):**
```bash
pnpm dev:server
```

## ⚙️ Configuration

### Environment Variables

```bash
# Required
REDIS_URL=redis://127.0.0.1:6379
OPENAI_API_KEY=your-openai-api-key

# Optional - Asset Server
ASSET_SERVER_PORT=3010
ASSET_SERVER_URL=http://localhost:3010

# Optional - S3 Storage (falls back to local if not set)
S3_BUCKET=your-bucket-name
S3_ACCESS_KEY=your-aws-access-key
S3_SECRET_KEY=your-aws-secret-key
S3_ENDPOINT=https://s3.amazonaws.com

# Optional - Worker Settings
WORKER_CONCURRENCY=2
DAILY_BUDGET_USD=10.00
```

### MCP Integration

Add to your Claude Code configuration:

```json
{
  "mcpServers": {
    "pixelqueue": {
      "command": "node",
      "args": ["/path/to/PixelQueue/packages/mcp-server/dist/index.js"],
      "env": {
        "REDIS_URL": "redis://127.0.0.1:6379"
      }
    }
  }
}
```

## 🎯 Usage

### Via Claude Code/Cursor (MCP Tools)

Once configured, use these tools in Claude Code:

#### `img.queue` - Generate Images
```javascript
await img.queue({
  prompt: "A pixel art robot at a computer terminal",
  style: "pixel",
  size: "1024x1024",
  quality: "hd"
})
```

#### `img.status` - Check Progress
```javascript
await img.status({ jobId: "job-123" })
```

#### `img.asset` - Get Image URL
```javascript
await img.asset({ jobId: "job-123" })
```

#### `img.list` - List Recent Jobs
```javascript
await img.list({ limit: 10, state: "completed" })
```

#### `img.cancel` - Cancel Jobs
```javascript
await img.cancel({ jobId: "job-123" })
```

### Direct API Usage

You can also queue jobs directly:

```javascript
import { Queue } from 'bullmq';
import IORedis from 'ioredis';

const redis = new IORedis('redis://127.0.0.1:6379');
const imageQueue = new Queue('image-jobs', { connection: redis });

const job = await imageQueue.add('generate', {
  prompt: 'A beautiful sunset over mountains',
  style: 'artistic',
  size: '1024x1024',
  quality: 'hd',
  provider: 'openai',
  format: 'png'
});

console.log('Job queued:', job.id);
```

### HTTP Asset Access

Generated images are served via HTTP for easy access:

```bash
# List all assets
curl http://localhost:3010/list

# Download an image
curl -o image.png "http://localhost:3010/assets/abc123.png"

# Check server health
curl http://localhost:3010/health
```

## 🎨 Image Generation Options

### Supported Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `prompt` | string | *required* | Image description (4-2000 chars) |
| `style` | enum | `realistic` | `pixel`, `sprite`, `flat`, `realistic`, `artistic` |
| `size` | enum | `512x512` | `32x32`, `64x64`, `256x256`, `512x512`, `1024x1024` |
| `quality` | enum | `standard` | `standard`, `hd` |
| `format` | enum | `png` | `png`, `jpg`, `webp` |
| `provider` | string | `openai` | AI provider to use |
| `n` | number | `1` | Number of images (1-4) |
| `seed` | number | *optional* | Random seed for reproducibility |
| `priority` | enum | `normal` | `low`, `normal`, `high` |

### Style Examples

```javascript
// Pixel art style
await img.queue({
  prompt: "A retro game character",
  style: "pixel",
  size: "256x256"
})

// Artistic style
await img.queue({
  prompt: "Abstract digital landscape",
  style: "artistic",
  quality: "hd"
})

// Realistic style
await img.queue({
  prompt: "Professional headshot photo",
  style: "realistic",
  size: "1024x1024"
})
```

## 💰 Cost Management

PixelQueue includes built-in cost tracking:

- **Daily budget limits** (default: $10.00)
- **Per-image cost tracking**
- **Provider cost reporting**
- **Budget overflow protection**

Current pricing (OpenAI DALL-E 3):
- Standard quality: $0.04 per image
- HD quality: $0.08 per image

## 🔧 Development

### Project Structure

```
PixelQueue/
├── packages/
│   ├── shared/          # Common types and schemas
│   │   └── src/schema.ts
│   ├── mcp-server/      # MCP integration
│   │   └── src/index.ts
│   └── worker/          # Image processing
│       ├── src/
│       │   ├── worker.ts
│       │   ├── server.ts
│       │   ├── providers/
│       │   └── storage/
│       └── assets/      # Generated images
├── .env                 # Environment config
└── package.json         # Workspace config
```

### Adding New AI Providers

1. Create provider file in `packages/worker/src/providers/`
2. Implement the `GenerationResult` interface:

```typescript
interface GenerationResult {
  buffer: Buffer;
  width: number;
  height: number;
  costUsd: number;
  providerId: string;
}
```

3. Update worker routing in `worker.ts`

### Custom Storage Backends

Extend the storage system by implementing:

```typescript
async function putObject(
  key: string, 
  buffer: Buffer, 
  contentType: string
): Promise<string>
```

## 📊 Monitoring

### Job States
- `waiting` - Queued for processing
- `active` - Currently generating
- `completed` - Successfully finished
- `failed` - Error occurred

### Health Checks
```bash
# Worker health (check logs)
pnpm dev:worker

# Asset server health
curl http://localhost:3010/health

# Redis connection
redis-cli ping
```

### Debugging

Enable verbose logging:
```bash
DEBUG=pixelqueue:* pnpm dev:worker
```

Check job details:
```javascript
const job = await imageQueue.getJob('job-id');
console.log('State:', await job.getState());
console.log('Progress:', job.progress);
console.log('Data:', job.data);
```

## 🚀 Production Deployment

### Docker Setup

```dockerfile
# Dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
EXPOSE 3010
CMD ["npm", "start"]
```

### Environment Setup

```bash
# Production .env
REDIS_URL=redis://production-redis:6379
OPENAI_API_KEY=sk-...
S3_BUCKET=production-pixelqueue-assets
S3_ACCESS_KEY=AKIA...
S3_SECRET_KEY=...
ASSET_SERVER_URL=https://assets.yourapp.com
DAILY_BUDGET_USD=100.00
WORKER_CONCURRENCY=4
```

### Scaling

- **Multiple workers**: Run multiple worker instances
- **Load balancing**: Use nginx/cloudflare for asset server
- **Redis clustering**: Scale Redis for high throughput
- **CDN integration**: Serve S3 assets via CloudFront

## 🛠️ Troubleshooting

### Common Issues

**"Connection refused" errors:**
- Check Redis is running: `redis-cli ping`
- Verify REDIS_URL in .env

**"Missing credentials" for S3:**
- S3 is optional - will fallback to local storage
- Set S3_ACCESS_KEY and S3_SECRET_KEY if needed

**MCP tools not available:**
- Check MCP server is running: `pnpm dev:server`
- Verify Claude Code MCP configuration
- Check server logs for errors

**Images not accessible via HTTP:**
- Start asset server: `pnpm -F worker dev:server`
- Check ASSET_SERVER_PORT environment variable
- Verify assets directory exists

### Performance Tips

- Use Redis persistence for job durability
- Enable S3 for persistent storage
- Adjust WORKER_CONCURRENCY based on system resources
- Monitor daily budget usage
- Use image optimization for smaller file sizes

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

### Development Workflow

```bash
# Install dependencies
pnpm install

# Start development environment
pnpm dev:worker    # Terminal 1
pnpm -F worker dev:server  # Terminal 2
pnpm dev:server    # Terminal 3

# Run tests
pnpm test

# Build for production
pnpm build
```

## 📄 License

MIT License - see [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [Model Context Protocol](https://modelcontextprotocol.io/) for IDE integration
- [BullMQ](https://bullmq.io/) for robust job queuing
- [OpenAI](https://openai.com/) for DALL-E 3 API
- [Sharp](https://sharp.pixelplumbing.com/) for image processing

---

**Made with ❤️ for the AI development community**

For support, please open an issue on [GitHub](https://github.com/Snack-JPG/PixelQueue/issues).