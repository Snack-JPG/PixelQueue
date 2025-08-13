# Contributing to PixelQueue 🤝

Thank you for your interest in contributing to PixelQueue! This document provides guidelines and information for contributors.

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- pnpm (recommended) or npm
- Redis server
- OpenAI API key
- Git

### Development Setup

1. **Fork and clone the repository:**
```bash
git clone https://github.com/your-username/PixelQueue.git
cd PixelQueue
```

2. **Install dependencies:**
```bash
pnpm install
```

3. **Set up environment:**
```bash
cp .env.example .env
# Edit .env with your API keys and settings
```

4. **Start Redis:**
```bash
# macOS with Homebrew
brew services start redis

# Docker
docker run -d -p 6379:6379 redis:alpine
```

5. **Start development environment:**
```bash
# Terminal 1: Worker
pnpm dev:worker

# Terminal 2: Asset Server
ASSET_SERVER_PORT=3010 pnpm -F worker dev:server

# Terminal 3: MCP Server
pnpm dev:server
```

## 📋 How to Contribute

### 1. Issues

- **Bug Reports**: Use the bug report template
- **Feature Requests**: Use the feature request template
- **Questions**: Use GitHub Discussions

### 2. Pull Requests

1. **Create a feature branch:**
```bash
git checkout -b feature/your-feature-name
```

2. **Make your changes:**
- Follow the existing code style
- Add tests if applicable
- Update documentation

3. **Test your changes:**
```bash
# Run tests (when available)
pnpm test

# Manual testing
# Test image generation
# Test MCP integration
# Test HTTP asset server
```

4. **Commit your changes:**
```bash
git commit -m "feat: add your feature description"
```

5. **Push and create PR:**
```bash
git push origin feature/your-feature-name
# Create pull request on GitHub
```

## 🎯 Areas for Contribution

### High Priority

- **Testing framework** - Unit and integration tests
- **Additional AI providers** - Stability AI, Midjourney, etc.
- **Storage backends** - Google Cloud Storage, Azure Blob
- **MCP tool improvements** - Better error handling, progress updates
- **Performance optimization** - Caching, batching, compression

### Medium Priority

- **Web UI dashboard** - Job monitoring, asset gallery
- **Cost analytics** - Usage reports, budget alerts
- **Image post-processing** - Filters, resizing, formats
- **Authentication** - API keys, user management
- **Webhooks** - Job completion notifications

### Documentation

- **Tutorials** - Step-by-step guides
- **API documentation** - Detailed endpoint docs
- **Architecture guides** - System design explanations
- **Deployment guides** - Docker, Kubernetes, cloud platforms

## 🔧 Technical Guidelines

### Code Style

```typescript
// Use TypeScript for new code
// Follow existing naming conventions
// Add JSDoc comments for public APIs

/**
 * Generates an image using the specified provider
 * @param spec - Image generation specification
 * @returns Promise resolving to generation result
 */
export async function generateImage(spec: ImageSpec): Promise<GenerationResult> {
  // Implementation
}
```

### Architecture Principles

- **Separation of concerns**: MCP server, worker, storage are separate
- **Async processing**: Use queues for heavy operations
- **Error handling**: Graceful degradation and fallbacks
- **Cost awareness**: Track and limit API usage
- **Modularity**: Easy to add new providers and storage backends

### Adding New AI Providers

1. **Create provider file:**
```typescript
// packages/worker/src/providers/your-provider.ts
import { ImageSpec, GenerationResult } from "@pixelqueue/shared";

export async function generateWithYourProvider(spec: ImageSpec): Promise<GenerationResult> {
  // Implement provider-specific logic
  return {
    buffer: imageBuffer,
    width: 1024,
    height: 1024,
    costUsd: 0.05,
    providerId: "your-provider:model-name"
  };
}
```

2. **Update worker routing:**
```typescript
// packages/worker/src/worker.ts
switch (spec.provider) {
  case "openai":
    result = await generateWithOpenAI(spec);
    break;
  case "your-provider":
    result = await generateWithYourProvider(spec);
    break;
}
```

3. **Update schemas:**
```typescript
// packages/shared/src/schema.ts
export const ImageSpec = z.object({
  provider: z.enum(["openai", "your-provider"]).default("openai"),
  // ... other fields
});
```

### Adding Storage Backends

Implement the storage interface:

```typescript
export async function putObject(
  key: string,
  buffer: Buffer,
  contentType: string
): Promise<string> {
  // Your storage implementation
  // Return accessible URL
}
```

## 🧪 Testing

### Manual Testing Checklist

- [ ] Image generation works with different providers
- [ ] MCP tools work in Claude Code/Cursor
- [ ] Asset server serves images correctly
- [ ] Cost tracking is accurate
- [ ] S3 fallback to local storage works
- [ ] Job cancellation works
- [ ] Progress updates work

### Test Cases to Add

- Unit tests for providers
- Integration tests for worker
- MCP server tool tests
- Storage backend tests
- Cost calculation tests
- Queue management tests

## 📚 Documentation

### Code Documentation

- Add JSDoc comments to public functions
- Document complex algorithms
- Explain non-obvious business logic
- Update README for new features

### User Documentation

- Update usage examples
- Add troubleshooting guides
- Create video tutorials
- Write blog posts about features

## 🐛 Bug Reports

Include the following information:

- **Environment**: OS, Node.js version, pnpm version
- **Configuration**: Relevant .env settings (no secrets!)
- **Steps to reproduce**: Exact commands/actions
- **Expected behavior**: What should happen
- **Actual behavior**: What actually happens
- **Logs**: Error messages and relevant logs
- **Screenshots**: If applicable

## 💡 Feature Requests

Use this template:

- **Problem**: What problem does this solve?
- **Solution**: Proposed solution or feature
- **Alternatives**: Other solutions considered
- **Use cases**: How would this be used?
- **Implementation**: Any implementation ideas

## 🔒 Security

- **Never commit secrets** - Use .env.example for templates
- **Validate inputs** - Sanitize user prompts and parameters
- **Rate limiting** - Prevent abuse of expensive APIs
- **Authentication** - Consider auth for production deployments

## 📝 Commit Messages

Use conventional commits:

```
feat: add new AI provider
fix: resolve S3 upload timeout
docs: update installation guide
test: add unit tests for worker
refactor: simplify storage interface
```

## 🎉 Recognition

Contributors will be:
- Listed in the README acknowledgments
- Mentioned in release notes
- Given commit access after multiple contributions
- Invited to discussions about project direction

## 📞 Getting Help

- **GitHub Discussions**: For questions and ideas
- **GitHub Issues**: For bugs and feature requests
- **Discord**: [Join our Discord server] (if available)

## 📄 License

By contributing, you agree that your contributions will be licensed under the MIT License.

---

Thank you for helping make PixelQueue better! 🎨✨