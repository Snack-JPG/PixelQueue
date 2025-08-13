import { config } from "dotenv";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
config({ path: join(__dirname, "../../../.env") });

import { Worker } from "bullmq";
import IORedis from "ioredis";
import sharp from "sharp";
import crypto from "crypto";
import { ImageSpec, AssetMetadata } from "@pixelqueue/shared";
import { generateWithOpenAI } from "./providers/openai.js";
import { putObject, generateAssetKey } from "./storage/s3.js";

const redis = new IORedis(process.env.REDIS_URL || "redis://127.0.0.1:6379", {
  maxRetriesPerRequest: null,
});

function sha256(buffer: Buffer): string {
  return crypto.createHash("sha256").update(buffer).digest("hex");
}

async function processImage(buffer: Buffer, spec: ImageSpec): Promise<Buffer> {
  let image = sharp(buffer);
  
  // Handle custom sizes (resize if needed)
  if (spec.size !== "1024x1024") {
    const [width, height] = spec.size.split("x").map(Number);
    image = image.resize(width, height, { 
      kernel: spec.style === "pixel" ? "nearest" : "lanczos3",
      fit: "cover" 
    });
  }

  // Convert format if needed
  if (spec.format === "jpg") {
    image = image.jpeg({ quality: 85 });
  } else if (spec.format === "webp") {
    image = image.webp({ quality: 85 });
  } else {
    image = image.png();
  }

  return await image.toBuffer();
}

export const imageWorker = new Worker(
  "image-jobs",
  async (job) => {
    try {
      const spec = ImageSpec.parse(job.data);
      
      console.log(`Processing job ${job.id}: ${spec.prompt.substring(0, 50)}...`);
      
      job.updateProgress(10);

      // Cost estimation and budget checks could go here
      // For now, we'll set a simple daily budget limit
      const dailyBudgetUsd = parseFloat(process.env.DAILY_BUDGET_USD || "10");
      
      job.updateProgress(20);

      // Generate image using provider
      let result;
      switch (spec.provider) {
        case "openai":
        default:
          result = await generateWithOpenAI(spec);
          break;
      }

      job.updateProgress(60);

      // Post-process image if needed
      const processedBuffer = await processImage(result.buffer, spec);
      const hash = sha256(processedBuffer);
      
      job.updateProgress(80);

      // Store to S3 or local storage
      const key = generateAssetKey(processedBuffer, spec.format);
      const url = await putObject(key, processedBuffer, `image/${spec.format}`);

      job.updateProgress(95);

      // Get final image info
      const imageInfo = await sharp(processedBuffer).metadata();
      
      const metadata: AssetMetadata = {
        url,
        width: imageInfo.width || result.width,
        height: imageInfo.height || result.height,
        sha256: hash,
        mime: `image/${spec.format}`,
        size: processedBuffer.length,
        costUsd: result.costUsd,
        providerId: result.providerId,
      };

      job.updateProgress(100);

      console.log(`Job ${job.id} completed successfully. Cost: $${result.costUsd}`);
      
      return metadata;
    } catch (error) {
      console.error(`Job ${job.id} failed:`, error);
      throw error;
    }
  },
  {
    connection: redis,
    concurrency: parseInt(process.env.WORKER_CONCURRENCY || "2"),
  }
);

imageWorker.on("completed", (job) => {
  console.log(`✅ Job ${job.id} completed`);
});

imageWorker.on("failed", (job, err) => {
  console.error(`❌ Job ${job?.id} failed:`, err.message);
});

imageWorker.on("stalled", (jobId) => {
  console.warn(`⚠️ Job ${jobId} stalled`);
});

process.on("SIGINT", async () => {
  console.log("Shutting down worker...");
  await imageWorker.close();
  await redis.disconnect();
  process.exit(0);
});

console.log("🚀 Pixelqueue worker started");