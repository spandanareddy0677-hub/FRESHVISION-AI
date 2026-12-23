import { useMemo, useState } from 'react';
import {
  Search,
  CheckCircle2,
  AlertTriangle,
  Download,
  FileSpreadsheet,
  Eye,
} from 'lucide-react';
import type { FreshnessStatus, InspectionRecord } from '../types';
import {
  downloadBatchInspectionPdf,
  downloadSingleInspectionPdf,
} from '../utils/report';

interface HistoryViewProps {
  records: InspectionRecord[];
  loading: boolean;
  onSelectRecord: (record: InspectionRecord) => void;
  onExportCsv: (status: FreshnessStatus | 'All', search: string) => void;
  onGoInspect: () => void;
}

export function HistoryView({
  records,
  loading,
  onSelectRecord,
  onExportCsv,
  onGoInspect,
}: HistoryViewProps) {
  const [statusFilter, setStatusFilter] = useState<FreshnessStatus | 'All'>(
    'All'
  );
  const [search, setSearch] = useState('');
  const [pdfBusyId, setPdfBusyId] = useState<number | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((rec) => {
      if (statusFilter !== 'All' && rec.freshnessStatus !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        rec.produceName.toLowerCase().includes(q) ||
        rec.imageName.toLowerCase().includes(q) ||
        rec.category.toLowerCase().includes(q) ||
        rec.visualSummary.toLowerCase().includes(q)
      );
    });
  }, [records, statusFilter, search]);

  const handleRowPdf = async (e: React.MouseEvent, rec: InspectionRecord) => {
    e.stopPropagation();
    setPdfBusyId(rec.id);
    try {
      await downloadSingleInspectionPdf(rec);
    } finally {
      setPdfBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-[#111C15]">
            Inspection History
          </h1>
          <p className="text-sm text-[#52635A]">
            Browse, filter, and export previous produce inspections stored in SQLite.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() => onExportCsv(statusFilter, search)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#C9D6CD] bg-white px-4 py-2 text-xs font-medium text-[#111C15] transition-colors hover:bg-[#F3F7F4] disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-[#166534]" />
            Download CSV
          </button>
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() =>
              downloadBatchInspectionPdf(
                filtered,
                statusFilter === 'All' ? 'All Records' : statusFilter
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#166534] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#14532D] disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            Download PDF
          </button>
        </div>
      </div>

      {/* Filter toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7E72]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search produce, filename, or category…"
            className="w-full rounded-lg border border-[#D4DFD7] bg-white py-2 pl-9 pr-3 text-sm text-[#111C15] placeholder:text-[#7E9085] focus:border-[#166534] focus:outline-none focus:ring-2 focus:ring-[#166534]/15"
          />
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-[#E9F0EB] p-1">
          {(['All', 'Fresh', 'Rotten'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === status
                  ? 'bg-white text-[#111C15] shadow-sm'
                  : 'text-[#4F6357] hover:text-[#111C15]'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Table card */}
      <section className="overflow-hidden rounded-xl border border-[#DCE4DE] bg-white">
        {loading && records.length === 0 ? (
          <div className="space-y-3 p-6">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-12 rounded-lg bg-[#F1F5F2] animate-pulse"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <p className="text-sm font-semibold text-[#111C15]">
              {records.length === 0
                ? 'No inspections saved yet'
                : 'No records match your current filter'}
            </p>
            <p className="max-w-sm text-xs text-[#52635A]">
              {records.length === 0
                ? 'Run an image upload or live camera inspection to start building your permanent record log.'
                : 'Clear the search input or switch the freshness filter back to All.'}
            </p>
            {records.length === 0 && (
              <button
                type="button"
                onClick={onGoInspect}
                className="mt-1 rounded-lg bg-[#166534] px-4 py-2 text-xs font-semibold text-white hover:bg-[#14532D]"
              >
                Inspect Produce
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E6EDE8] bg-[#F8FAF8] text-xs font-medium text-[#52635A]">
                <tr>
                  <th className="px-5 py-3">Produce &amp; Image</th>
                  <th className="px-4 py-3">Freshness</th>
                  <th className="px-4 py-3 text-right">Confidence</th>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF2EE]">
                {filtered.map((rec) => {
                  const isFresh = rec.freshnessStatus === 'Fresh';
                  return (
                    <tr
                      key={rec.id}
                      onClick={() => onSelectRecord(rec)}
                      className="cursor-pointer transition-colors hover:bg-[#F7FAF7]"
                    >
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={rec.imageDataUrl}
                            alt={rec.produceName}
                            referrerPolicy="no-referrer"
                            className="h-10 w-14 shrink-0 rounded border border-[#DCE4DE] object-cover"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-[#111C15]">
                              {rec.produceName}
                            </p>
                            <p className="truncate font-mono text-[11px] text-[#64756B]">
                              #{rec.id} · {rec.imageName}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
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
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#111C15] whitespace-nowrap">
                        {rec.confidence.toFixed(1)}%
                      </td>
                      <td className="px-4 py-3 text-xs capitalize text-[#52635A] whitespace-nowrap">
                        {rec.source}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums text-[#52635A] whitespace-nowrap">
                        {new Date(rec.createdAt).toLocaleString()}
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectRecord(rec);
                            }}
                            title="View Grad-CAM & details"
                            className="inline-flex items-center gap-1 rounded-md border border-[#D4DFD7] bg-white px-2.5 py-1 text-xs font-medium text-[#213328] hover:bg-[#F1F5F2]"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </button>
                          <button
                            type="button"
                            disabled={pdfBusyId === rec.id}
                            onClick={(e) => void handleRowPdf(e, rec)}
                            title="Download PDF report"
                            className="inline-flex items-center gap-1 rounded-md border border-[#D4DFD7] bg-white px-2.5 py-1 text-xs font-medium text-[#213328] hover:bg-[#F1F5F2] disabled:opacity-50"
                          >
                            <Download className="h-3.5 w-3.5" />
                            PDF
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
