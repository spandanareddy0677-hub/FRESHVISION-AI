import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Download,
  Trash2,
  X,
} from 'lucide-react';
import type { InspectionRecord } from '../types';
import { GradCamViewer } from './GradCamViewer';
import { downloadSingleInspectionPdf } from '../utils/report';

interface InspectionModalProps {
  record: InspectionRecord | null;
  onClose: () => void;
  onDelete: (id: number) => Promise<void>;
}

export function InspectionModal({
  record,
  onClose,
  onDelete,
}: InspectionModalProps) {
  const [downloading, setDownloading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setConfirmDelete(false);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (record) {
      window.addEventListener('keydown', onKeyDown);
    }
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [record, onClose]);

  if (!record) return null;

  const isFresh = record.freshnessStatus === 'Fresh';

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      await downloadSingleInspectionPdf(record);
    } finally {
      setDownloading(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setDeleting(true);
    try {
      await onDelete(record.id);
      onClose();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Inspection details for ${record.produceName}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-xl border border-[#D4DFD7] bg-white shadow-xl">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E4EBE6] px-6 py-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-[#52635A]">
              <span className="font-mono tabular-nums">Record #{record.id}</span>
              <span aria-hidden="true">·</span>
              <span>{record.category}</span>
              <span aria-hidden="true">·</span>
              <span className="capitalize">{record.source}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {new Date(record.createdAt).toLocaleString()}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-xl font-bold text-[#111C15]">
                {record.produceName}
              </h2>
              <span
                className={`inline-flex items-center gap-1.5 text-sm font-semibold ${
                  isFresh ? 'text-[#15803D]' : 'text-[#B91C1C]'
                }`}
              >
                {isFresh ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <AlertTriangle className="h-4 w-4" />
                )}
                {record.freshnessStatus} ·{' '}
                <span className="font-mono tabular-nums">
                  {record.confidence.toFixed(1)}%
                </span>
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspection details"
            className="rounded-lg p-2 text-[#52635A] transition-colors hover:bg-[#F1F5F2] hover:text-[#111C15]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-6 p-6">
          <GradCamViewer
            imageDataUrl={record.imageDataUrl}
            produceName={record.produceName}
            freshnessStatus={record.freshnessStatus}
            confidence={record.confidence}
            regions={record.attentionRegions}
          />

          <div className="grid grid-cols-1 gap-6 border-t border-[#E4EBE6] pt-5 md:grid-cols-2">
            <div className="space-y-3">
              <div>
                <h3 className="text-xs font-semibold text-[#52635A]">
                  Visual Assessment
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[#1A2920]">
                  {record.visualSummary}
                </p>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-[#52635A]">
                  Key Indicators
                </h3>
                {record.defectIndicators.length > 0 ? (
                  <ul className="mt-1.5 space-y-1 text-sm text-[#1A2920]">
                    {record.defectIndicators.map((item, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span
                          className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                            isFresh ? 'bg-[#15803D]' : 'bg-[#B91C1C]'
                          }`}
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1 text-sm text-[#52635A]">None noted.</p>
                )}
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <h3 className="text-xs font-semibold text-[#52635A]">
                  Estimated Shelf Life
                </h3>
                <p className="mt-1 text-sm font-medium text-[#111C15]">
                  {record.estimatedShelfLife}
                </p>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-[#52635A]">
                  Storage &amp; Handling Guidance
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[#1A2920]">
                  {record.storageRecommendation}
                </p>
              </div>
              <div className="pt-1 text-xs text-[#52635A]">
                File: <span className="font-mono">{record.imageName}</span>
                <span aria-hidden="true" className="mx-1.5">
                  ·
                </span>
                Engine: {record.modelEngine}
              </div>
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E4EBE6] bg-[#F8FAF8] px-6 py-4">
          <button
            type="button"
            onClick={() => void handleDelete()}
            disabled={deleting}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              confirmDelete
                ? 'bg-[#B91C1C] text-white hover:bg-[#991B1B]'
                : 'border border-[#E4C9C9] bg-white text-[#991B1B] hover:bg-red-50'
            }`}
          >
            <Trash2 className="h-3.5 w-3.5" />
            {deleting
              ? 'Deleting…'
              : confirmDelete
                ? 'Confirm Delete'
                : 'Delete Record'}
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#D4DFD7] bg-white px-4 py-2 text-xs font-medium text-[#213328] transition-colors hover:bg-[#F1F5F2] whitespace-nowrap shrink-0"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => void handleDownloadPdf()}
              disabled={downloading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#166534] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#14532D] disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              {downloading ? 'Generating PDF…' : 'Download PDF Report'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
