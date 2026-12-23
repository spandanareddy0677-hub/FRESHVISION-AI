import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Upload,
  Camera,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Loader2,
  Download,
  RotateCcw,
  ScanSearch,
} from 'lucide-react';
import type {
  AnalysisResponse,
  CaptureSource,
  InspectionRecord,
  SampleImageItem,
} from '../types';
import { CameraCapture } from './CameraCapture';
import { GradCamViewer } from './GradCamViewer';
import { prepareUploadedFile, type PreparedImage } from '../utils/image';
import { downloadSingleInspectionPdf } from '../utils/report';

interface InspectViewProps {
  samples: SampleImageItem[];
  initialMode?: 'upload' | 'camera';
  initialSampleId?: string | null;
  onInitialConsumed?: () => void;
  onInspectionSaved: (record: InspectionRecord) => void;
}

export function InspectView({
  samples,
  initialMode = 'upload',
  initialSampleId = null,
  onInitialConsumed,
  onInspectionSaved,
}: InspectViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [inputMode, setInputMode] = useState<'upload' | 'camera'>(initialMode);
  const [dragging, setDragging] = useState(false);

  const [selectedImage, setSelectedImage] = useState<{
    dataUrl: string;
    fileName: string;
    source: CaptureSource;
    sampleId?: string;
    dimensions?: string;
  } | null>(null);

  const [analyzing, setAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [result, setResult] = useState<InspectionRecord | null>(null);
  const [modeNote, setModeNote] = useState<string>('');
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  useEffect(() => {
    setInputMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (initialSampleId) {
      const sample = samples.find((s) => s.id === initialSampleId);
      if (sample) {
        setInputMode('upload');
        setSelectedImage({
          dataUrl: sample.imageUrl,
          fileName: sample.fileName,
          source: 'sample',
          sampleId: sample.id,
        });
        setResult(null);
        setErrorMsg('');
      }
      onInitialConsumed?.();
    }
  }, [initialSampleId, samples, onInitialConsumed]);

  const runAnalysis = useCallback(
    async (target: {
      dataUrl: string;
      fileName: string;
      source: CaptureSource;
      sampleId?: string;
    }) => {
      setAnalyzing(true);
      setErrorMsg('');
      setResult(null);
      setModeNote('');

      try {
        const payload = target.sampleId
          ? {
              sampleId: target.sampleId,
              imageName: target.fileName,
              source: 'sample' as const,
            }
          : {
              imageDataUrl: target.dataUrl,
              imageName: target.fileName,
              source: target.source,
            };

        const response = await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        const data = (await response.json()) as Partial<AnalysisResponse> & {
          error?: string;
        };

        if (!response.ok || !data.inspection) {
          throw new Error(
            data.error ?? `Inspection request failed (${response.status}).`
          );
        }

        setResult(data.inspection);
        setModeNote(data.modeNote ?? '');
        onInspectionSaved(data.inspection);
      } catch (err) {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'Unable to analyze this image. Please try again.'
        );
      } finally {
        setAnalyzing(false);
      }
    },
    [onInspectionSaved]
  );

  const handleFileSelected = async (file: File) => {
    setErrorMsg('');
    setResult(null);
    try {
      const prepared = await prepareUploadedFile(file);
      setSelectedImage({
        dataUrl: prepared.dataUrl,
        fileName: prepared.fileName,
        source: 'upload',
        dimensions: `${prepared.width}×${prepared.height}`,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Invalid image file selected.'
      );
    }
  };

  const handleCameraCapture = (prepared: PreparedImage, autoAnalyze: boolean) => {
    const next = {
      dataUrl: prepared.dataUrl,
      fileName: prepared.fileName,
      source: 'camera' as const,
      dimensions: `${prepared.width}×${prepared.height}`,
    };
    setSelectedImage(next);
    setInputMode('upload');
    setErrorMsg('');
    setResult(null);
    if (autoAnalyze) {
      void runAnalysis(next);
    }
  };

  const handleSampleClick = (sample: SampleImageItem) => {
    setSelectedImage({
      dataUrl: sample.imageUrl,
      fileName: sample.fileName,
      source: 'sample',
      sampleId: sample.id,
    });
    setInputMode('upload');
    setResult(null);
    setErrorMsg('');
  };

  const handleReset = () => {
    setSelectedImage(null);
    setResult(null);
    setErrorMsg('');
    setModeNote('');
  };

  const handleDownloadPdf = async () => {
    if (!result) return;
    setDownloadingPdf(true);
    try {
      await downloadSingleInspectionPdf(result);
    } finally {
      setDownloadingPdf(false);
    }
  };

  const isFresh = result?.freshnessStatus === 'Fresh';

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-[#111C15]">
            Inspect Produce
          </h1>
          <p className="text-sm text-[#52635A]">
            Upload a JPG/JPEG/PNG photo or capture live from your camera to classify freshness and inspect Grad-CAM heatmaps.
          </p>
        </div>

        {/* Segmented input mode switch */}
        <div className="flex items-center gap-1 rounded-lg bg-[#E9F0EB] p-1">
          <button
            type="button"
            onClick={() => {
              setInputMode('upload');
              setErrorMsg('');
            }}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              inputMode === 'upload'
                ? 'bg-white text-[#111C15] shadow-sm'
                : 'text-[#4F6357] hover:text-[#111C15]'
            }`}
          >
            <Upload className="h-3.5 w-3.5" />
            Upload Image
          </button>
          <button
            type="button"
            onClick={() => {
              setInputMode('camera');
              setErrorMsg('');
            }}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              inputMode === 'camera'
                ? 'bg-white text-[#111C15] shadow-sm'
                : 'text-[#4F6357] hover:text-[#111C15]'
            }`}
          >
            <Camera className="h-3.5 w-3.5" />
            Live Camera
          </button>
        </div>
      </div>

      {/* Main Intake & Live Camera Card */}
      <section className="rounded-xl border border-[#DCE4DE] bg-white p-6">
        {inputMode === 'camera' ? (
          <CameraCapture
            onCapture={handleCameraCapture}
            disabled={analyzing}
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
            {/* Image preview or dropzone */}
            <div className="lg:col-span-7 space-y-4">
              {selectedImage ? (
                <div className="overflow-hidden rounded-xl border border-[#DCE4DE] bg-[#F4F7F5]">
                  <div className="aspect-[4/3] w-full overflow-hidden">
                    <img
                      src={selectedImage.dataUrl}
                      alt={selectedImage.fileName}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E4EBE6] bg-white px-4 py-2.5 text-xs text-[#52635A]">
                    <span className="truncate font-mono max-w-[260px]">
                      {selectedImage.fileName}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="capitalize">{selectedImage.source}</span>
                      {selectedImage.dimensions && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {selectedImage.dimensions}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => fileInputRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragging(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) void handleFileSelected(file);
                  }}
                  className={`flex aspect-[4/3] w-full cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
                    dragging
                      ? 'border-[#166534] bg-emerald-50/70'
                      : 'border-[#C7D6CB] bg-[#F8FBF9] hover:border-[#166534] hover:bg-emerald-50/40'
                  }`}
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-[#166534] border border-emerald-200">
                    <Upload className="h-5 w-5" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-[#111C15]">
                      Drop a fruit or vegetable photo here
                    </p>
                    <p className="text-xs text-[#52635A]">
                      Supports JPG, JPEG, and PNG up to 10 MB · Click to browse
                    </p>
                  </div>
                  <div className="mt-1 flex items-center gap-2.5">
                    <span className="rounded-lg bg-[#166534] px-4 py-2 text-xs font-semibold text-white">
                      Choose Image
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setInputMode('camera');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#C9D6CD] bg-white px-4 py-2 text-xs font-medium text-[#111C15] hover:bg-[#F3F7F4]"
                    >
                      <Camera className="h-3.5 w-3.5 text-[#166534]" />
                      Use Camera
                    </button>
                  </div>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleFileSelected(file);
                  e.target.value = '';
                }}
                className="hidden"
              />
            </div>

            {/* Action & Guidance column */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <h2 className="text-base font-semibold text-[#111C15]">
                    Freshness Classification Pipeline
                  </h2>
                  <p className="text-xs leading-relaxed text-[#52635A]">
                    Each submission is checked for valid JPG/PNG image data, analyzed by our server-side vision model to identify the produce type and classify freshness, mapped with spatial Grad-CAM attention regions, and saved directly to SQLite.
                  </p>
                </div>

                {errorMsg && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50/80 p-3.5 text-xs text-[#991B1B]"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    disabled={!selectedImage || analyzing}
                    onClick={() =>
                      selectedImage && void runAnalysis(selectedImage)
                    }
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#166534] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#14532D] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    {analyzing ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Analyzing Image…
                      </>
                    ) : (
                      <>
                        <ScanSearch className="h-4 w-4" />
                        Analyze Image
                      </>
                    )}
                  </button>

                  {selectedImage && (
                    <>
                      <button
                        type="button"
                        disabled={analyzing}
                        onClick={() => fileInputRef.current?.click()}
                        className="rounded-lg border border-[#D4DFD7] bg-white px-4 py-2.5 text-xs font-medium text-[#213328] transition-colors hover:bg-[#F3F7F4] disabled:opacity-50 whitespace-nowrap shrink-0"
                      >
                        Replace
                      </button>
                      <button
                        type="button"
                        disabled={analyzing}
                        onClick={handleReset}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#D4DFD7] bg-white px-3.5 py-2.5 text-xs font-medium text-[#52635A] transition-colors hover:bg-[#F3F7F4] hover:text-[#111C15] disabled:opacity-50 whitespace-nowrap shrink-0"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Clear
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Studio sample strip */}
              {samples.length > 0 && (
                <div className="border-t border-[#E6EDE8] pt-4">
                  <p className="mb-2.5 text-xs font-medium text-[#52635A]">
                    Or select a studio test sample
                  </p>
                  <div className="grid grid-cols-5 gap-2">
                    {samples.map((sample) => {
                      const active = selectedImage?.sampleId === sample.id;
                      return (
                        <button
                          key={sample.id}
                          type="button"
                          onClick={() => handleSampleClick(sample)}
                          title={`${sample.title} (${sample.expectedHint})`}
                          className={`group overflow-hidden rounded-lg border transition-colors ${
                            active
                              ? 'border-[#166534] ring-2 ring-[#166534]/20'
                              : 'border-[#DCE4DE] hover:border-[#166534]'
                          }`}
                        >
                          <div className="aspect-square overflow-hidden bg-[#EEF3EF]">
                            <img
                              src={sample.imageUrl}
                              alt={sample.title}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover transition-transform duration-150 group-hover:scale-105"
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Classification Result + Grad-CAM Side-by-Side Panel */}
      {result && (
        <section className="rounded-xl border border-[#DCE4DE] bg-white">
          {/* Result Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E6EDE8] px-6 py-5">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs text-[#52635A]">
                <span className="font-mono tabular-nums">
                  Record #{result.id}
                </span>
                <span aria-hidden="true">·</span>
                <span>{result.category}</span>
                <span aria-hidden="true">·</span>
                <span className="capitalize">{result.source}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {new Date(result.createdAt).toLocaleString()}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-2xl font-bold text-[#111C15]">
                  {result.produceName}
                </h2>
                <span
                  className={`inline-flex items-center gap-1.5 text-base font-bold ${
                    isFresh ? 'text-[#15803D]' : 'text-[#B91C1C]'
                  }`}
                >
                  {isFresh ? (
                    <CheckCircle2 className="h-5 w-5" />
                  ) : (
                    <AlertTriangle className="h-5 w-5" />
                  )}
                  {result.freshnessStatus}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-xs text-[#52635A]">Prediction Confidence</p>
                <p className="font-mono text-2xl font-bold tabular-nums text-[#111C15]">
                  {result.confidence.toFixed(1)}%
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleDownloadPdf()}
                disabled={downloadingPdf}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#166534] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#14532D] disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                {downloadingPdf ? 'Generating…' : 'PDF Report'}
              </button>
            </div>
          </div>

          {/* Confidence meter bar */}
          <div className="h-1.5 w-full bg-[#EFF4F0]">
            <div
              className={`h-full transition-all duration-300 ${
                isFresh ? 'bg-[#15803D]' : 'bg-[#B91C1C]'
              }`}
              style={{ width: `${Math.min(100, Math.max(0, result.confidence))}%` }}
            />
          </div>

          {/* Grad-CAM side-by-side comparison */}
          <div className="p-6 space-y-6">
            <GradCamViewer
              imageDataUrl={result.imageDataUrl}
              produceName={result.produceName}
              freshnessStatus={result.freshnessStatus}
              confidence={result.confidence}
              regions={result.attentionRegions}
            />

            <div className="grid grid-cols-1 gap-6 border-t border-[#E6EDE8] pt-5 md:grid-cols-3">
              <div className="space-y-1.5">
                <h3 className="text-xs font-semibold text-[#52635A]">
                  Visual Assessment
                </h3>
                <p className="text-sm leading-relaxed text-[#1A2920]">
                  {result.visualSummary}
                </p>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-xs font-semibold text-[#52635A]">
                  Key Indicators
                </h3>
                {result.defectIndicators.length > 0 ? (
                  <ul className="space-y-1 text-sm text-[#1A2920]">
                    {result.defectIndicators.map((ind, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span
                          className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                            isFresh ? 'bg-[#15803D]' : 'bg-[#B91C1C]'
                          }`}
                        />
                        <span>{ind}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-[#52635A]">
                    No additional indicators reported.
                  </p>
                )}
              </div>

              <div className="space-y-3">
                <div>
                  <h3 className="text-xs font-semibold text-[#52635A]">
                    Estimated Shelf Life
                  </h3>
                  <p className="mt-1 text-sm font-medium text-[#111C15]">
                    {result.estimatedShelfLife}
                  </p>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-[#52635A]">
                    Storage Recommendation
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-[#1A2920]">
                    {result.storageRecommendation}
                  </p>
                </div>
              </div>
            </div>

            {modeNote && (
              <p className="border-t border-[#EDF2EE] pt-4 text-xs text-[#64756B]">
                {modeNote}
              </p>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
