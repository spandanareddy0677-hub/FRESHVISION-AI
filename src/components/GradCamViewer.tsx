import { useEffect, useRef, useState } from 'react';
import { Download, Eye, EyeOff } from 'lucide-react';
import type { AttentionRegion, FreshnessStatus } from '../types';
import {
  generateComparisonDataUrl,
  getColormapGradientCss,
  loadHtmlImage,
  renderGradCamCanvas,
  type GradCamColormap,
} from '../utils/gradcam';

interface GradCamViewerProps {
  imageDataUrl: string;
  produceName: string;
  freshnessStatus: FreshnessStatus;
  confidence: number;
  regions: AttentionRegion[];
}

export function GradCamViewer({
  imageDataUrl,
  produceName,
  freshnessStatus,
  confidence,
  regions,
}: GradCamViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [colormap, setColormap] = useState<GradCamColormap>('jet');
  const [opacity, setOpacity] = useState<number>(0.58);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [exporting, setExporting] = useState<boolean>(false);

  useEffect(() => {
    let cancelled = false;
    async function paint() {
      const canvas = canvasRef.current;
      if (!canvas || !imageDataUrl) return;
      try {
        const img = await loadHtmlImage(imageDataUrl);
        if (cancelled) return;
        renderGradCamCanvas({
          canvas,
          image: img,
          regions,
          status: freshnessStatus,
          opacity,
          colormap,
          showLabels,
        });
      } catch {
        // Ignore transient decode failure during swap
      }
    }
    void paint();
    return () => {
      cancelled = true;
    };
  }, [imageDataUrl, regions, freshnessStatus, opacity, colormap, showLabels]);

  const handleDownloadComparison = async () => {
    setExporting(true);
    try {
      const url = await generateComparisonDataUrl(
        imageDataUrl,
        regions,
        freshnessStatus,
        produceName,
        confidence,
        colormap,
        opacity
      );
      const a = document.createElement('a');
      a.href = url;
      const slug = produceName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      a.download = `freshvision-gradcam-${slug}.png`;
      a.click();
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Control row */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4EBE6] pb-3">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-1 rounded-lg bg-[#EFF4F0] p-1">
            {(['jet', 'turbo', 'viridis'] as GradCamColormap[]).map((map) => (
              <button
                key={map}
                type="button"
                onClick={() => setColormap(map)}
                className={`rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 ${
                  colormap === map
                    ? 'bg-white text-[#111C15] shadow-sm'
                    : 'text-[#4F6357] hover:text-[#111C15]'
                }`}
              >
                {map}
              </button>
            ))}
          </div>

          <label className="flex items-center gap-2 text-xs text-[#4F6357]">
            <span>Opacity</span>
            <input
              type="range"
              min={0.15}
              max={0.9}
              step={0.05}
              value={opacity}
              onChange={(e) => setOpacity(Number(e.target.value))}
              className="w-24 accent-[#166534]"
            />
            <span className="font-mono tabular-nums text-[#111C15] w-8">
              {Math.round(opacity * 100)}%
            </span>
          </label>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowLabels((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DFD7] bg-white px-3 py-1.5 text-xs font-medium text-[#213328] transition-colors hover:bg-[#F3F7F4] whitespace-nowrap shrink-0"
          >
            {showLabels ? (
              <EyeOff className="h-3.5 w-3.5" />
            ) : (
              <Eye className="h-3.5 w-3.5" />
            )}
            {showLabels ? 'Hide Markers' : 'Show Markers'}
          </button>
          <button
            type="button"
            onClick={() => void handleDownloadComparison()}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DFD7] bg-white px-3 py-1.5 text-xs font-medium text-[#213328] transition-colors hover:bg-[#F3F7F4] disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            {exporting ? 'Exporting…' : 'Save PNG'}
          </button>
        </div>
      </div>

      {/* Side-by-side image comparison */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 items-stretch">
        <figure className="flex flex-col gap-2">
          <div className="overflow-hidden rounded-lg border border-[#DCE4DE] bg-[#F3F7F4] aspect-[4/3]">
            <img
              src={imageDataUrl}
              alt={`Original image of ${produceName}`}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
          <figcaption className="flex items-center justify-between text-xs text-[#52635A]">
            <span className="font-medium text-[#111C15]">Original Image</span>
            <span>Input frame</span>
          </figcaption>
        </figure>

        <figure className="flex flex-col gap-2">
          <div className="overflow-hidden rounded-lg border border-[#DCE4DE] bg-[#F3F7F4] aspect-[4/3]">
            <canvas
              ref={canvasRef}
              aria-label={`Grad-CAM heatmap overlay for ${produceName}`}
              className="h-full w-full object-cover"
            />
          </div>
          <figcaption className="flex items-center justify-between text-xs text-[#52635A]">
            <span className="font-medium text-[#111C15]">
              Grad-CAM Explanation
            </span>
            <div className="flex items-center gap-2">
              <span>Low</span>
              <span
                className="inline-block h-2 w-16 rounded-sm"
                style={{ background: getColormapGradientCss(colormap) }}
                aria-hidden="true"
              />
              <span>High</span>
            </div>
          </figcaption>
        </figure>
      </div>

      {/* Numbered attention region legend */}
      {regions.length > 0 && (
        <div className="grid grid-cols-1 gap-x-6 gap-y-2 pt-2 sm:grid-cols-2">
          {regions.map((reg, i) => (
            <div
              key={`${reg.label}-${i}`}
              className="flex items-baseline gap-2.5 text-xs text-[#3C4F43]"
            >
              <span
                className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold text-white ${
                  reg.kind === 'defect_signal' ? 'bg-[#B91C1C]' : 'bg-[#15803D]'
                }`}
              >
                {i + 1}
              </span>
              <span className="font-medium text-[#111C15]">{reg.label}</span>
              <span aria-hidden="true" className="text-[#94A59B]">
                ·
              </span>
              <span className="font-mono tabular-nums text-[#52635A]">
                {Math.round(reg.weight * 100)}%
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
