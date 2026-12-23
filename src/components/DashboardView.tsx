import {
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Camera,
  FileDown,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import type { DashboardStats, InspectionRecord, SampleImageItem } from '../types';

interface DashboardViewProps {
  stats: DashboardStats | null;
  loading: boolean;
  samples: SampleImageItem[];
  onGoInspect: (mode?: 'upload' | 'camera', sampleId?: string) => void;
  onGoHistory: () => void;
  onSelectRecord: (record: InspectionRecord) => void;
  onExportCsv: () => void;
}

const FRESH_COLOR = '#15803D';
const ROTTEN_COLOR = '#B91C1C';

export function DashboardView({
  stats,
  loading,
  samples,
  onGoInspect,
  onGoHistory,
  onSelectRecord,
  onExportCsv,
}: DashboardViewProps) {
  if (loading && !stats) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 rounded-xl border border-[#E0E7E2] bg-white animate-pulse"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="h-72 rounded-xl border border-[#E0E7E2] bg-white lg:col-span-5 animate-pulse" />
          <div className="h-72 rounded-xl border border-[#E0E7E2] bg-white lg:col-span-7 animate-pulse" />
        </div>
      </div>
    );
  }

  const total = stats?.totalInspections ?? 0;
  const freshCount = stats?.freshCount ?? 0;
  const rottenCount = stats?.rottenCount ?? 0;
  const avgConfidence = stats?.avgConfidence ?? 0;
  const freshRate = stats?.freshRate ?? 0;

  const pieData = [
    { name: 'Fresh', value: freshCount, color: FRESH_COLOR },
    { name: 'Rotten', value: rottenCount, color: ROTTEN_COLOR },
  ].filter((d) => d.value > 0);

  return (
    <div className="space-y-8">
      {/* Header row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-[#111C15]">
            Inspection Overview
          </h1>
          <p className="text-sm text-[#52635A]">
            Automated produce freshness metrics stored in your local SQLite inspection log.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onGoInspect('camera')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#C9D6CD] bg-white px-4 py-2 text-xs font-medium text-[#111C15] transition-colors hover:bg-[#F3F7F4] whitespace-nowrap shrink-0"
          >
            <Camera className="h-3.5 w-3.5 text-[#166534]" />
            Open Camera
          </button>
          {total > 0 && (
            <button
              type="button"
              onClick={onExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#C9D6CD] bg-white px-4 py-2 text-xs font-medium text-[#111C15] transition-colors hover:bg-[#F3F7F4] whitespace-nowrap shrink-0"
            >
              <FileDown className="h-3.5 w-3.5 text-[#52635A]" />
              Export CSV
            </button>
          )}
        </div>
      </div>

      {/* KPI Row — clean single-elevation cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-[#DCE4DE] bg-white p-5">
          <p className="text-xs font-medium text-[#52635A]">Total Analyzed</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-[#111C15]">
            {total}
          </p>
          <p className="mt-1 text-xs text-[#64756B]">Saved SQLite records</p>
        </div>

        <div className="rounded-xl border border-[#DCE4DE] bg-white p-5">
          <p className="text-xs font-medium text-[#52635A]">Fresh Produce</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-[#15803D]">
            {freshCount}
          </p>
          <p className="mt-1 text-xs text-[#64756B] tabular-nums">
            {total > 0 ? `${freshRate.toFixed(1)}% of total` : 'No records yet'}
          </p>
        </div>

        <div className="rounded-xl border border-[#DCE4DE] bg-white p-5">
          <p className="text-xs font-medium text-[#52635A]">Rotten Detected</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-[#B91C1C]">
            {rottenCount}
          </p>
          <p className="mt-1 text-xs text-[#64756B] tabular-nums">
            {total > 0
              ? `${(100 - freshRate).toFixed(1)}% spoilage rate`
              : 'No records yet'}
          </p>
        </div>

        <div className="rounded-xl border border-[#DCE4DE] bg-white p-5">
          <p className="text-xs font-medium text-[#52635A]">Avg Confidence</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-[#111C15]">
            {total > 0 ? `${avgConfidence.toFixed(1)}%` : '—'}
          </p>
          <p className="mt-1 text-xs text-[#64756B]">Live vision model</p>
        </div>
      </div>

      {/* Empty State or Live Analytics Charts */}
      {total === 0 ? (
        <section className="rounded-xl border border-[#DCE4DE] bg-white p-8">
          <div className="max-w-xl space-y-2">
            <h2 className="text-lg font-semibold text-[#111C15]">
              Ready for your first produce inspection
            </h2>
            <p className="text-sm leading-relaxed text-[#52635A]">
              Upload a JPG or PNG photo, capture produce directly with your device camera, or click a studio sample below to run live AI freshness classification and Grad-CAM explanation. Charts and inspection history populate automatically from saved SQLite results.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onGoInspect('upload')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#166534] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#14532D] whitespace-nowrap shrink-0"
              >
                Inspect Produce
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onGoInspect('camera')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#C9D6CD] bg-white px-4 py-2 text-xs font-medium text-[#111C15] transition-colors hover:bg-[#F3F7F4] whitespace-nowrap shrink-0"
              >
                <Camera className="h-3.5 w-3.5 text-[#166534]" />
                Use Live Camera
              </button>
            </div>
          </div>

          {samples.length > 0 && (
            <div className="mt-8 border-t border-[#E6EDE8] pt-6">
              <p className="mb-3 text-xs font-medium text-[#52635A]">
                Studio test samples — click any item to inspect live
              </p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {samples.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => onGoInspect('upload', sample.id)}
                    className="group overflow-hidden rounded-lg border border-[#DCE4DE] bg-[#F8FAF8] text-left transition-colors hover:border-[#166534]"
                  >
                    <div className="aspect-[4/3] overflow-hidden bg-[#EEF3EF]">
                      <img
                        src={sample.imageUrl}
                        alt={sample.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                      />
                    </div>
                    <div className="px-3 py-2">
                      <p className="truncate text-xs font-semibold text-[#111C15]">
                        {sample.title}
                      </p>
                      <p className="text-[11px] text-[#5E7065]">
                        {sample.expectedHint}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Freshness Breakdown Donut */}
            <section className="flex flex-col rounded-xl border border-[#DCE4DE] bg-white p-5 lg:col-span-5">
              <div className="flex items-baseline justify-between">
                <h2 className="text-sm font-semibold text-[#111C15]">
                  Freshness Distribution
                </h2>
                <span className="text-xs text-[#64756B] tabular-nums">
                  {total} inspected
                </span>
              </div>

              <div className="relative mt-4 h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={84}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {pieData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #DCE4DE',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="mt-2 flex items-center justify-center gap-6 border-t border-[#EDF2EE] pt-3 text-xs">
                <div className="flex items-center gap-2 text-[#213328]">
                  <span
                    className="h-2.5 w-2.5 rounded-sm"
                    style={{ backgroundColor: FRESH_COLOR }}
                  />
                  <span>Fresh</span>
                  <span className="font-mono tabular-nums font-semibold">
                    {freshCount}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[#213328]">
                  <span
                    className="h-2.5 w-2.5 rounded-sm"
                    style={{ backgroundColor: ROTTEN_COLOR }}
                  />
                  <span>Rotten</span>
                  <span className="font-mono tabular-nums font-semibold">
                    {rottenCount}
                  </span>
                </div>
              </div>
            </section>

            {/* Produce Breakdown Bar Chart */}
            <section className="flex flex-col rounded-xl border border-[#DCE4DE] bg-white p-5 lg:col-span-7">
              <div className="flex items-baseline justify-between">
                <h2 className="text-sm font-semibold text-[#111C15]">
                  Inspections by Produce Type
                </h2>
                <span className="text-xs text-[#64756B]">
                  Fresh vs Rotten counts
                </span>
              </div>

              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={stats?.produceBreakdown ?? []}
                    margin={{ top: 8, right: 12, left: -16, bottom: 4 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#EDF2EE"
                    />
                    <XAxis
                      dataKey="produceName"
                      tick={{ fontSize: 11, fill: '#52635A' }}
                      axisLine={{ stroke: '#DCE4DE' }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: '#52635A' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #DCE4DE',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar
                      dataKey="fresh"
                      name="Fresh"
                      fill={FRESH_COLOR}
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="rotten"
                      name="Rotten"
                      fill={ROTTEN_COLOR}
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* Recent inspection activity */}
          <section className="rounded-xl border border-[#DCE4DE] bg-white">
            <div className="flex items-center justify-between border-b border-[#E6EDE8] px-5 py-4">
              <h2 className="text-sm font-semibold text-[#111C15]">
                Recent Inspection Activity
              </h2>
              <button
                type="button"
                onClick={onGoHistory}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#166534] hover:underline whitespace-nowrap shrink-0"
              >
                View All History
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#EDF2EE] text-xs font-medium text-[#52635A]">
                  <tr>
                    <th className="px-5 py-3">Produce</th>
                    <th className="px-4 py-3">Result</th>
                    <th className="px-4 py-3 text-right">Confidence</th>
                    <th className="px-4 py-3">Source</th>
                    <th className="px-5 py-3 text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF2EE]">
                  {(stats?.recentInspections ?? []).map((rec) => {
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
                              className="h-9 w-12 shrink-0 rounded border border-[#E0E7E2] object-cover"
                            />
                            <div className="min-w-0">
                              <p className="truncate font-medium text-[#111C15]">
                                {rec.produceName}
                              </p>
                              <p className="truncate text-xs text-[#64756B]">
                                {rec.category} · {rec.imageName}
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
                        <td className="px-5 py-3 text-right font-mono text-xs tabular-nums text-[#52635A] whitespace-nowrap">
                          {new Date(rec.createdAt).toLocaleDateString()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
