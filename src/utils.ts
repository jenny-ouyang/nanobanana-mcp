import fs from "fs";
import path from "path";
import os from "os";

const DEFAULT_OUTPUT_DIR = path.join(os.homedir(), "Downloads", "nanobanana-images");

export function resolveOutputPath(outputPath?: string): string {
  if (!outputPath) return DEFAULT_OUTPUT_DIR;
  return outputPath.replace(/^~/, os.homedir());
}

export async function saveImage(
  base64Data: string,
  mimeType: string,
  outputPath: string
): Promise<string> {
  const ext = mimeType.includes("png") ? "png" : mimeType.includes("webp") ? "webp" : "jpg";

  // If outputPath looks like a directory (no extension), treat it as a dir and auto-name the file
  const isDir = !path.extname(outputPath);
  let filePath: string;

  if (isDir) {
    fs.mkdirSync(outputPath, { recursive: true });
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
    filePath = path.join(outputPath, `image-${timestamp}.${ext}`);
  } else {
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    filePath = outputPath;
  }

  const buffer = Buffer.from(base64Data, "base64");
  fs.writeFileSync(filePath, buffer);
  return filePath;
}
