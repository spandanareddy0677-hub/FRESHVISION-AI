import { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  ScanLine,
  History,
  FileBarChart2,
  Cpu,
  Menu,
  X,
  BarChart3,
  Home,
} from 'lucide-react';
import type {
  DashboardStats,
  EngineHealth,
  FreshnessStatus,
  InspectionRecord,
  SampleImageItem,
} from './types';
import { DashboardView } from './components/DashboardView';
import { InspectView } from './components/InspectView';
import { HistoryView } from './components/HistoryView';
import { ReportsView } from './components/ReportsView';
import { ModelSetupView } from './components/ModelSetupView';
import { AnalyticsView } from './components/AnalyticsView';
import { InspectionModal } from './components/InspectionModal';
import { FreshVisionLogo } from './components/FreshVisionLogo';
import { LoadingScreen } from './components/LoadingScreen';
import {
  WelcomePage,
  type WorkspaceDestination,
} from './components/WelcomePage';

type AppStage = 'loading' | 'welcome' | 'dashboard';
type NavTab =
  | 'dashboard'
  | 'inspect'
  | 'analytics'
  | 'history'
  | 'reports'
  | 'model';

const SIDEBAR_ITEMS: Array<{
  id: NavTab;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'inspect', label: 'AI Detection', icon: ScanLine },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'history', label: 'History', icon: History },
  { id: 'reports', label: 'Reports', icon: FileBarChart2 },
  { id: 'model', label: 'About & Model', icon: Cpu },
];

const TOP_NAV_ITEMS: Array<{
  id: 'home' | WorkspaceDestination;
  label: string;
}> = [
  { id: 'home', label: 'Home' },
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'inspect', label: 'AI Detection' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'model', label: 'About' },
];

export default function App() {
  const [stage, setStage] = useState<AppStage>('loading');
  const [loadingExiting, setLoadingExiting] = useState(false);
  const [welcomeExiting, setWelcomeExiting] = useState(false);
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [inspectInitialMode, setInspectInitialMode] = useState<
    'upload' | 'camera'
  >('upload');
  const [inspectInitialSampleId, setInspectInitialSampleId] = useState<
    string | null
  >(null);

  const [health, setHealth] = useState<EngineHealth | null>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [records, setRecords] = useState<InspectionRecord[]>([]);
  const [samples, setSamples] = useState<SampleImageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [globalError, setGlobalError] = useState<string>('');
  const [selectedRecord, setSelectedRecord] =
    useState<InspectionRecord | null>(null);

  const refreshAll = useCallback(async () => {
    setGlobalError('');
    try {
      const [statsRes, historyRes, samplesRes, healthRes] = await Promise.all([
        fetch('/api/stats'),
        fetch('/api/inspections?limit=200'),
        fetch('/api/samples'),
        fetch('/api/health'),
      ]);

      if (statsRes.ok) {
        const sData = (await statsRes.json()) as DashboardStats;
        setStats(sData);
      }
      if (historyRes.ok) {
        const hData = (await historyRes.json()) as {
          inspections?: InspectionRecord[];
        };
        setRecords(hData.inspections ?? []);
      }
      if (samplesRes.ok) {
        const spData = (await samplesRes.json()) as {
          samples?: SampleImageItem[];
        };
        setSamples(spData.samples ?? []);
      }
      if (healthRes.ok) {
        const hlData = (await healthRes.json()) as EngineHealth;
        setHealth(hlData);
      }
    } catch {
      setGlobalError(
        'Could not reach the FreshVision AI backend server. Please refresh the page.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  useEffect(() => {
    if (stage !== 'loading') return;
    const exitTimer = window.setTimeout(() => {
      setLoadingExiting(true);
    }, 2050);
    const doneTimer = window.setTimeout(() => {
      setStage('welcome');
      setLoadingExiting(false);
    }, 2480);
    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, [stage]);

  const handleExplore = useCallback(
    (destination: WorkspaceDestination = 'dashboard') => {
      if (welcomeExiting) return;
      setWelcomeExiting(true);
      window.setTimeout(() => {
        if (destination === 'inspect') {
          setInspectInitialMode('upload');
          setInspectInitialSampleId(null);
        }
        setActiveTab(destination);
        setStage('dashboard');
        setWelcomeExiting(false);
        window.scrollTo({ top: 0, behavior: 'auto' });
      }, 240);
    },
    [welcomeExiting]
  );

  const handleReturnHome = useCallback(() => {
    setMobileMenuOpen(false);
    setStage('welcome');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleGoInspect = (
    mode: 'upload' | 'camera' = 'upload',
    sampleId?: string
  ) => {
    setInspectInitialMode(mode);
    setInspectInitialSampleId(sampleId ?? null);
    setActiveTab('inspect');
    setMobileMenuOpen(false);
  };

  const handleInspectionSaved = useCallback(() => {
    void refreshAll();
  }, [refreshAll]);

  const handleDeleteRecord = useCallback(
    async (id: number) => {
      const res = await fetch(`/api/inspections/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        setGlobalError('Unable to delete inspection record.');
        return;
      }
      await refreshAll();
    },
    [refreshAll]
  );

  const handleExportCsv = useCallback(
    (status: FreshnessStatus | 'All' = 'All', search = '') => {
      const params = new URLSearchParams();
      if (status !== 'All') params.set('status', status);
      if (search.trim()) params.set('q', search.trim());
      const query = params.toString();
      window.location.href = `/api/export/csv${query ? `?${query}` : ''}`;
    },
    []
  );

  if (stage === 'loading') {
    return <LoadingScreen exiting={loadingExiting} />;
  }

  if (stage === 'welcome') {
    return (
      <WelcomePage exiting={welcomeExiting} onExplore={handleExplore} />
    );
  }

  return (
    <div className="fv-fade-in flex min-h-screen bg-[#F6F8F6] text-[#111C15]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-60 lg:shrink-0 lg:flex-col border-r border-[#DCE4DE] bg-white">
        <button
          type="button"
          onClick={handleReturnHome}
          className="flex h-16 items-center gap-2.5 border-b border-[#E6EDE8] px-6 text-left transition-colors hover:bg-[#F8FAF8] cursor-pointer"
          title="Return to Welcome Page"
        >
          <FreshVisionLogo size="sm" />
          <span className="font-display text-base font-bold tracking-tight text-[#111C15] whitespace-nowrap">
            FreshVision AI
          </span>
        </button>

        <nav className="flex-1 space-y-1 p-4" aria-label="Workspace navigation">
          <button
            type="button"
            onClick={handleReturnHome}
            className="flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium text-[#4D6155] transition-colors hover:bg-[#F3F7F4] hover:text-[#111C15] whitespace-nowrap cursor-pointer"
          >
            <Home className="h-4 w-4 shrink-0" />
            <span>Home</span>
          </button>

          <div className="my-2 border-t border-[#EDF2EE]" />

          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'inspect') {
                    setInspectInitialMode('upload');
                    setInspectInitialSampleId(null);
                  }
                  setActiveTab(item.id);
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#EAF3EC] text-[#14532D]'
                    : 'text-[#4D6155] hover:bg-[#F3F7F4] hover:text-[#111C15]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[#E6EDE8] p-5 text-xs text-[#64756B] space-y-1">
          <p className="font-medium text-[#213328]">Quality Inspection Lab</p>
          <p>
            SQLite · {stats?.totalInspections ?? 0} saved record
            {stats?.totalInspections === 1 ? '' : 's'}
          </p>
        </div>
      </aside>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative flex h-full w-64 flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-[#E6EDE8] px-5">
              <div className="flex items-center gap-2">
                <FreshVisionLogo size="sm" />
                <span className="font-display text-base font-bold text-[#111C15]">
                  FreshVision AI
                </span>
              </div>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1.5 text-[#52635A] hover:bg-[#F1F5F2]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-4">
              <button
                type="button"
                onClick={handleReturnHome}
                className="flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium text-[#4D6155] transition-colors hover:bg-[#F3F7F4]"
              >
                <Home className="h-4 w-4 shrink-0" />
                <span>Home</span>
              </button>
              <div className="my-2 border-t border-[#EDF2EE]" />
              {SIDEBAR_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.id === 'inspect') {
                        setInspectInitialMode('upload');
                        setInspectInitialSampleId(null);
                      }
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[#EAF3EC] text-[#14532D]'
                        : 'text-[#4D6155] hover:bg-[#F3F7F4]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main content area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Smart Top Navigation Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-6 border-b border-[#DCE4DE] bg-white/95 px-4 backdrop-blur-md sm:px-8">
          <div className="flex items-center gap-3 min-w-0 lg:hidden">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-2 text-[#4D6155] hover:bg-[#F3F7F4]"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={handleReturnHome}
              className="font-display text-sm font-bold text-[#111C15] whitespace-nowrap"
            >
              FreshVision AI
            </button>
          </div>

          <nav
            aria-label="Top navigation"
            className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#4D6155]"
          >
            {TOP_NAV_ITEMS.map((item) => {
              const isActive = item.id !== 'home' && activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 'home') {
                      handleReturnHome();
                    } else {
                      if (item.id === 'inspect') {
                        setInspectInitialMode('upload');
                        setInspectInitialSampleId(null);
                      }
                      setActiveTab(item.id);
                    }
                  }}
                  className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'font-semibold text-[#166534]'
                      : 'hover:text-[#111C15]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      className="absolute inset-x-0 -bottom-[19px] h-[2px] rounded-full bg-[#166534]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => handleGoInspect('upload')}
            className="fv-btn-gradient inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white transition-transform duration-150 hover:-translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            New Inspection
          </button>
        </header>

        {/* Scrollable view body */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-8 sm:py-8">
          {globalError && (
            <div
              role="alert"
              className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-[#991B1B]"
            >
              {globalError}
            </div>
          )}

          <div key={activeTab} className="fv-fade-in">
            {activeTab === 'dashboard' && (
              <DashboardView
                stats={stats}
                loading={loading}
                samples={samples}
                onGoInspect={handleGoInspect}
                onGoHistory={() => setActiveTab('history')}
                onSelectRecord={setSelectedRecord}
                onExportCsv={() => handleExportCsv('All', '')}
              />
            )}

            {activeTab === 'inspect' && (
              <InspectView
                samples={samples}
                initialMode={inspectInitialMode}
                initialSampleId={inspectInitialSampleId}
                onInitialConsumed={() => setInspectInitialSampleId(null)}
                onInspectionSaved={handleInspectionSaved}
              />
            )}

            {activeTab === 'analytics' && (
              <AnalyticsView
                stats={stats}
                records={records}
                loading={loading}
                onGoInspect={() => handleGoInspect('upload')}
              />
            )}

            {activeTab === 'history' && (
              <HistoryView
                records={records}
                loading={loading}
                onSelectRecord={setSelectedRecord}
                onExportCsv={handleExportCsv}
                onGoInspect={() => handleGoInspect('upload')}
              />
            )}

            {activeTab === 'reports' && (
              <ReportsView
                records={records}
                onExportCsv={handleExportCsv}
                onSelectRecord={setSelectedRecord}
              />
            )}

            {activeTab === 'model' && <ModelSetupView health={health} />}
          </div>
        </main>
      </div>

      {/* Record details & Grad-CAM modal */}
      <InspectionModal
        record={selectedRecord}
        onClose={() => setSelectedRecord(null)}
        onDelete={handleDeleteRecord}
      />
    </div>
  );
}
