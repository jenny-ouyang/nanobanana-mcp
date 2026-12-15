import { GoogleGenAI } from "@google/genai";
import fs from "fs";
import path from "path";

// Nano Banana 2 stable id. The "-preview" id was shut down on 2026-06-25.
// Set NANOBANANA_MODEL to use another image model (for example gemini-3-pro-image).
const MODEL = process.env.NANOBANANA_MODEL || "gemini-3.1-flash-image";

function getClient(): GoogleGenAI {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY environment variable is required");
  return new GoogleGenAI({ apiKey: key });
}

export async function generateImage(
  prompt: string,
  aspectRatio: string
): Promise<{ data: string; mimeType: string }> {
  const genai = getClient();
  const response = await genai.models.generateContent({
    model: MODEL,
    contents: [{ parts: [{ text: prompt }] }],
    config: {
      responseModalities: ["TEXT", "IMAGE"],
    },
  });

  const parts = response.candidates?.[0]?.content?.parts ?? [];
  for (const part of parts) {
    if (part.inlineData?.data) {
      return {
        data: part.inlineData.data,
        mimeType: part.inlineData.mimeType ?? "image/jpeg",
      };
    }
  }
  throw new Error("No image returned from Gemini API");
}

export async function editImage(
  imagePath: string,
  prompt: string
): Promise<{ data: string; mimeType: string }> {
  const genai = getClient();
  const resolvedPath = imagePath.replace(/^~/, process.env.HOME ?? "");
  const imageBytes = fs.readFileSync(resolvedPath);
  const base64Image = imageBytes.toString("base64");
  const ext = path.extname(resolvedPath).toLowerCase();
  const mimeType = ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";

  const response = await genai.models.generateContent({
    model: MODEL,
    contents: [
      {
        parts: [
          { text: prompt },
          { inlineData: { mimeType, data: base64Image } },
        ],
      },
    ],
    config: {
      responseModalities: ["TEXT", "IMAGE"],
    },
  });

  const parts = response.candidates?.[0]?.content?.parts ?? [];
  for (const part of parts) {
    if (part.inlineData?.data) {
      return {
        data: part.inlineData.data,
        mimeType: part.inlineData.mimeType ?? "image/jpeg",
      };
    }
  }
  throw new Error("No image returned from Gemini API");
}

function readImageAsBase64(imagePath: string): { data: string; mimeType: string } {
  const resolvedPath = imagePath.replace(/^~/, process.env.HOME ?? "");
  const imageBytes = fs.readFileSync(resolvedPath);
  const ext = path.extname(resolvedPath).toLowerCase();
  const mimeType = ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";
  return { data: imageBytes.toString("base64"), mimeType };
}

export async function composeImages(
  imagePaths: string[],
  prompt: string
): Promise<{ data: string; mimeType: string }> {
  const genai = getClient();

  const imageParts = imagePaths.map((p) => {
    const { data, mimeType } = readImageAsBase64(p);
    return { inlineData: { mimeType, data } };
  });

  const response = await genai.models.generateContent({
    model: MODEL,
    contents: [
      {
        parts: [
          { text: prompt },
          ...imageParts,
        ],
      },
    ],
    config: {
      responseModalities: ["TEXT", "IMAGE"],
    },
  });

  const parts = response.candidates?.[0]?.content?.parts ?? [];
  for (const part of parts) {
    if (part.inlineData?.data) {
      return {
        data: part.inlineData.data,
        mimeType: part.inlineData.mimeType ?? "image/jpeg",
      };
    }
  }
  throw new Error("No image returned from Gemini API");
}
