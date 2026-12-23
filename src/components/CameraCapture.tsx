import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  RefreshCw,
  SwitchCamera,
  AlertCircle,
  Upload,
} from 'lucide-react';
import { compressDataUrl, prepareUploadedFile, type PreparedImage } from '../utils/image';

interface CameraCaptureProps {
  onCapture: (image: PreparedImage, autoAnalyze: boolean) => void;
  disabled?: boolean;
}

export function CameraCapture({ onCapture, disabled }: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fallbackInputRef = useRef<HTMLInputElement | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>(
    'environment'
  );
  const [status, setStatus] = useState<'starting' | 'active' | 'error'>(
    'starting'
  );
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [resolution, setResolution] = useState<string>('');
  const [flashActive, setFlashActive] = useState(false);
  const [hasMultipleCameras, setHasMultipleCameras] = useState(true);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(
    async (mode: 'environment' | 'user') => {
      stopStream();
      setStatus('starting');
      setErrorMsg('');

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setStatus('error');
        setErrorMsg(
          'Live camera streaming is not supported in this browser context. You can use the direct camera capture button below instead.'
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 1280 },
            height: { ideal: 960 },
          },
          audio: false,
        });

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }

        const track = stream.getVideoTracks()[0];
        if (track) {
          const settings = track.getSettings();
          if (settings.width && settings.height) {
            setResolution(`${settings.width}×${settings.height}`);
          }
        }

        if (navigator.mediaDevices.enumerateDevices) {
          const devices = await navigator.mediaDevices.enumerateDevices();
          const videoInputs = devices.filter((d) => d.kind === 'videoinput');
          setHasMultipleCameras(videoInputs.length > 1);
        }

        setStatus('active');
      } catch (err) {
        setStatus('error');
        if (err instanceof DOMException) {
          if (
            err.name === 'NotAllowedError' ||
            err.name === 'PermissionDeniedError'
          ) {
            setErrorMsg(
              'Camera permission was denied. Allow camera access in your browser settings, or take a photo using the fallback button below.'
            );
          } else if (
            err.name === 'NotFoundError' ||
            err.name === 'DevicesNotFoundError'
          ) {
            setErrorMsg(
              'No camera device was detected on this computer. Connect a camera or switch to file upload.'
            );
          } else if (
            err.name === 'NotReadableError' ||
            err.name === 'TrackStartError'
          ) {
            setErrorMsg(
              'Your camera is currently in use by another application. Close it and click Retry.'
            );
          } else {
            setErrorMsg(`Unable to access camera (${err.message}).`);
          }
        } else {
          setErrorMsg(
            'Unable to start the live camera feed. Try again or use Upload Image.'
          );
        }
      }
    },
    [stopStream]
  );

  useEffect(() => {
    void startCamera(facingMode);
    return () => {
      stopStream();
    };
  }, [facingMode, startCamera, stopStream]);

  const handleToggleCamera = () => {
    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'));
  };

  const handleCapture = async (autoAnalyze: boolean) => {
    const video = videoRef.current;
    if (!video || status !== 'active' || !video.videoWidth || !video.videoHeight) {
      return;
    }

    setFlashActive(true);
    setTimeout(() => setFlashActive(false), 180);

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (facingMode === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const rawDataUrl = canvas.toDataURL('image/jpeg', 0.92);
    const stamp = new Date()
      .toISOString()
      .replace(/[:.]/g, '-')
      .slice(0, 19);
    const fileName = `camera_capture_${stamp}.jpg`;

    const prepared = await compressDataUrl(rawDataUrl, fileName, 1024, 0.88);
    stopStream();
    onCapture(prepared, autoAnalyze);
  };

  const handleFallbackFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const prepared = await prepareUploadedFile(file);
      onCapture(prepared, false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to read captured image.'
      );
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-4">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-[#DCE4DE] bg-[#0D1610]">
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className={`h-full w-full object-cover transition-opacity duration-200 ${
            facingMode === 'user' ? '-scale-x-100' : ''
          } ${status === 'active' ? 'opacity-100' : 'opacity-0'}`}
        />

        {/* Subtle shutter flash */}
        {flashActive && (
          <div className="pointer-events-none absolute inset-0 bg-white/80 transition-opacity duration-150" />
        )}

        {/* Framing reticle when active */}
        {status === 'active' && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-8">
            <div className="relative h-full w-full max-w-[82%] max-h-[82%]">
              <span className="absolute left-0 top-0 h-6 w-6 border-l-2 border-t-2 border-white/80 rounded-tl-sm" />
              <span className="absolute right-0 top-0 h-6 w-6 border-r-2 border-t-2 border-white/80 rounded-tr-sm" />
              <span className="absolute bottom-0 left-0 h-6 w-6 border-b-2 border-l-2 border-white/80 rounded-bl-sm" />
              <span className="absolute bottom-0 right-0 h-6 w-6 border-b-2 border-r-2 border-white/80 rounded-br-sm" />
            </div>
          </div>
        )}

        {/* Starting state */}
        {status === 'starting' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#F3F7F4] text-[#3E5246]">
            <Camera className="h-7 w-7 text-[#166534] animate-pulse" />
            <p className="text-sm font-medium">Starting camera viewfinder…</p>
          </div>
        )}

        {/* Error state with direct fallback */}
        {status === 'error' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[#F7FAF7] p-6 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-amber-50 text-amber-700 border border-amber-200">
              <AlertCircle className="h-5 w-5" />
            </div>
            <div className="max-w-sm space-y-1.5">
              <p className="text-sm font-semibold text-[#111C15]">
                Camera unavailable
              </p>
              <p className="text-xs leading-relaxed text-[#52635A]">
                {errorMsg}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => void startCamera(facingMode)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#C9D6CD] bg-white px-3.5 py-2 text-xs font-medium text-[#111C15] transition-colors hover:bg-[#F1F5F2] whitespace-nowrap shrink-0"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry Camera
              </button>
              <button
                type="button"
                onClick={() => fallbackInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#166534] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#14532D] whitespace-nowrap shrink-0"
              >
                <Upload className="h-3.5 w-3.5" />
                Open Device Camera
              </button>
            </div>
          </div>
        )}

        {/* Bottom metadata caption on active stream */}
        {status === 'active' && (
          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/70 via-black/30 to-transparent px-4 py-3 text-xs text-white/95">
            <span>
              Center produce inside the frame
              {resolution ? ` · ${resolution}` : ''}
            </span>
            <span>{facingMode === 'environment' ? 'Rear lens' : 'Front lens'}</span>
          </div>
        )}
      </div>

      {/* Hidden native mobile camera input fallback */}
      <input
        ref={fallbackInputRef}
        type="file"
        accept="image/jpeg,image/png"
        capture="environment"
        onChange={(e) => void handleFallbackFile(e)}
        className="hidden"
      />

      {/* Action toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {hasMultipleCameras && (
            <button
              type="button"
              onClick={handleToggleCamera}
              disabled={status !== 'active' || disabled}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DFD7] bg-white px-3.5 py-2 text-xs font-medium text-[#213328] transition-colors hover:bg-[#F3F7F4] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <SwitchCamera className="h-3.5 w-3.5" />
              Switch Lens
            </button>
          )}
          <button
            type="button"
            onClick={() => fallbackInputRef.current?.click()}
            disabled={disabled}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DFD7] bg-white px-3.5 py-2 text-xs font-medium text-[#213328] transition-colors hover:bg-[#F3F7F4] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Camera className="h-3.5 w-3.5" />
            Native Camera
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleCapture(false)}
            disabled={status !== 'active' || disabled}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#166534] bg-white px-4 py-2 text-xs font-semibold text-[#166534] transition-colors hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Camera className="h-3.5 w-3.5" />
            Capture Photo
          </button>
          <button
            type="button"
            onClick={() => void handleCapture(true)}
            disabled={status !== 'active' || disabled}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#166534] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#14532D] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Camera className="h-3.5 w-3.5" />
            Capture &amp; Analyze
          </button>
        </div>
      </div>
    </div>
  );
}
