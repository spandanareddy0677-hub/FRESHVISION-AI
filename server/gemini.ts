import { GoogleGenAI } from '@google/genai';
import type { AttentionRegion, FreshnessStatus } from '../src/types';

export interface VisionPrediction {
  isProduce: boolean;
  nonProduceReason: string;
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
}

const ACTIVE_MODEL = 'gemini-helium';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim().length === 0) {
    throw new Error(
      'GEMINI_API_KEY is not configured on the server. Add your key in Settings > Secrets to enable live AI freshness classification.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const PREDICTION_SCHEMA = {
  type: 'object',
  properties: {
    isProduce: {
      type: 'boolean',
      description:
        'True if the image clearly depicts one or more fruits, vegetables, herbs, or edible plant produce items. False otherwise.',
    },
    nonProduceReason: {
      type: 'string',
      description:
        'If isProduce is false, concisely explain what is shown instead. Empty string when isProduce is true.',
    },
    produceName: {
      type: 'string',
      description:
        'Specific common name of the fruit or vegetable (e.g., "Red Apple", "Banana", "Tomato", "Broccoli", "Strawberry").',
    },
    category: {
      type: 'string',
      description:
        'Broad produce category (e.g., "Fruit", "Vegetable", "Berry", "Citrus", "Leafy Green", "Cruciferous", "Root Vegetable").',
    },
    freshnessStatus: {
      type: 'string',
      enum: ['Fresh', 'Rotten'],
      description:
        'Binary freshness verdict. Choose "Rotten" if significant browning, bruising, mold, soft decay, wrinkling/shriveling, dark lesions, oozing, or fungal growth is visible. Choose "Fresh" if firm, vibrant, unblemished, and suitable for sale/consumption.',
    },
    confidence: {
      type: 'number',
      description:
        'Calibrated prediction confidence percentage between 50.0 and 99.8.',
    },
    visualSummary: {
      type: 'string',
      description:
        'Concise 1-2 sentence objective inspection summary grounded in visible color, texture, skin integrity, stem condition, and spoilage signs.',
    },
    defectIndicators: {
      type: 'array',
      items: { type: 'string' },
      description:
        'Up to 4 short observations describing key visible indicators (defects if Rotten, positive quality traits if Fresh).',
    },
    estimatedShelfLife: {
      type: 'string',
      description:
        'Practical estimated remaining shelf life (e.g., "5–7 days refrigerated", "Expired — discard immediately").',
    },
    storageRecommendation: {
      type: 'string',
      description:
        'Actionable 1-sentence handling or storage recommendation for supermarket or supply-chain staff.',
    },
    attentionRegions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          x: {
            type: 'number',
            description:
              'Normalized horizontal center coordinate between 0.05 and 0.95 of the region driving the classification.',
          },
          y: {
            type: 'number',
            description:
              'Normalized vertical center coordinate between 0.05 and 0.95 of the region driving the classification.',
          },
          radius: {
            type: 'number',
            description:
              'Normalized Gaussian radius between 0.08 and 0.28 matching the visual feature size.',
          },
          weight: {
            type: 'number',
            description:
              'Relative importance score between 0.35 and 1.0.',
          },
          label: {
            type: 'string',
            description:
              'Short 2-5 word label explaining the feature at this coordinate (e.g., "Fungal mold patch", "Firm unblemished skin").',
          },
          kind: {
            type: 'string',
            enum: ['fresh_signal', 'defect_signal'],
            description:
              'Whether this region provides evidence of freshness or spoilage.',
          },
        },
        required: ['x', 'y', 'radius', 'weight', 'label', 'kind'],
      },
      description:
        '2 to 5 spatial attention regions centered directly on the produce surface regions (mold, lesions, bruises, stems, firm skin, vibrant florets) that drove the verdict. Used to weight the Grad-CAM saliency map.',
    },
  },
  required: [
    'isProduce',
    'nonProduceReason',
    'produceName',
    'category',
    'freshnessStatus',
    'confidence',
    'visualSummary',
    'defectIndicators',
    'estimatedShelfLife',
    'storageRecommendation',
    'attentionRegions',
  ],
};

function clamp(num: number, min: number, max: number): number {
  if (!Number.isFinite(num)) return (min + max) / 2;
  return Math.min(Math.max(num, min), max);
}

export async function analyzeProduceImage(
  base64Data: string,
  mimeType: 'image/jpeg' | 'image/png'
): Promise<VisionPrediction> {
  const ai = getAiClient();

  const systemInstruction = [
    'You are FreshVision AI, a strict agricultural food-quality computer vision inspector.',
    'Inspect the supplied image carefully and return a JSON object following the exact schema.',
    'First determine whether the image actually contains fruit, vegetables, or fresh edible produce.',
    'If it does not show produce (e.g., a person, car, document, screenshot, empty wall), set isProduce to false and explain briefly.',
    'Be conservative with food safety: any visible mold, fuzzy white/green/gray fungal growth, dark sunken necrotic spots, severe enzymatic browning, collapsed wrinkled skin, or liquid decay MUST be classified as "Rotten".',
    'Place attentionRegions accurately over the actual pixel coordinates of the produce features in the image frame (x=0 left to 1 right, y=0 top to 1 bottom), never randomly over empty background.',
  ].join(' ');

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: ACTIVE_MODEL,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: PREDICTION_SCHEMA,
        },
        input: [
          {
            type: 'image',
            mime_type: mimeType,
            data: base64Data,
          },
          {
            type: 'text',
            text: 'Inspect this image for produce identity, freshness classification (Fresh or Rotten), confidence percentage, quality indicators, and exact spatial attention regions for Grad-CAM explanation.',
          },
        ],
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        throw new Error('The AI vision service returned an empty response.');
      }

      const parsed = JSON.parse(rawText) as Partial<VisionPrediction>;
      const isProduce = Boolean(parsed.isProduce);

      const safeRegions: AttentionRegion[] = Array.isArray(
        parsed.attentionRegions
      )
        ? parsed.attentionRegions
            .slice(0, 6)
            .map((r) => ({
              x: clamp(Number(r?.x), 0.05, 0.95),
              y: clamp(Number(r?.y), 0.05, 0.95),
              radius: clamp(Number(r?.radius), 0.07, 0.3),
              weight: clamp(Number(r?.weight), 0.25, 1.0),
              label: String(r?.label ?? 'Visual feature').slice(0, 60),
              kind:
                r?.kind === 'defect_signal' ? 'defect_signal' : 'fresh_signal',
            }))
        : [];

      if (safeRegions.length === 0 && isProduce) {
        safeRegions.push({
          x: 0.5,
          y: 0.5,
          radius: 0.22,
          weight: 0.85,
          label: 'Primary produce surface',
          kind:
            parsed.freshnessStatus === 'Rotten'
              ? 'defect_signal'
              : 'fresh_signal',
        });
      }

      return {
        isProduce,
        nonProduceReason: String(parsed.nonProduceReason ?? '').slice(0, 240),
        produceName: String(parsed.produceName ?? 'Unknown Produce').slice(
          0,
          80
        ),
        category: String(parsed.category ?? 'Produce').slice(0, 60),
        freshnessStatus:
          parsed.freshnessStatus === 'Rotten' ? 'Rotten' : 'Fresh',
        confidence: clamp(Number(parsed.confidence ?? 85), 50, 99.8),
        visualSummary: String(
          parsed.visualSummary ??
            'Surface inspection completed based on color, firmness, and visual condition.'
        ).slice(0, 400),
        defectIndicators: Array.isArray(parsed.defectIndicators)
          ? parsed.defectIndicators
              .slice(0, 5)
              .map((s) => String(s).slice(0, 100))
          : [],
        estimatedShelfLife: String(
          parsed.estimatedShelfLife ?? 'Varies by storage temperature'
        ).slice(0, 120),
        storageRecommendation: String(
          parsed.storageRecommendation ??
            'Store according to standard cold-chain guidelines.'
        ).slice(0, 240),
        attentionRegions: safeRegions,
        modelEngine: 'Gemini Vision (gemini-helium)',
      };
    } catch (error) {
      lastError = error;
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 450));
      }
    }
  }

  const errMsg =
    lastError instanceof Error ? lastError.message : String(lastError);
  if (errMsg.includes('API_KEY_INVALID') || errMsg.includes('PERMISSION_DENIED')) {
    throw new Error(
      'AI vision credentials are invalid or unauthorized. Please check GEMINI_API_KEY in Settings > Secrets.'
    );
  }
  if (errMsg.includes('RESOURCE_EXHAUSTED') || errMsg.includes('429')) {
    throw new Error(
      'AI vision rate limit reached. Please wait a moment and try again.'
    );
  }
  throw new Error(`AI vision analysis failed: ${errMsg}`);
}
