import fs from 'node:fs';
import path from 'node:path';
import initSqlJs, { type Database } from 'sql.js';
import type {
  AttentionRegion,
  CaptureSource,
  DashboardStats,
  FreshnessStatus,
  InspectionRecord,
} from '../src/types';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'freshvision.sqlite');

let dbInstance: Database | null = null;
let initPromise: Promise<Database> | null = null;

function persistDatabase(db: Database): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const binary = db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(binary));
}

export async function getDatabase(): Promise<Database> {
  if (dbInstance) {
    return dbInstance;
  }
  if (!initPromise) {
    initPromise = (async () => {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const SQL = await initSqlJs();
      let db: Database;
      if (fs.existsSync(DB_PATH)) {
        const fileBuffer = fs.readFileSync(DB_PATH);
        db = new SQL.Database(fileBuffer);
      } else {
        db = new SQL.Database();
      }
      db.run(`
        CREATE TABLE IF NOT EXISTS inspections (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          image_name TEXT NOT NULL,
          produce_name TEXT NOT NULL,
          category TEXT NOT NULL,
          freshness_status TEXT NOT NULL CHECK(freshness_status IN ('Fresh', 'Rotten')),
          confidence REAL NOT NULL,
          visual_summary TEXT NOT NULL,
          defect_indicators TEXT NOT NULL,
          estimated_shelf_life TEXT NOT NULL,
          storage_recommendation TEXT NOT NULL,
          attention_regions TEXT NOT NULL,
          model_engine TEXT NOT NULL,
          source TEXT NOT NULL DEFAULT 'upload',
          image_data_url TEXT NOT NULL,
          created_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_inspections_created_at ON inspections(created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_inspections_status ON inspections(freshness_status);
      `);
      persistDatabase(db);
      dbInstance = db;
      return db;
    })();
  }
  return initPromise;
}

function safeJsonParse<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string') return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function rowToRecord(row: Record<string, unknown>): InspectionRecord {
  return {
    id: Number(row.id),
    imageName: String(row.image_name ?? ''),
    produceName: String(row.produce_name ?? ''),
    category: String(row.category ?? 'Produce'),
    freshnessStatus: row.freshness_status === 'Rotten' ? 'Rotten' : 'Fresh',
    confidence: Number(row.confidence ?? 0),
    visualSummary: String(row.visual_summary ?? ''),
    defectIndicators: safeJsonParse<string[]>(row.defect_indicators, []),
    estimatedShelfLife: String(row.estimated_shelf_life ?? ''),
    storageRecommendation: String(row.storage_recommendation ?? ''),
    attentionRegions: safeJsonParse<AttentionRegion[]>(row.attention_regions, []),
    modelEngine: String(row.model_engine ?? ''),
    source:
      row.source === 'camera' || row.source === 'sample' ? row.source : 'upload',
    imageDataUrl: String(row.image_data_url ?? ''),
    createdAt: String(row.created_at ?? ''),
  };
}

function queryAll(
  db: Database,
  sql: string,
  params: Array<string | number | null> = []
): Record<string, unknown>[] {
  const stmt = db.prepare(sql);
  try {
    if (params.length > 0) {
      stmt.bind(params);
    }
    const rows: Record<string, unknown>[] = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject() as Record<string, unknown>);
    }
    return rows;
  } finally {
    stmt.free();
  }
}

export interface InsertInspectionInput {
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
}

export async function insertInspection(
  input: InsertInspectionInput
): Promise<InspectionRecord> {
  const db = await getDatabase();
  const createdAt = new Date().toISOString();

  const stmt = db.prepare(`
    INSERT INTO inspections (
      image_name,
      produce_name,
      category,
      freshness_status,
      confidence,
      visual_summary,
      defect_indicators,
      estimated_shelf_life,
      storage_recommendation,
      attention_regions,
      model_engine,
      source,
      image_data_url,
      created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  try {
    stmt.run([
      input.imageName,
      input.produceName,
      input.category,
      input.freshnessStatus,
      Math.round(input.confidence * 10) / 10,
      input.visualSummary,
      JSON.stringify(input.defectIndicators),
      input.estimatedShelfLife,
      input.storageRecommendation,
      JSON.stringify(input.attentionRegions),
      input.modelEngine,
      input.source,
      input.imageDataUrl,
      createdAt,
    ]);
  } finally {
    stmt.free();
  }

  const lastIdRow = queryAll(db, 'SELECT last_insert_rowid() AS id');
  const insertedId = Number(lastIdRow[0]?.id ?? 0);
  persistDatabase(db);

  const created = await getInspectionById(insertedId);
  if (!created) {
    throw new Error('Failed to retrieve newly saved inspection record.');
  }
  return created;
}

export async function listInspections(options?: {
  status?: FreshnessStatus | 'All';
  search?: string;
  limit?: number;
}): Promise<InspectionRecord[]> {
  const db = await getDatabase();
  const clauses: string[] = [];
  const params: Array<string | number> = [];

  if (options?.status === 'Fresh' || options?.status === 'Rotten') {
    clauses.push('freshness_status = ?');
    params.push(options.status);
  }

  if (options?.search && options.search.trim().length > 0) {
    const pattern = `%${options.search.trim()}%`;
    clauses.push(
      '(produce_name LIKE ? OR image_name LIKE ? OR category LIKE ? OR visual_summary LIKE ?)'
    );
    params.push(pattern, pattern, pattern, pattern);
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const limit = Math.min(Math.max(Number(options?.limit ?? 200), 1), 500);
  params.push(limit);

  const rows = queryAll(
    db,
    `SELECT * FROM inspections ${whereSql} ORDER BY datetime(created_at) DESC, id DESC LIMIT ?`,
    params
  );

  return rows.map(rowToRecord);
}

export async function getInspectionById(
  id: number
): Promise<InspectionRecord | null> {
  if (!Number.isInteger(id) || id <= 0) return null;
  const db = await getDatabase();
  const rows = queryAll(db, 'SELECT * FROM inspections WHERE id = ? LIMIT 1', [
    id,
  ]);
  return rows.length > 0 ? rowToRecord(rows[0]) : null;
}

export async function deleteInspection(id: number): Promise<boolean> {
  if (!Number.isInteger(id) || id <= 0) return false;
  const db = await getDatabase();
  const existing = await getInspectionById(id);
  if (!existing) return false;

  const stmt = db.prepare('DELETE FROM inspections WHERE id = ?');
  try {
    stmt.run([id]);
  } finally {
    stmt.free();
  }
  persistDatabase(db);
  return true;
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const db = await getDatabase();

  const summaryRows = queryAll(
    db,
    `
    SELECT
      COUNT(*) AS total,
      SUM(CASE WHEN freshness_status = 'Fresh' THEN 1 ELSE 0 END) AS fresh_count,
      SUM(CASE WHEN freshness_status = 'Rotten' THEN 1 ELSE 0 END) AS rotten_count,
      AVG(confidence) AS avg_confidence
    FROM inspections
    `
  );

  const totalInspections = Number(summaryRows[0]?.total ?? 0);
  const freshCount = Number(summaryRows[0]?.fresh_count ?? 0);
  const rottenCount = Number(summaryRows[0]?.rotten_count ?? 0);
  const avgConfidence =
    totalInspections > 0
      ? Math.round(Number(summaryRows[0]?.avg_confidence ?? 0) * 10) / 10
      : 0;
  const freshRate =
    totalInspections > 0
      ? Math.round((freshCount / totalInspections) * 1000) / 10
      : 0;

  const produceRows = queryAll(
    db,
    `
    SELECT
      produce_name,
      SUM(CASE WHEN freshness_status = 'Fresh' THEN 1 ELSE 0 END) AS fresh,
      SUM(CASE WHEN freshness_status = 'Rotten' THEN 1 ELSE 0 END) AS rotten,
      COUNT(*) AS total
    FROM inspections
    GROUP BY produce_name
    ORDER BY total DESC, produce_name ASC
    LIMIT 8
    `
  );

  const trendRows = queryAll(
    db,
    `
    SELECT
      substr(created_at, 1, 10) AS date_day,
      SUM(CASE WHEN freshness_status = 'Fresh' THEN 1 ELSE 0 END) AS fresh,
      SUM(CASE WHEN freshness_status = 'Rotten' THEN 1 ELSE 0 END) AS rotten,
      COUNT(*) AS total
    FROM inspections
    GROUP BY substr(created_at, 1, 10)
    ORDER BY date_day ASC
    LIMIT 14
    `
  );

  const recentRows = queryAll(
    db,
    `SELECT * FROM inspections ORDER BY datetime(created_at) DESC, id DESC LIMIT 6`
  );

  return {
    totalInspections,
    freshCount,
    rottenCount,
    freshRate,
    avgConfidence,
    produceBreakdown: produceRows.map((row) => ({
      produceName: String(row.produce_name ?? ''),
      fresh: Number(row.fresh ?? 0),
      rotten: Number(row.rotten ?? 0),
      total: Number(row.total ?? 0),
    })),
    dailyTrend: trendRows.map((row) => ({
      date: String(row.date_day ?? ''),
      fresh: Number(row.fresh ?? 0),
      rotten: Number(row.rotten ?? 0),
      total: Number(row.total ?? 0),
    })),
    recentInspections: recentRows.map(rowToRecord),
  };
}

function escapeCsvCell(value: string | number): string {
  const raw = String(value);
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  const escaped = neutralized.replace(/"/g, '""');
  return `"${escaped}"`;
}

export async function exportInspectionsCsv(options?: {
  status?: FreshnessStatus | 'All';
  search?: string;
}): Promise<string> {
  const records = await listInspections({
    status: options?.status,
    search: options?.search,
    limit: 500,
  });

  const headers = [
    'ID',
    'Image Name',
    'Produce Type',
    'Category',
    'Freshness Status',
    'Confidence (%)',
    'Source',
    'Estimated Shelf Life',
    'Model Engine',
    'Inspection Date',
    'Visual Summary',
    'Detected Indicators',
  ];

  const lines = [headers.map(escapeCsvCell).join(',')];

  for (const r of records) {
    lines.push(
      [
        r.id,
        r.imageName,
        r.produceName,
        r.category,
        r.freshnessStatus,
        r.confidence.toFixed(1),
        r.source,
        r.estimatedShelfLife,
        r.modelEngine,
        r.createdAt,
        r.visualSummary,
        r.defectIndicators.join('; '),
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  return lines.join('\r\n');
}
