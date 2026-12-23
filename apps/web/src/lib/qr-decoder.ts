import jsQR from 'jsqr';

function loadImageFromFile(file: File): Promise<{ img: HTMLImageElement; cleanup: () => void }> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, cleanup: () => URL.revokeObjectURL(objectUrl) });
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to load image file'));
    };
    img.src = objectUrl;
  });
}

function decodeImageViaCanvas(
  img: HTMLImageElement,
  width: number,
  height: number,
  padding = 24,
): string | null {
  const canvas = document.createElement('canvas');
  canvas.width = width + padding * 2;
  canvas.height = height + padding * 2;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  // Solid white quiet-zone guarantees clean contrast for transparent/dark QR PNGs
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, padding, padding, width, height);

  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const result = jsQR(imageData.data, imageData.width, imageData.height, {
    inversionAttempts: 'attemptBoth',
  });
  return result?.data?.trim() || null;
}

/**
 * Decodes a QR code from any uploaded image file across all browsers.
 * Uses native BarcodeDetector when available and falls back seamlessly to jsQR canvas decoding.
 */
export async function decodeQrCodeFromFile(file: File): Promise<string | null> {
  const Detector = (window as any).BarcodeDetector;
  if (Detector && typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      const detector = new Detector({ formats: ['qr_code'] });
      const barcodes = await detector.detect(bitmap);
      if (barcodes?.[0]?.rawValue) {
        return String(barcodes[0].rawValue).trim();
      }
    } catch {
      // Fall through cleanly to jsQR canvas decoder
    }
  }

  const { img, cleanup } = await loadImageFromFile(file);
  try {
    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;
    if (!natW || !natH) return null;

    // 1. Try native dimensions first
    const directMatch = decodeImageViaCanvas(img, natW, natH);
    if (directMatch) return directMatch;

    // 2. Retry downscaled for high-resolution phone screenshots
    const maxDim = Math.max(natW, natH);
    if (maxDim > 800) {
      const scale = 800 / maxDim;
      return decodeImageViaCanvas(
        img,
        Math.round(natW * scale),
        Math.round(natH * scale),
      );
    }

    return null;
  } finally {
    cleanup();
  }
}
