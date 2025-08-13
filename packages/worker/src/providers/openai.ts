import OpenAI from "openai";
import { ImageSpec } from "@pixelqueue/shared";

let openai: OpenAI;

function getOpenAI() {
  if (!openai) {
    openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }
  return openai;
}

export interface GenerationResult {
  buffer: Buffer;
  costUsd: number;
  providerId: string;
  width: number;
  height: number;
}

export async function generateWithOpenAI(spec: ImageSpec): Promise<GenerationResult> {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY environment variable is required");
  }

  // Parse size
  const [widthStr, heightStr] = spec.size.split("x");
  const width = parseInt(widthStr);
  const height = parseInt(heightStr);

  // Validate size for DALL-E
  const validSizes = ["256x256", "512x512", "1024x1024"];
  const dalleSize = validSizes.includes(spec.size) ? spec.size : "1024x1024";

  try {
    // Build the prompt with style and negative prompts
    let enhancedPrompt = spec.prompt;
    
    // Add style guidance
    if (spec.style && spec.style !== "realistic") {
      const styleGuides = {
        pixel: "in pixel art style, 8-bit retro game art",
        sprite: "as a game sprite, clean pixel art with transparent background",
        flat: "in flat design style, minimalist vector art",
        artistic: "as artistic digital art, creative and expressive"
      };
      enhancedPrompt += `, ${styleGuides[spec.style]}`;
    }

    // Add negative prompts if specified
    if (spec.negatives) {
      enhancedPrompt += `. Avoid: ${spec.negatives}`;
    }

    // Use the new responses.create API with image generation tools
    const response = await (getOpenAI() as any).responses.create({
      model: "gpt-4o",
      input: enhancedPrompt,
      tools: [{ type: "image_generation" }],
    });

    // Extract image data from the response
    let imageBase64: string | undefined;
    
    // Look for image generation outputs
    const imageData = response.output?.filter((output: any) => 
      output.type === "image_generation_call"
    );
    
    if (imageData && imageData.length > 0) {
      imageBase64 = imageData[0].result;
    }

    // Fallback to traditional DALL-E API if responses.create doesn't work as expected
    if (!imageBase64) {
      console.log("Falling back to traditional DALL-E API");
      const fallbackResponse = await getOpenAI().images.generate({
        model: "dall-e-3",
        prompt: enhancedPrompt,
        size: dalleSize as "256x256" | "512x512" | "1024x1024",
        quality: spec.quality === "hd" ? "hd" : "standard",
        n: 1,
        response_format: "b64_json",
      });

      imageBase64 = fallbackResponse.data?.[0]?.b64_json;
    }

    if (!imageBase64) {
      throw new Error("No image data returned from OpenAI");
    }

    // Convert base64 to buffer
    const buffer = Buffer.from(imageBase64, 'base64');

    // Estimate cost (DALL-E 3 pricing as of 2024)
    const costUsd = spec.quality === "hd" ? 0.08 : 0.04; // HD: $0.080, Standard: $0.040

    return {
      buffer,
      costUsd,
      providerId: "openai:gpt-4o-image-gen",
      width: parseInt(dalleSize.split("x")[0]),
      height: parseInt(dalleSize.split("x")[1]),
    };
  } catch (error) {
    throw new Error(`OpenAI generation failed: ${error}`);
  }
}