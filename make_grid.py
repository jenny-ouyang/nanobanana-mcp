#!/usr/bin/env python3
"""
make_grid.py — Pixel-perfect image grid from NB2 outputs.
Usage: python3 make_grid.py image1.png image2.png ... --output grid.png --cols 3
"""
import sys
from pathlib import Path
from PIL import Image

def make_grid(image_paths, output_path, cols=3, gap=16, bg_color=(255, 255, 255)):
    images = [Image.open(p) for p in image_paths]

    # Scale all images to the same height (tallest image wins)
    target_height = max(img.height for img in images)
    resized = []
    for img in images:
        ratio = target_height / img.height
        new_w = int(img.width * ratio)
        resized.append(img.resize((new_w, target_height), Image.LANCZOS))

    # Build rows
    rows = [resized[i:i+cols] for i in range(0, len(resized), cols)]

    # Canvas dimensions
    row_widths = [sum(img.width for img in row) + gap * (len(row) - 1) for row in rows]
    canvas_w = max(row_widths)
    canvas_h = len(rows) * target_height + gap * (len(rows) - 1)

    canvas = Image.new("RGB", (canvas_w, canvas_h), bg_color)

    y = 0
    for row in rows:
        # Center the row if it has fewer images than cols
        row_w = sum(img.width for img in row) + gap * (len(row) - 1)
        x = (canvas_w - row_w) // 2
        for img in row:
            canvas.paste(img, (x, y))
            x += img.width + gap
        y += target_height + gap

    canvas.save(output_path)
    print(f"Saved: {output_path}")

if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument("images", nargs="+")
    parser.add_argument("--output", default="grid.png")
    parser.add_argument("--cols", type=int, default=3)
    parser.add_argument("--gap", type=int, default=16)
    args = parser.parse_args()
    make_grid(args.images, args.output, cols=args.cols, gap=args.gap)
