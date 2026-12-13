export interface LogoProcessOptions {
  removeBg: boolean;
  tolerance?: number;
}

function stripBackgroundOnCanvas(
  canvas: HTMLCanvasElement,
  tolerance: number
): string {
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas.toDataURL('image/png');

  const { width, height } = canvas;
  if (width === 0 || height === 0) return canvas.toDataURL('image/png');

  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  // Sample border & corner pixels to find the dominant background color
  const samples: Array<[number, number, number]> = [];
  const samplePoint = (x: number, y: number) => {
    const idx = (y * width + x) * 4;
    if (data[idx + 3] > 20) {
      samples.push([data[idx], data[idx + 1], data[idx + 2]]);
    }
  };

  for (let x = 0; x < width; x += Math.max(1, Math.floor(width / 16))) {
    samplePoint(x, 0);
    samplePoint(x, height - 1);
  }
  for (let y = 0; y < height; y += Math.max(1, Math.floor(height / 16))) {
    samplePoint(0, y);
    samplePoint(width - 1, y);
  }

  // If image already predominantly transparent on border, keep existing transparency
  if (samples.length === 0) {
    return canvas.toDataURL('image/png');
  }

  // Compute median-like representative color using corner cluster
  const cornerIdx = [
    0,
    (width - 1) * 4,
    (height - 1) * width * 4,
    ((height - 1) * width + (width - 1)) * 4,
  ];
  let refR = 255;
  let refG = 255;
  let refB = 255;
  const opaqueCorners = cornerIdx.filter((i) => data[i + 3] > 20);
  if (opaqueCorners.length > 0) {
    let sumR = 0;
    let sumG = 0;
    let sumB = 0;
    opaqueCorners.forEach((i) => {
      sumR += data[i];
      sumG += data[i + 1];
      sumB += data[i + 2];
    });
    refR = Math.round(sumR / opaqueCorners.length);
    refG = Math.round(sumG / opaqueCorners.length);
    refB = Math.round(sumB / opaqueCorners.length);
  } else {
    refR = samples[0][0];
    refG = samples[0][1];
    refB = samples[0][2];
  }

  const maxDist = Math.max(10, tolerance);
  const featherEnd = maxDist + 20;

  const totalPixels = width * height;
  const visited = new Uint8Array(totalPixels);
  const queue = new Int32Array(totalPixels);
  let head = 0;
  let tail = 0;

  const colorDist = (pixelIndex: number) => {
    const i = pixelIndex * 4;
    if (data[i + 3] < 20) return 0;
    const dr = data[i] - refR;
    const dg = data[i + 1] - refG;
    const db = data[i + 2] - refB;
    return Math.sqrt(dr * dr + dg * dg + db * db);
  };

  const trySeed = (x: number, y: number) => {
    const pIdx = y * width + x;
    if (visited[pIdx]) return;
    if (colorDist(pIdx) <= featherEnd) {
      visited[pIdx] = 1;
      queue[tail++] = pIdx;
    }
  };

  for (let x = 0; x < width; x++) {
    trySeed(x, 0);
    trySeed(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    trySeed(0, y);
    trySeed(width - 1, y);
  }

  while (head < tail) {
    const pIdx = queue[head++];
    const dist = colorDist(pIdx);
    const i = pIdx * 4;

    if (dist <= maxDist) {
      data[i + 3] = 0;
    } else if (dist <= featherEnd) {
      const ratio = (dist - maxDist) / (featherEnd - maxDist);
      data[i + 3] = Math.round(data[i + 3] * ratio);
    }

    // Continue flood-fill only through strong background matches
    if (dist <= maxDist + 8) {
      const x = pIdx % width;
      const y = (pIdx - x) / width;

      if (x > 0) trySeed(x - 1, y);
      if (x < width - 1) trySeed(x + 1, y);
      if (y > 0) trySeed(x, y - 1);
      if (y < height - 1) trySeed(x, y + 1);
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas.toDataURL('image/png');
}

function renderSourceToCanvas(src: string, maxSide = 512): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context tidak tersedia.'));
        return;
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas);
    };
    img.onerror = () => reject(new Error('Gagal memuat gambar logo.'));
    img.src = src;
  });
}

export function processLogoUpload(
  file: File,
  options: LogoProcessOptions = { removeBg: true, tolerance: 38 }
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = async () => {
      const rawDataUrl = reader.result as string;
      try {
        const canvas = await renderSourceToCanvas(rawDataUrl, 512);
        if (options.removeBg) {
          resolve(stripBackgroundOnCanvas(canvas, options.tolerance ?? 38));
        } else {
          const mime =
            file.type === 'image/png' || file.type === 'image/webp'
              ? 'image/png'
              : 'image/jpeg';
          resolve(canvas.toDataURL(mime, 0.96));
        }
      } catch {
        resolve(rawDataUrl);
      }
    };
    reader.readAsDataURL(file);
  });
}

export async function removeBgFromDataUrl(
  dataUrl: string,
  tolerance = 38
): Promise<string> {
  try {
    const canvas = await renderSourceToCanvas(dataUrl, 512);
    return stripBackgroundOnCanvas(canvas, tolerance);
  } catch {
    return dataUrl;
  }
}
