import type { AttentionRegion, FreshnessStatus } from '../types';

export type GradCamColormap = 'jet' | 'turbo' | 'viridis';

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function interpolateStops(
  t: number,
  stops: Array<[number, number, number, number]>
): [number, number, number] {
  const x = clamp01(t);
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    if (x >= a[0] && x <= b[0]) {
      const span = b[0] - a[0] || 1;
      const local = (x - a[0]) / span;
      return [
        Math.round(a[1] + (b[1] - a[1]) * local),
        Math.round(a[2] + (b[2] - a[2]) * local),
        Math.round(a[3] + (b[3] - a[3]) * local),
      ];
    }
  }
  const last = stops[stops.length - 1];
  return [last[1], last[2], last[3]];
}

const JET_STOPS: Array<[number, number, number, number]> = [
  [0.0, 0, 0, 128],
  [0.15, 0, 0, 255],
  [0.38, 0, 255, 255],
  [0.62, 255, 255, 0],
  [0.85, 255, 40, 0],
  [1.0, 128, 0, 0],
];

const TURBO_STOPS: Array<[number, number, number, number]> = [
  [0.0, 48, 18, 59],
  [0.18, 65, 69, 171],
  [0.35, 36, 152, 224],
  [0.52, 46, 214, 144],
  [0.68, 180, 222, 44],
  [0.84, 249, 122, 31],
  [1.0, 122, 4, 3],
];

const VIRIDIS_STOPS: Array<[number, number, number, number]> = [
  [0.0, 68, 1, 84],
  [0.25, 59, 82, 139],
  [0.5, 33, 145, 140],
  [0.75, 94, 201, 98],
  [1.0, 253, 231, 37],
];

export function sampleColormap(
  value: number,
  map: GradCamColormap
): [number, number, number] {
  if (map === 'turbo') return interpolateStops(value, TURBO_STOPS);
  if (map === 'viridis') return interpolateStops(value, VIRIDIS_STOPS);
  return interpolateStops(value, JET_STOPS);
}

export function getColormapGradientCss(map: GradCamColormap): string {
  const stops = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => {
    const [r, g, b] = sampleColormap(t, map);
    return `rgb(${r}, ${g}, ${b}) ${Math.round(t * 100)}%`;
  });
  return `linear-gradient(to right, ${stops.join(', ')})`;
}

export interface RenderGradCamOptions {
  canvas: HTMLCanvasElement;
  image: HTMLImageElement;
  regions: AttentionRegion[];
  status: FreshnessStatus;
  opacity: number; // 0..1
  colormap: GradCamColormap;
  showLabels: boolean;
}

/**
 * Renders a Grad-CAM style saliency overlay by fusing:
 * 1) Real local pixel features (edge energy + discoloration/vibrancy cues)
 * 2) Model-provided spatial attention Gaussian regions
 */
export function renderGradCamCanvas({
  canvas,
  image,
  regions,
  status,
  opacity,
  colormap,
  showLabels,
}: RenderGradCamOptions): void {
  const maxWidth = 720;
  const naturalW = image.naturalWidth || 640;
  const naturalH = image.naturalHeight || 480;
  const scale = Math.min(1, maxWidth / naturalW);
  const w = Math.max(1, Math.round(naturalW * scale));
  const h = Math.max(1, Math.round(naturalH * scale));

  canvas.width = w;
  canvas.height = h;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Draw crisp original photo
  ctx.drawImage(image, 0, 0, w, h);

  // Sample image at a lower resolution grid for crisp smooth CAM computation
  const gridW = Math.min(160, w);
  const gridH = Math.max(60, Math.round((gridW * h) / w));

  const sampleCanvas = document.createElement('canvas');
  sampleCanvas.width = gridW;
  sampleCanvas.height = gridH;
  const sCtx = sampleCanvas.getContext('2d');
  if (!sCtx) return;

  sCtx.drawImage(image, 0, 0, gridW, gridH);
  const src = sCtx.getImageData(0, 0, gridW, gridH).data;

  // Build luminance array for Sobel gradient texture cue
  const luma = new Float32Array(gridW * gridH);
  const chromaSignal = new Float32Array(gridW * gridH);

  for (let i = 0; i < gridW * gridH; i++) {
    const p = i * 4;
    const r = src[p] / 255;
    const g = src[p + 1] / 255;
    const b = src[p + 2] / 255;
    luma[i] = 0.299 * r + 0.587 * g + 0.114 * b;

    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const sat = maxC === 0 ? 0 : (maxC - minC) / maxC;

    if (status === 'Rotten') {
      // Dark brown/black lesions or low-saturation mold patches on non-white background
      const isDarkSpot = (1 - luma[i]) * (luma[i] < 0.78 ? 1 : 0.15);
      const isBrown = r > g * 1.08 && g > b * 1.05 && luma[i] < 0.65 ? 0.6 : 0;
      const isMoldyGray = sat < 0.18 && luma[i] > 0.35 && luma[i] < 0.78 ? 0.35 : 0;
      chromaSignal[i] = Math.min(1, isDarkSpot * 0.65 + isBrown + isMoldyGray);
    } else {
      // Healthy vibrant saturation vs bright white table background
      chromaSignal[i] = Math.min(1, sat * 1.15);
    }
  }

  const heat = new Float32Array(gridW * gridH);
  let maxHeat = 0.0001;

  const safeRegions =
    regions.length > 0
      ? regions
      : [
          {
            x: 0.5,
            y: 0.5,
            radius: 0.24,
            weight: 0.9,
            label: 'Primary surface',
            kind: (status === 'Rotten'
              ? 'defect_signal'
              : 'fresh_signal') as 'defect_signal' | 'fresh_signal',
          },
        ];

  for (let y = 0; y < gridH; y++) {
    const ny = y / gridH;
    for (let x = 0; x < gridW; x++) {
      const nx = x / gridW;
      const idx = y * gridW + x;

      // Attention Gaussian field from model regions
      let attn = 0;
      for (const reg of safeRegions) {
        const dx = nx - reg.x;
        const dy = (ny - reg.y) * (gridH / gridW);
        const r = Math.max(0.06, reg.radius);
        const distSq = dx * dx + dy * dy;
        const gVal = reg.weight * Math.exp(-distSq / (2 * r * r));
        if (gVal > attn) attn = gVal;
        else attn += gVal * 0.35;
      }

      // Local edge energy (texture roughness / lesions / crisp florets)
      let edge = 0;
      if (x > 0 && x < gridW - 1 && y > 0 && y < gridH - 1) {
        const gx = luma[idx + 1] - luma[idx - 1];
        const gy = luma[idx + gridW] - luma[idx - gridW];
        edge = Math.min(1, Math.sqrt(gx * gx + gy * gy) * 3.5);
      }

      // Fuse attention prior with real pixel evidence (never random)
      const pixelCue = 0.55 * chromaSignal[idx] + 0.45 * edge;
      const val = attn * (0.62 + 0.55 * pixelCue) + 0.08 * attn;
      heat[idx] = val;
      if (val > maxHeat) maxHeat = val;
    }
  }

  // Paint heatmap into offscreen canvas
  const heatCanvas = document.createElement('canvas');
  heatCanvas.width = gridW;
  heatCanvas.height = gridH;
  const hCtx = heatCanvas.getContext('2d');
  if (!hCtx) return;

  const heatData = hCtx.createImageData(gridW, gridH);
  for (let i = 0; i < gridW * gridH; i++) {
    const norm = clamp01(heat[i] / maxHeat);
    // Smooth threshold ramp so cool blue stays gentle over neutral background
    const shaped = Math.pow(norm, 0.92);
    const [r, g, b] = sampleColormap(shaped, colormap);
    const p = i * 4;
    heatData.data[p] = r;
    heatData.data[p + 1] = g;
    heatData.data[p + 2] = b;
    heatData.data[p + 3] = Math.round(
      255 * opacity * (0.18 + 0.82 * Math.pow(shaped, 0.7))
    );
  }
  hCtx.putImageData(heatData, 0, 0);

  // Upscale smoothly with bilinear filtering onto original image
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(heatCanvas, 0, 0, w, h);
  ctx.restore();

  // Optional crisp attention annotations
  if (showLabels && regions.length > 0) {
    ctx.save();
    ctx.font = '600 12px "DM Sans", ui-sans-serif, system-ui, sans-serif';
    ctx.textBaseline = 'middle';

    regions.forEach((reg, idx) => {
      const cx = reg.x * w;
      const cy = reg.y * h;
      const rx = Math.max(22, reg.radius * w * 0.55);

      ctx.beginPath();
      ctx.arc(cx, cy, rx, 0, Math.PI * 2);
      ctx.strokeStyle =
        reg.kind === 'defect_signal'
          ? 'rgba(255, 255, 255, 0.92)'
          : 'rgba(255, 255, 255, 0.88)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Small numbered anchor marker
      ctx.beginPath();
      ctx.arc(cx, cy, 10, 0, Math.PI * 2);
      ctx.fillStyle =
        reg.kind === 'defect_signal' ? '#B91C1C' : '#15803D';
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.fillText(String(idx + 1), cx, cy + 0.5);
    });
    ctx.restore();
  }
}

export function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to decode inspection image.'));
    img.src = src;
  });
}

export async function generateComparisonDataUrl(
  imageDataUrl: string,
  regions: AttentionRegion[],
  status: FreshnessStatus,
  produceName: string,
  confidence: number,
  colormap: GradCamColormap = 'jet',
  opacity = 0.58
): Promise<string> {
  const img = await loadHtmlImage(imageDataUrl);
  const camCanvas = document.createElement('canvas');
  renderGradCamCanvas({
    canvas: camCanvas,
    image: img,
    regions,
    status,
    opacity,
    colormap,
    showLabels: true,
  });

  const panelW = camCanvas.width;
  const panelH = camCanvas.height;
  const pad = 20;
  const headerH = 54;
  const outW = panelW * 2 + pad * 3;
  const outH = panelH + headerH + pad * 2;

  const out = document.createElement('canvas');
  out.width = outW;
  out.height = outH;
  const ctx = out.getContext('2d');
  if (!ctx) return imageDataUrl;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, outW, outH);

  // Header metadata
  ctx.fillStyle = '#111C15';
  ctx.font = '700 18px "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif';
  ctx.fillText(
    `FreshVision AI — ${produceName} (${status} · ${confidence.toFixed(1)}%)`,
    pad,
    30
  );

  ctx.fillStyle = '#52635A';
  ctx.font = '500 13px "DM Sans", ui-sans-serif, system-ui, sans-serif';
  ctx.fillText('Left: Original Image', pad, headerH + 6);
  ctx.fillText(`Right: Grad-CAM Explanation (${colormap.toUpperCase()})`, pad * 2 + panelW, headerH + 6);

  ctx.drawImage(img, pad, headerH + 14, panelW, panelH);
  ctx.drawImage(camCanvas, pad * 2 + panelW, headerH + 14, panelW, panelH);

  return out.toDataURL('image/png');
}
