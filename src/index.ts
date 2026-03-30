#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { generateImage, editImage, composeImages } from "./gemini.js";
import { saveImage, resolveOutputPath } from "./utils.js";

const server = new McpServer({
  name: "nanobanana-mcp",
  version: "1.0.0",
});

server.tool(
  "generate_image",
  "Generate an image from a text prompt using Nano Banana 2 (Gemini). Returns the saved file path.",
  {
    prompt: z.string().describe("The image generation prompt"),
    aspect_ratio: z
      .enum(["1:1", "16:9", "9:16", "4:3", "3:4", "4:5", "5:4", "3:2", "2:3", "21:9"])
      .optional()
      .default("16:9")
      .describe("Aspect ratio of the output image"),
    output_path: z
      .string()
      .optional()
      .describe("Where to save the image. Accepts full paths or ~/... paths. Defaults to ~/Downloads/nanobanana-images/"),
  },
  async ({ prompt, aspect_ratio, output_path }) => {
    const imageData = await generateImage(prompt, aspect_ratio ?? "16:9");
    const savePath = resolveOutputPath(output_path);
    const savedPath = await saveImage(imageData.data, imageData.mimeType, savePath);
    return {
      content: [{ type: "text", text: `Image saved to: ${savedPath}` }],
    };
  }
);

server.tool(
  "edit_image",
  "Edit an existing image using a text prompt. Pass the path to the image file and describe the changes. Returns the saved file path.",
  {
    image_path: z.string().describe("Path to the existing image file to edit"),
    prompt: z.string().describe("Description of the edits to make"),
    output_path: z
      .string()
      .optional()
      .describe("Where to save the edited image. Accepts full paths or ~/... paths. Defaults to ~/Downloads/nanobanana-images/"),
  },
  async ({ image_path, prompt, output_path }) => {
    const imageData = await editImage(image_path, prompt);
    const savePath = resolveOutputPath(output_path);
    const savedPath = await saveImage(imageData.data, imageData.mimeType, savePath);
    return {
      content: [{ type: "text", text: `Edited image saved to: ${savedPath}` }],
    };
  }
);

server.tool(
  "compose_images",
  "Combine multiple existing images into one using a text prompt. Use for side-by-side comparisons, before/after panels, style grids, or any layout combining 2+ images. Returns the saved file path.",
  {
    image_paths: z
      .array(z.string())
      .min(2)
      .describe("Array of paths to the images to combine (2 or more)"),
    prompt: z
      .string()
      .describe(
        "How to compose the images. Examples: 'place these 3 images side by side', 'create a before/after comparison with the first image on the left and second on the right', 'arrange these into a 2x2 grid'"
      ),
    output_path: z
      .string()
      .optional()
      .describe("Where to save the composed image. Accepts full paths or ~/... paths. Defaults to ~/Downloads/nanobanana-images/"),
  },
  async ({ image_paths, prompt, output_path }) => {
    const imageData = await composeImages(image_paths, prompt);
    const savePath = resolveOutputPath(output_path);
    const savedPath = await saveImage(imageData.data, imageData.mimeType, savePath);
    return {
      content: [{ type: "text", text: `Composed image saved to: ${savedPath}` }],
    };
  }
);

const transport = new StdioServerTransport();
await server.connect(transport);
