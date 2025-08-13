#!/usr/bin/env node

import { config } from "dotenv";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
config({ path: join(__dirname, "../../../.env") });

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { Queue, Job } from "bullmq";
import IORedis from "ioredis";
import { ImageSpec, JobResult } from "@pixelqueue/shared";

const redis = new IORedis(process.env.REDIS_URL || "redis://127.0.0.1:6379", {
  maxRetriesPerRequest: null,
});
const imageQueue = new Queue("image-jobs", { connection: redis });

const server = new Server(
  {
    name: "pixelqueue-mcp",
    version: "0.1.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Tool: Queue image generation job
server.setRequestHandler(
  "tools/call",
  async (request: any) => {
    const { name, arguments: args } = request.params;

  switch (name) {
    case "img.queue": {
      try {
        const spec = ImageSpec.parse(args);
        const job = await imageQueue.add("generate", spec, {
          removeOnComplete: 100,
          removeOnFail: 50,
          priority: spec.priority === "high" ? 1 : spec.priority === "low" ? 10 : 5,
        });
        
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ jobId: job.id, status: "queued" }),
            },
          ],
        };
      } catch (error) {
        return {
          content: [
            {
              type: "text", 
              text: JSON.stringify({ error: `Failed to queue job: ${error}` }),
            },
          ],
          isError: true,
        };
      }
    }

    case "img.status": {
      const { jobId } = z.object({ jobId: z.string() }).parse(args);
      
      try {
        const job = await Job.fromId(imageQueue, jobId);
        if (!job) {
          return {
            content: [
              {
                type: "text",
                text: JSON.stringify({ error: "Job not found" }),
              },
            ],
            isError: true,
          };
        }

        const state = await job.getState();
        const progress = typeof job.progress === "number" ? job.progress : 0;
        const returnValue = (job as any).returnvalue || null;
        
        const result: JobResult = {
          jobId,
          state,
          progress,
          ...returnValue,
          createdAt: new Date(job.timestamp).toISOString(),
        };

        if (job.finishedOn) {
          result.completedAt = new Date(job.finishedOn).toISOString();
        }

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(result),
            },
          ],
        };
      } catch (error) {
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ error: `Failed to get status: ${error}` }),
            },
          ],
          isError: true,
        };
      }
    }

    case "img.asset": {
      const { jobId } = z.object({ jobId: z.string() }).parse(args);
      
      try {
        const job = await Job.fromId(imageQueue, jobId);
        if (!job) {
          return {
            content: [
              {
                type: "text", 
                text: JSON.stringify({ error: "Job not found" }),
              },
            ],
            isError: true,
          };
        }

        const returnValue = (job as any).returnvalue;
        if (!returnValue?.url) {
          return {
            content: [
              {
                type: "text",
                text: JSON.stringify({ error: "Asset not ready" }),
              },
            ],
            isError: true,
          };
        }

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(returnValue),
            },
          ],
        };
      } catch (error) {
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ error: `Failed to get asset: ${error}` }),
            },
          ],
          isError: true,
        };
      }
    }

    case "img.cancel": {
      const { jobId } = z.object({ jobId: z.string() }).parse(args);
      
      try {
        await imageQueue.remove(jobId);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ ok: true }),
            },
          ],
        };
      } catch (error) {
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ error: `Failed to cancel job: ${error}` }),
            },
          ],
          isError: true,
        };
      }
    }

    case "img.list": {
      const { limit = 10, state } = z.object({
        limit: z.number().min(1).max(50).default(10),
        state: z.enum(["waiting", "active", "completed", "failed"]).optional(),
      }).parse(args);
      
      try {
        const states = state ? [state] : ["waiting", "active", "completed", "failed"];
        const jobs = await imageQueue.getJobs(states as any, 0, limit - 1);
        
        const jobList = await Promise.all(
          jobs.map(async (job) => {
            const state = await job.getState();
            const progress = typeof job.progress === "number" ? job.progress : 0;
            return {
              jobId: job.id!,
              state,
              progress,
              createdAt: new Date(job.timestamp).toISOString(),
            };
          })
        );

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ jobs: jobList }),
            },
          ],
        };
      } catch (error) {
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({ error: `Failed to list jobs: ${error}` }),
            },
          ],
          isError: true,
        };
      }
    }

    default:
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: `Unknown tool: ${name}` }),
          },
        ],
        isError: true,
      };
  }
});

// List available tools
server.setRequestHandler(
  "tools/list",
  async (request: any) => {
  return {
    tools: [
      {
        name: "img.queue",
        description: "Queue an AI image generation job with custom parameters",
        inputSchema: {
          type: "object",
          properties: {
            prompt: { type: "string", description: "Image generation prompt", minLength: 4, maxLength: 2000 },
            negatives: { type: "string", description: "Negative prompt", default: "" },
            size: { 
              type: "string", 
              enum: ["32x32", "64x64", "256x256", "512x512", "1024x1024"],
              default: "512x512",
              description: "Image dimensions"
            },
            style: {
              type: "string",
              enum: ["pixel", "sprite", "flat", "realistic", "artistic"],
              default: "realistic",
              description: "Art style"
            },
            format: {
              type: "string", 
              enum: ["png", "jpg", "webp"],
              default: "png",
              description: "Output format"
            },
            provider: { type: "string", default: "openai", description: "AI provider" },
            n: { type: "number", minimum: 1, maximum: 4, default: 1, description: "Number of images" },
            seed: { type: "number", description: "Random seed for reproducible results" },
            quality: {
              type: "string",
              enum: ["standard", "hd"], 
              default: "standard",
              description: "Image quality"
            },
            priority: {
              type: "string",
              enum: ["low", "normal", "high"],
              default: "normal", 
              description: "Job priority"
            }
          },
          required: ["prompt"],
        },
      },
      {
        name: "img.status",
        description: "Check the status of an image generation job",
        inputSchema: {
          type: "object",
          properties: {
            jobId: { type: "string", description: "Job ID to check" },
          },
          required: ["jobId"],
        },
      },
      {
        name: "img.asset",
        description: "Get the generated image URL and metadata",
        inputSchema: {
          type: "object", 
          properties: {
            jobId: { type: "string", description: "Job ID to get asset for" },
          },
          required: ["jobId"],
        },
      },
      {
        name: "img.cancel",
        description: "Cancel a queued or running image generation job",
        inputSchema: {
          type: "object",
          properties: {
            jobId: { type: "string", description: "Job ID to cancel" },
          },
          required: ["jobId"],
        },
      },
      {
        name: "img.list",
        description: "List recent image generation jobs",
        inputSchema: {
          type: "object",
          properties: {
            limit: { type: "number", minimum: 1, maximum: 50, default: 10, description: "Max jobs to return" },
            state: { 
              type: "string", 
              enum: ["waiting", "active", "completed", "failed"],
              description: "Filter by job state"
            },
          },
        },
      },
    ],
  };
});

const transport = new StdioServerTransport();
server.connect(transport);

console.error("Pixelqueue MCP server started");