import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  deleteInspection,
  exportInspectionsCsv,
  getDashboardStats,
  getDatabase,
  getInspectionById,
  insertInspection,
  listInspections,
} from './server/db';
import { analyzeProduceImage } from './server/gemini';
import type { CaptureSource, FreshnessStatus, SampleImageItem } from './src/types';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SAMPLES: SampleImageItem[] = [
  {
    id: 'fresh-apple',
    fileName: 'sample_fresh_apple_1797952380697.jpg',
    title: 'Honeycrisp Apple',
    expectedHint: 'Fresh sample',
    imageUrl: '/src/assets/images/sample_fresh_apple_1797952380697.jpg',
  },
  {
    id: 'rotten-apple',
    fileName: 'sample_rotten_apple_1797952378894.jpg',
    title: 'Bruised Apple',
    expectedHint: 'Rotten sample',
    imageUrl: '/src/assets/images/sample_rotten_apple_1797952378894.jpg',
  },
  {
    id: 'fresh-banana',
    fileName: 'sample_fresh_banana_1797952379105.jpg',
    title: 'Yellow Banana Bunch',
    expectedHint: 'Fresh sample',
    imageUrl: '/src/assets/images/sample_fresh_banana_1797952379105.jpg',
  },
  {
    id: 'rotten-tomato',
    fileName: 'sample_rotten_tomato_1797952380676.jpg',
    title: 'Moldy Tomato',
    expectedHint: 'Rotten sample',
    imageUrl: '/src/assets/images/sample_rotten_tomato_1797952380676.jpg',
  },
  {
    id: 'fresh-broccoli',
    fileName: 'sample_fresh_broccoli_1797952382048.jpg',
    title: 'Broccoli Crown',
    expectedHint: 'Fresh sample',
    imageUrl: '/src/assets/images/sample_fresh_broccoli_1797952382048.jpg',
  },
];

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB

function detectValidImageMime(
  buffer: Buffer
): 'image/jpeg' | 'image/png' | null {
  if (buffer.length < 12) return null;
  // JPEG signature: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  // PNG signature: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }
  return null;
}

function sanitizeImageFileName(raw: unknown): string {
  const base = path.basename(String(raw ?? 'produce_capture.jpg'));
  const cleaned = base.replace(/[^\w.\- ]+/g, '_').trim();
  if (!cleaned) return 'produce_capture.jpg';
  return cleaned.slice(0, 120);
}

function parseDataUrl(
  dataUrl: string
): { base64: string; declaredMime: string } | null {
  const match = /^data:(image\/(?:jpeg|jpg|png));base64,([A-Za-z0-9+/=]+)$/i.exec(
    dataUrl.trim()
  );
  if (!match) return null;
  return { declaredMime: match[1].toLowerCase(), base64: match[2] };
}

function parseStatusFilter(raw: unknown): FreshnessStatus | 'All' {
  if (raw === 'Fresh' || raw === 'Rotten') return raw;
  return 'All';
}

function resolveAssetsDir(): string {
  const distAssets = path.resolve(__dirname, 'dist', 'src', 'assets', 'images');
  if (fs.existsSync(distAssets)) return distAssets;
  return path.resolve(__dirname, 'src', 'assets', 'images');
}

async function createServer() {
  await getDatabase();

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16mb' }));

  // Basic security headers (avoid X-Frame-Options so AI Studio iframe works)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      activeEngine: 'Gemini Vision (gemini-helium)',
      database: 'SQLite (data/freshvision.sqlite)',
      referenceModel: 'EfficientNet-B0 (PyTorch Grad-CAM reference included)',
    });
  });

  app.get('/api/samples', (_req: Request, res: Response) => {
    res.json({ samples: SAMPLES });
  });

  app.get('/api/stats', async (_req: Request, res: Response) => {
    try {
      const stats = await getDashboardStats();
      res.json(stats);
    } catch (error) {
      res.status(500).json({
        error:
          error instanceof Error
            ? error.message
            : 'Unable to load dashboard statistics.',
      });
    }
  });

  app.get('/api/inspections', async (req: Request, res: Response) => {
    try {
      const status = parseStatusFilter(req.query.status);
      const search = typeof req.query.q === 'string' ? req.query.q : '';
      const limit = Number(req.query.limit ?? 200);
      const inspections = await listInspections({ status, search, limit });
      res.json({ inspections });
    } catch (error) {
      res.status(500).json({
        error:
          error instanceof Error
            ? error.message
            : 'Unable to load inspection history.',
      });
    }
  });

  app.get('/api/inspections/:id', async (req: Request, res: Response) => {
    try {
      const id = Number(req.params.id);
      const record = await getInspectionById(id);
      if (!record) {
        res.status(404).json({ error: 'Inspection record not found.' });
        return;
      }
      res.json({ inspection: record });
    } catch (error) {
      res.status(500).json({
        error:
          error instanceof Error
            ? error.message
            : 'Unable to retrieve inspection record.',
      });
    }
  });

  app.delete('/api/inspections/:id', async (req: Request, res: Response) => {
    try {
      const id = Number(req.params.id);
      const deleted = await deleteInspection(id);
      if (!deleted) {
        res.status(404).json({ error: 'Inspection record not found.' });
        return;
      }
      res.json({ deleted: true, id });
    } catch (error) {
      res.status(500).json({
        error:
          error instanceof Error
            ? error.message
            : 'Unable to delete inspection record.',
      });
    }
  });

  app.post('/api/analyze', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        imageDataUrl?: unknown;
        sampleId?: unknown;
        imageName?: unknown;
        source?: unknown;
      };

      const source: CaptureSource =
        body.source === 'camera' || body.source === 'sample'
          ? body.source
          : 'upload';

      let base64 = '';
      let imageName = sanitizeImageFileName(body.imageName);
      let imageBuffer: Buffer;
      let storedDataUrl = '';

      if (typeof body.sampleId === 'string' && body.sampleId.trim().length > 0) {
        const sample = SAMPLES.find((s) => s.id === body.sampleId);
        if (!sample) {
          res.status(400).json({ error: 'Unknown sample image identifier.' });
          return;
        }
        const assetsDir = resolveAssetsDir();
        const resolved = path.resolve(assetsDir, sample.fileName);
        if (!resolved.startsWith(assetsDir + path.sep)) {
          res.status(400).json({ error: 'Invalid sample path.' });
          return;
        }
        if (!fs.existsSync(resolved)) {
          res.status(404).json({ error: 'Sample image file not found.' });
          return;
        }
        imageBuffer = fs.readFileSync(resolved);
        base64 = imageBuffer.toString('base64');
        imageName = sample.fileName;
      } else {
        if (typeof body.imageDataUrl !== 'string') {
          res.status(400).json({
            error:
              'Please upload a valid JPG, JPEG, or PNG image or capture one with the camera.',
          });
          return;
        }
        const parsed = parseDataUrl(body.imageDataUrl);
        if (!parsed) {
          res.status(400).json({
            error:
              'Unsupported image format. Only JPG, JPEG, and PNG images are accepted.',
          });
          return;
        }
        base64 = parsed.base64;
        imageBuffer = Buffer.from(base64, 'base64');
      }

      if (imageBuffer.length === 0) {
        res.status(400).json({ error: 'The uploaded image file is empty.' });
        return;
      }
      if (imageBuffer.length > MAX_IMAGE_BYTES) {
        res.status(413).json({
          error: 'Image exceeds the 10 MB limit. Please upload a smaller image.',
        });
        return;
      }

      const detectedMime = detectValidImageMime(imageBuffer);
      if (!detectedMime) {
        res.status(400).json({
          error:
            'File content is not a valid JPG or PNG image. Please select an uncorrupted photo.',
        });
        return;
      }

      // If client already sends a compressed thumbnail data URL keep it; otherwise store the verified payload
      storedDataUrl = `data:${detectedMime};base64,${base64}`;

      const prediction = await analyzeProduceImage(base64, detectedMime);

      if (!prediction.isProduce) {
        res.status(422).json({
          error: prediction.nonProduceReason
            ? `No fruit or vegetable detected: ${prediction.nonProduceReason}`
            : 'No fruit or vegetable was detected in this image. Please capture or upload a clear photo of produce.',
          notProduce: true,
        });
        return;
      }

      const saved = await insertInspection({
        imageName,
        produceName: prediction.produceName,
        category: prediction.category,
        freshnessStatus: prediction.freshnessStatus,
        confidence: prediction.confidence,
        visualSummary: prediction.visualSummary,
        defectIndicators: prediction.defectIndicators,
        estimatedShelfLife: prediction.estimatedShelfLife,
        storageRecommendation: prediction.storageRecommendation,
        attentionRegions: prediction.attentionRegions,
        modelEngine: prediction.modelEngine,
        source,
        imageDataUrl: storedDataUrl,
      });

      res.status(201).json({
        inspection: saved,
        modeNote:
          'Classified live with Gemini Vision (gemini-helium). Grad-CAM saliency highlights combine image pixel gradients with model attention regions. Full PyTorch EfficientNet-B0 source code is available in Model & Setup.',
      });
    } catch (error) {
      console.error('Analysis error:', error);
      const message =
        error instanceof Error
          ? error.message
          : 'Unexpected error analyzing image.';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/export/csv', async (req: Request, res: Response) => {
    try {
      const status = parseStatusFilter(req.query.status);
      const search = typeof req.query.q === 'string' ? req.query.q : '';
      const csv = await exportInspectionsCsv({ status, search });
      const dateStamp = new Date().toISOString().slice(0, 10);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="freshvision-inspections-${dateStamp}.csv"`
      );
      res.send(csv);
    } catch (error) {
      res.status(500).json({
        error:
          error instanceof Error ? error.message : 'Unable to export CSV.',
      });
    }
  });

  // Expose read-only reference files from python_backend/ safely for Model & Setup view
  app.get('/api/reference-files', (_req: Request, res: Response) => {
    const refDir = path.resolve(__dirname, 'python_backend');
    if (!fs.existsSync(refDir)) {
      res.json({ files: [] });
      return;
    }
    const allowed = [
      'README.md',
      'requirements.txt',
      'app.py',
      'model.py',
      'gradcam.py',
      'database.py',
    ];
    const files = allowed
      .filter((name) => {
        const resolved = path.resolve(refDir, name);
        return (
          resolved.startsWith(refDir + path.sep) && fs.existsSync(resolved)
        );
      })
      .map((name) => {
        const resolved = path.resolve(refDir, name);
        return {
          name,
          content: fs.readFileSync(resolved, 'utf-8'),
        };
      });
    res.json({ files });
  });

  // Vite integration in development vs static serving in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT ?? 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`FreshVision AI server running on http://localhost:${port}`);
  });
}

createServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
