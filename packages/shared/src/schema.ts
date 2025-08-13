import { z } from "zod";

export const ImageSpec = z.object({
  prompt: z.string().min(4).max(2000),
  negatives: z.string().default(""),
  size: z.enum(["32x32", "64x64", "256x256", "512x512", "1024x1024"]).default("512x512"),
  style: z.enum(["pixel", "sprite", "flat", "realistic", "artistic"]).default("realistic"),
  format: z.enum(["png", "jpg", "webp"]).default("png"),
  provider: z.string().default("openai"),
  n: z.number().min(1).max(4).default(1),
  seed: z.number().int().optional(),
  quality: z.enum(["standard", "hd"]).default("standard"),
  priority: z.enum(["low", "normal", "high"]).default("normal")
});

export type ImageSpec = z.infer<typeof ImageSpec>;

export interface JobResult {
  jobId: string;
  state: "waiting" | "active" | "completed" | "failed";
  progress?: number;
  url?: string;
  width?: number;
  height?: number;
  sha256?: string;
  costUsd?: number;
  providerId?: string;
  error?: string;
  createdAt?: string;
  completedAt?: string;
}

export interface AssetMetadata {
  url: string;
  width: number;
  height: number;
  sha256: string;
  mime: string;
  size: number;
  costUsd?: number;
  providerId: string;
}