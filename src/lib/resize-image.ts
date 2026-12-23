/** Runs in the browser. */
export interface ResizedImage {
  blob: Blob;
  width: number;
  height: number;
}

async function decode(
  file: Blob,
): Promise<{ source: CanvasImageSource; width: number; height: number; release: () => void }> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    return { source: bitmap, width: bitmap.width, height: bitmap.height, release: () => bitmap.close() };
  } catch {
    // Some browsers can show a format they cannot turn into a bitmap directly.
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.src = url;
    await image.decode();
    return {
      source: image,
      width: image.naturalWidth,
      height: image.naturalHeight,
      release: () => URL.revokeObjectURL(url),
    };
  }
}

/**
 * Makes a photo small enough to upload quickly. Drawing it again also removes everything
 * hidden inside the file, such as the place where it was taken.
 */
export async function resizeImage(file: Blob, longestSide: number, square = false): Promise<ResizedImage> {
  const { source, width, height, release } = await decode(file);
  try {
    const side = Math.min(width, height);
    const crop = square
      ? { x: (width - side) / 2, y: (height - side) / 2, width: side, height: side }
      : { x: 0, y: 0, width, height };
    const scale = Math.min(1, longestSide / Math.max(crop.width, crop.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(crop.width * scale));
    canvas.height = Math.max(1, Math.round(crop.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("No canvas");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(source, crop.x, crop.y, crop.width, crop.height, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.86));
    if (!blob) throw new Error("No image");
    return { blob, width: canvas.width, height: canvas.height };
  } finally {
    release();
  }
}
