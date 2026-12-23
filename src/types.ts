export type FreshnessStatus = 'Fresh' | 'Rotten';

export type CaptureSource = 'upload' | 'camera' | 'sample';

export interface AttentionRegion {
  /** Normalized horizontal center in [0, 1] */
  x: number;
  /** Normalized vertical center in [0, 1] */
  y: number;
  /** Normalized Gaussian radius in [0.05, 0.35] */
  radius: number;
  /** Relative activation strength in [0.2, 1.0] */
  weight: number;
  /** Plain-language explanation of what drew attention here */
  label: string;
  /** Whether the region signals spoilage or freshness */
  kind: 'fresh_signal' | 'defect_signal';
}

export interface InspectionRecord {
  id: number;
  imageName: string;
  produceName: string;
  category: string;
  freshnessStatus: FreshnessStatus;
  confidence: number;
  visualSummary: string;
  defectIndicators: string[];
  estimatedShelfLife: string;
  storageRecommendation: string;
  attentionRegions: AttentionRegion[];
  modelEngine: string;
  source: CaptureSource;
  imageDataUrl: string;
  createdAt: string;
}

export interface AnalysisResponse {
  inspection: InspectionRecord;
  modeNote: string;
}

export interface DashboardStats {
  totalInspections: number;
  freshCount: number;
  rottenCount: number;
  freshRate: number;
  avgConfidence: number;
  produceBreakdown: Array<{
    produceName: string;
    fresh: number;
    rotten: number;
    total: number;
  }>;
  dailyTrend: Array<{
    date: string;
    fresh: number;
    rotten: number;
    total: number;
  }>;
  recentInspections: InspectionRecord[];
}

export interface SampleImageItem {
  id: string;
  fileName: string;
  title: string;
  expectedHint: string;
  imageUrl: string;
}

export interface EngineHealth {
  ok: boolean;
  geminiConfigured: boolean;
  activeEngine: string;
  database: string;
  referenceModel: string;
}
