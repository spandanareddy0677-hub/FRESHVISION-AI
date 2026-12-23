import { useState } from 'react';
import {
  FileSpreadsheet,
  FileText,
  Download,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import type { FreshnessStatus, InspectionRecord } from '../types';
import {
  downloadBatchInspectionPdf,
  downloadSingleInspectionPdf,
} from '../utils/report';

interface ReportsViewProps {
  records: InspectionRecord[];
  onExportCsv: (status: FreshnessStatus | 'All', search: string) => void;
  onSelectRecord: (record: InspectionRecord) => void;
}

export function ReportsView({
  records,
  onExportCsv,
  onSelectRecord,
}: ReportsViewProps) {
  const [statusFilter, setStatusFilter] = useState<FreshnessStatus | 'All'>(
    'All'
  );
  const [busyId, setBusyId] = useState<number | null>(null);

  const filtered = records.filter((r) =>
    statusFilter === 'All' ? true : r.freshnessStatus === statusFilter
  );

  const handleCertDownload = async (rec: InspectionRecord) => {
    setBusyId(rec.id);
    try {
      await downloadSingleInspectionPdf(rec);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-[#111C15]">
          Reports &amp; Export
        </h1>
        <p className="text-sm text-[#52635A]">
          Generate downloadable PDF inspection certificates with Grad-CAM overlays or RFC 4180 CSV logs for spreadsheets and quality audits.
        </p>
      </div>

      {/* Filter selection */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E0E7E2] pb-4">
        <div className="flex items-center gap-1 rounded-lg bg-[#E9F0EB] p-1">
          {(['All', 'Fresh', 'Rotten'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === st
                  ? 'bg-white text-[#111C15] shadow-sm'
                  : 'text-[#4F6357] hover:text-[#111C15]'
              }`}
            >
              {st === 'All' ? 'All Records' : `${st} Only`}
            </button>
          ))}
        </div>
        <p className="text-xs text-[#52635A] font-mono tabular-nums">
          {filtered.length} record{filtered.length === 1 ? '' : 's'} selected
        </p>
      </div>

      {/* Two primary export cards */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="flex flex-col justify-between rounded-xl border border-[#DCE4DE] bg-white p-6">
          <div className="space-y-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-[#166534] border border-emerald-200">
              <FileText className="h-5 w-5" />
            </div>
            <h2 className="pt-1 text-base font-semibold text-[#111C15]">
              PDF Inspection Summary Log
            </h2>
            <p className="text-sm leading-relaxed text-[#52635A]">
              Landscape printable report containing summary metrics, image filenames, produce types, freshness status, confidence scores, capture sources, and inspection timestamps.
            </p>
          </div>
          <div className="mt-6">
            <button
              type="button"
              disabled={filtered.length === 0}
              onClick={() =>
                downloadBatchInspectionPdf(
                  filtered,
                  statusFilter === 'All' ? 'All Records' : `${statusFilter} Only`
                )
              }
              className="inline-flex items-center gap-2 rounded-lg bg-[#166534] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#14532D] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              Download Batch PDF ({filtered.length})
            </button>
          </div>
        </section>

        <section className="flex flex-col justify-between rounded-xl border border-[#DCE4DE] bg-white p-6">
          <div className="space-y-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-[#166534] border border-emerald-200">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <h2 className="pt-1 text-base font-semibold text-[#111C15]">
              CSV Inspection Dataset
            </h2>
            <p className="text-sm leading-relaxed text-[#52635A]">
              Server-exported spreadsheet file containing every matching SQLite record with formula-safe escaping, visual summaries, shelf-life estimates, and detected indicators.
            </p>
          </div>
          <div className="mt-6">
            <button
              type="button"
              disabled={filtered.length === 0}
              onClick={() => onExportCsv(statusFilter, '')}
              className="inline-flex items-center gap-2 rounded-lg border border-[#166534] bg-white px-4 py-2.5 text-xs font-semibold text-[#166534] transition-colors hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              Download CSV ({filtered.length})
            </button>
          </div>
        </section>
      </div>

      {/* Individual Grad-CAM Certificates */}
      <section className="rounded-xl border border-[#DCE4DE] bg-white">
        <div className="border-b border-[#E6EDE8] px-6 py-4">
          <h2 className="text-sm font-semibold text-[#111C15]">
            Individual Inspection Certificates (with Grad-CAM)
          </h2>
        </div>

        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-[#52635A]">
            No records available in this filter yet.
          </div>
        ) : (
          <div className="divide-y divide-[#EDF2EE]">
            {filtered.map((rec) => {
              const isFresh = rec.freshnessStatus === 'Fresh';
              return (
                <div
                  key={rec.id}
                  className="flex flex-wrap items-center justify-between gap-4 px-6 py-3.5 transition-colors hover:bg-[#F7FAF7]"
                >
                  <button
                    type="button"
                    onClick={() => onSelectRecord(rec)}
                    className="flex items-center gap-3 text-left min-w-0"
                  >
                    <img
                      src={rec.imageDataUrl}
                      alt={rec.produceName}
                      referrerPolicy="no-referrer"
                      className="h-10 w-14 shrink-0 rounded border border-[#DCE4DE] object-cover"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-medium text-sm text-[#111C15]">
                          {rec.produceName}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold ${
                            isFresh ? 'text-[#15803D]' : 'text-[#B91C1C]'
                          }`}
                        >
                          {isFresh ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : (
                            <AlertTriangle className="h-3.5 w-3.5" />
                          )}
                          {rec.freshnessStatus}
                        </span>
                      </div>
                      <p className="truncate text-xs text-[#64756B] font-mono tabular-nums">
                        #{rec.id} · {rec.imageName} · {rec.confidence.toFixed(1)}% ·{' '}
                        {new Date(rec.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={busyId === rec.id}
                    onClick={() => void handleCertDownload(rec)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DFD7] bg-white px-3.5 py-1.5 text-xs font-medium text-[#213328] hover:bg-[#F1F5F2] disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {busyId === rec.id ? 'Creating PDF…' : 'Certificate PDF'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
