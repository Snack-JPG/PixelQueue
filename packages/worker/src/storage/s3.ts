import AWS from "aws-sdk";
import crypto from "crypto";

// Configure S3
const s3 = new AWS.S3({
  accessKeyId: process.env.S3_ACCESS_KEY,
  secretAccessKey: process.env.S3_SECRET_KEY,
  endpoint: process.env.S3_ENDPOINT,
  s3ForcePathStyle: true,
  signatureVersion: "v4",
});

const BUCKET = process.env.S3_BUCKET || "pixelqueue-assets";

export async function putObject(
  key: string,
  buffer: Buffer,
  contentType: string
): Promise<string> {
  // Check if S3 is configured, fallback to local storage if not
  if (!process.env.S3_ACCESS_KEY || !process.env.S3_SECRET_KEY) {
    console.log("S3 not configured, using local storage");
    return saveLocalFile(key, buffer);
  }

  try {
    const params = {
      Bucket: BUCKET,
      Key: key,
      Body: buffer,
      ContentType: contentType,
      ACL: "public-read",
    };

    const result = await s3.upload(params).promise();
    return result.Location;
  } catch (error) {
    console.warn(`S3 upload failed, falling back to local storage: ${error}`);
    return saveLocalFile(key, buffer);
  }
}

async function saveLocalFile(key: string, buffer: Buffer): Promise<string> {
  const fs = await import("fs/promises");
  const path = await import("path");
  
  const dir = "assets";
  const filePath = path.join(dir, key);
  
  // Ensure directory exists
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  
  // Write file
  await fs.writeFile(filePath, buffer);
  
  // Return HTTP URL if asset server is configured, otherwise file URL
  const assetServerPort = process.env.ASSET_SERVER_PORT || "3001";
  const baseUrl = process.env.ASSET_SERVER_URL || `http://localhost:${assetServerPort}`;
  
  return `${baseUrl}/assets/${key}`;
}

export function generateAssetKey(buffer: Buffer, extension: string): string {
  const hash = crypto.createHash("sha256").update(buffer).digest("hex");
  return `${hash.substring(0, 16)}.${extension}`;
}