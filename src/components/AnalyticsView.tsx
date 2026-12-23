import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { ArrowRight } from 'lucide-react';
import type { DashboardStats, InspectionRecord } from '../types';

interface AnalyticsViewProps {
  stats: DashboardStats | null;
  records: InspectionRecord[];
  loading: boolean;
  onGoInspect: () => void;
}

const FRESH_COLOR = '#15803D';
const ROTTEN_COLOR = '#B91C1C';
const SOURCE_COLORS = ['#166534', '#22C55E', '#64748B'];

export function AnalyticsView({
  stats,
  records,
  loading,
  onGoInspect,
}: AnalyticsViewProps) {
  if (loading && !stats) {
    return (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-72 rounded-xl border border-[#DCE4DE] bg-white animate-pulse"
          />
        ))}
      </div>
    );
  }

  const total = stats?.totalInspections ?? 0;

  // Source breakdown computed strictly from persisted SQLite records
  const sourceCounts = records.reduce(
    (acc, rec) => {
      acc[rec.source] = (acc[rec.source] ?? 0) + 1;
      return acc;
    },
    { upload: 0, camera: 0, sample: 0 } as Record<string, number>
  );

  const sourceData = [
    { name: 'File Upload', value: sourceCounts.upload },
    { name: 'Live Camera', value: sourceCounts.camera },
    { name: 'Studio Samples', value: sourceCounts.sample },
  ].filter((d) => d.value > 0);

  // Confidence histogram computed from real prediction confidence scores
  const confBuckets = [
    { range: '50–70%', count: 0 },
    { range: '70–85%', count: 0 },
    { range: '85–95%', count: 0 },
    { range: '95–100%', count: 0 },
  ];
  for (const r of records) {
    if (r.confidence < 70) confBuckets[0].count++;
    else if (r.confidence < 85) confBuckets[1].count++;
    else if (r.confidence < 95) confBuckets[2].count++;
    else confBuckets[3].count++;
  }

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-[#111C15]">
          Analytics
        </h1>
        <p className="text-sm text-[#52635A]">
          Longitudinal freshness trends, model confidence distribution, and capture sources derived from your saved SQLite records.
        </p>
      </div>

      {total === 0 ? (
        <section className="rounded-xl border border-[#DCE4DE] bg-white p-10 text-center">
          <h2 className="text-lg font-semibold text-[#111C15]">
            No analytics data yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#52635A]">
            Analyze fruit or vegetable images through upload or live camera to populate real freshness trends and confidence distributions.
          </p>
          <button
            type="button"
            onClick={onGoInspect}
            className="fv-btn-gradient mt-5 inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-xs font-semibold text-white cursor-pointer"
          >
            Start AI Detection
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Daily Trend AreaChart */}
          <section className="rounded-xl border border-[#DCE4DE] bg-white p-5 lg:col-span-7">
            <div className="flex items-baseline justify-between">
              <h2 className="text-sm font-semibold text-[#111C15]">
                Daily Fresh vs Rotten Trend
              </h2>
              <span className="text-xs text-[#64756B]">Last 14 active days</span>
            </div>
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={stats?.dailyTrend ?? []}
                  margin={{ top: 8, right: 12, left: -16, bottom: 4 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#EDF2EE"
                  />
                  <XAxis
                    dataKey="date"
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
                  <Area
                    type="monotone"
                    dataKey="fresh"
                    name="Fresh"
                    stroke={FRESH_COLOR}
                    fill="#DCFCE7"
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="rotten"
                    name="Rotten"
                    stroke={ROTTEN_COLOR}
                    fill="#FEE2E2"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Source Distribution PieChart */}
          <section className="flex flex-col rounded-xl border border-[#DCE4DE] bg-white p-5 lg:col-span-5">
            <div className="flex items-baseline justify-between">
              <h2 className="text-sm font-semibold text-[#111C15]">
                Capture Source Breakdown
              </h2>
              <span className="font-mono text-xs tabular-nums text-[#64756B]">
                {total} total
              </span>
            </div>
            <div className="mt-4 h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={sourceData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={80}
                    paddingAngle={2}
                    stroke="none"
                  >
                    {sourceData.map((entry, idx) => (
                      <Cell
                        key={entry.name}
                        fill={SOURCE_COLORS[idx % SOURCE_COLORS.length]}
                      />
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
            <div className="mt-2 flex flex-wrap items-center justify-center gap-4 border-t border-[#EDF2EE] pt-3 text-xs">
              {sourceData.map((entry, idx) => (
                <div
                  key={entry.name}
                  className="flex items-center gap-1.5 text-[#213328]"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-sm"
                    style={{
                      backgroundColor:
                        SOURCE_COLORS[idx % SOURCE_COLORS.length],
                    }}
                  />
                  <span>{entry.name}</span>
                  <span className="font-mono font-semibold tabular-nums">
                    {entry.value}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Confidence Distribution */}
          <section className="rounded-xl border border-[#DCE4DE] bg-white p-5 lg:col-span-6">
            <h2 className="text-sm font-semibold text-[#111C15]">
              Prediction Confidence Distribution
            </h2>
            <div className="mt-4 h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={confBuckets}
                  margin={{ top: 8, right: 12, left: -16, bottom: 4 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#EDF2EE"
                  />
                  <XAxis
                    dataKey="range"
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
                    dataKey="count"
                    name="Inspections"
                    fill="#166534"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Produce Type Fresh vs Rotten */}
          <section className="rounded-xl border border-[#DCE4DE] bg-white p-5 lg:col-span-6">
            <h2 className="text-sm font-semibold text-[#111C15]">
              Quality Ratio by Produce
            </h2>
            <div className="mt-4 h-60 w-full">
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
      )}
    </div>
  );
}
