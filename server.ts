import "dotenv/config";
import express, { type Request, type Response } from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === "production";

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured. Please add your API key in Settings > Secrets."
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

const ALLOWED_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
]);

interface AnalyzePatternRequestBody {
  imageBase64?: string;
  mimeType?: string;
  bowlerProfile?: {
    handedness: "right" | "left";
    style: string;
    speedMph: number;
    revRate: number;
    axisRotation: number;
    axisTilt: number;
  };
  notes?: string;
}

const PATTERN_ANALYSIS_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    isValidPatternSheet: {
      type: Type.BOOLEAN,
      description:
        "True if the image is a bowling oil pattern sheet, lane graph, Kegel/USBC/PBA diagram, or bowling lane oil chart. False if unrelated.",
    },
    rejectionReason: {
      type: Type.STRING,
      description:
        "If isValidPatternSheet is false, explain briefly what the image shows instead.",
    },
    name: {
      type: Type.STRING,
      description:
        "Name of the oil pattern shown on the sheet (e.g. 'PBA Scorpion 42', 'Kegel Bourbon Street', or descriptive name if untitled).",
    },
    organization: {
      type: Type.STRING,
      description:
        "Pattern designer/sanctioning body if visible (e.g. 'Kegel', 'PBA', 'USBC', 'Brunswick', or 'House / Center').",
    },
    lengthFeet: {
      type: Type.NUMBER,
      description: "Oil pattern distance in feet (typically between 30 and 52).",
    },
    volumeMl: {
      type: Type.NUMBER,
      description:
        "Total oil volume in milliliters (mL), typically between 15 and 38. Estimate accurately from units/loads if not explicitly printed.",
    },
    ratio: {
      type: Type.NUMBER,
      description:
        "Center-to-outside oil ratio as a single number X representing X:1 (e.g. 2.5 for 2.5:1, 10 for 10:1).",
    },
    ratioLabel: {
      type: Type.STRING,
      description: "Human-readable ratio string such as '2.4:1' or '10.2:1'.",
    },
    category: {
      type: Type.STRING,
      description:
        "One of: 'House', 'Challenge', 'Sport'. Sport <= 4:1, Challenge 4.1:1 to 7.9:1, House >= 8:1.",
    },
    forwardPercent: {
      type: Type.NUMBER,
      description:
        "Percentage of oil applied on the forward pass (typically 40 to 80).",
    },
    reversePercent: {
      type: Type.NUMBER,
      description:
        "Percentage of oil applied on the reverse pass (typically 20 to 60).",
    },
    profileShape: {
      type: Type.STRING,
      description:
        "One of: 'wall', 'christmas-tree', 'flat', 'crowned', 'reverse-block', 'tapered'.",
    },
    outsideFriction: {
      type: Type.STRING,
      description:
        "One of: 'High', 'Moderate', 'Low'. Describes how dry the 1-7 boards are.",
    },
    crossSection20: {
      type: Type.ARRAY,
      items: { type: Type.NUMBER },
      description:
        "Exactly 20 numbers (0 to 100 normalized oil density) from Board 1 (outer gutter) to Board 20 (center of the lane), capturing the symmetric cross-sectional oil taper seen in the composite graph.",
    },
    characteristicsSummary: {
      type: Type.STRING,
      description:
        "Concise 2-3 sentence expert technical readout of how this pattern plays (heads, midlane hold, outside friction, and transition behavior).",
    },
    keyCharacteristics: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        "4 concise bullet points highlighting specific oil features (cliff location, taper length, carrydown risk, out-of-bounds zones).",
    },
    transitionNotes: {
      type: Type.STRING,
      description:
        "How this pattern transitions over 3-5 games (e.g., track burn, push-down/carrydown, urethane traffic).",
    },
    aiCoachRecommendation: {
      type: Type.STRING,
      description:
        "Specific 2-3 sentence strategy tailored to the provided bowler profile (rev rate, speed, axis rotation, handedness) including how to attack fresh and when to ball change.",
    },
    recommendedCoverstock: {
      type: Type.STRING,
      description:
        "Recommended starting coverstock & surface finish for the given bowler profile (e.g. 'Strong Solid Reactive @ 2000 Abralon').",
    },
    confidence: {
      type: Type.NUMBER,
      description: "Confidence from 0 to 100 in the extracted measurements.",
    },
  },
  required: [
    "isValidPatternSheet",
    "name",
    "organization",
    "lengthFeet",
    "volumeMl",
    "ratio",
    "ratioLabel",
    "category",
    "forwardPercent",
    "reversePercent",
    "profileShape",
    "outsideFriction",
    "crossSection20",
    "characteristicsSummary",
    "keyCharacteristics",
    "transitionNotes",
    "aiCoachRecommendation",
    "recommendedCoverstock",
    "confidence",
  ],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "12mb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ status: "ok" });
  });

  app.post("/api/analyze-pattern", async (req: Request, res: Response) => {
    try {
      const body = req.body as AnalyzePatternRequestBody;
      const { imageBase64, mimeType, bowlerProfile, notes } = body;

      if (!imageBase64 || typeof imageBase64 !== "string") {
        res.status(400).json({ error: "Missing oil pattern image data." });
        return;
      }

      const resolvedMime =
        mimeType && ALLOWED_MIME_TYPES.has(mimeType) ? mimeType : "image/png";

      // Strip data URL prefix if present
      const cleanBase64 = imageBase64.includes(",")
        ? imageBase64.split(",")[1]
        : imageBase64;

      if (cleanBase64.length > 10 * 1024 * 1024) {
        res
          .status(413)
          .json({ error: "Image is too large. Please upload an image under 7 MB." });
        return;
      }

      const ai = getGeminiClient();

      const bowlerContext = bowlerProfile
        ? `Bowler Profile:
- Handedness: ${bowlerProfile.handedness === "left" ? "Left-Handed" : "Right-Handed"}
- Style Archetype: ${bowlerProfile.style}
- Launch Speed: ${bowlerProfile.speedMph} mph
- Rev Rate: ${bowlerProfile.revRate} rpm
- Axis Rotation: ${bowlerProfile.axisRotation} degrees
- Axis Tilt: ${bowlerProfile.axisTilt} degrees`
        : "Bowler Profile: Right-Handed Tweener, 16.5 mph, 325 rpm, 45 deg rotation, 14 deg tilt.";

      const prompt = `You are a USBC Gold Certified Coach and Kegel Training Center lane-play analyst.
Inspect the attached image of a bowling lane oil pattern sheet (Kegel, PBA, USBC, Brunswick, or center graph).

Extract all visible oil pattern specifications accurately:
- Pattern name & organization
- Pattern length in feet (look for "Pattern Distance", "Length", or the distance axis on the lane chart)
- Total oil volume in mL (look for "Total Volume", "Oil Volume", or estimate from load tables/units)
- Oil ratio (look for "Ratio", "L-to-R", "Center:Outside", e.g. 2.5:1 or 10:1)
- Forward vs Reverse oil percentages (if shown; otherwise infer from forward/reverse charts or standard defaults)
- The 20-point symmetric cross-sectional oil density profile from Board 1 (outer edge) to Board 20 (center), normalized 0..100, matching the composite bar/area graph on the sheet
- Pattern characteristics, cliff/wall/flatness behavior, and transition profile

Also tailor the strategy and recommended coverstock/surface to this specific bowler:
${bowlerContext}
${notes ? `Additional center/lane notes from bowler: ${notes}` : ""}

If the image is clearly NOT a bowling oil pattern sheet or lane graph, set isValidPatternSheet to false and explain politely in rejectionReason.`;

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: resolvedMime,
                data: cleanBase64,
              },
            },
            { text: prompt },
          ],
        },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          responseMimeType: "application/json",
          responseSchema: PATTERN_ANALYSIS_SCHEMA,
        },
      });

      const rawText = (response.text ?? "").trim();
      if (!rawText) {
        res.status(502).json({
          error: "The scanner returned an empty response. Please try a clearer image.",
        });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json({ analysis: parsed });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to analyze oil pattern image.";
      console.error("Pattern analysis error:", err);

      if (message.includes("API_KEY_INVALID") || message.includes("PERMISSION_DENIED")) {
        res.status(403).json({
          error:
            "Gemini API authentication failed. Please verify your API key in Settings > Secrets.",
        });
        return;
      }
      if (message.includes("RESOURCE_EXHAUSTED")) {
        res.status(429).json({
          error:
            "API rate limit reached. Please wait a moment and try scanning again.",
        });
        return;
      }
      res.status(500).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.use((_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, "index.html");
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send("Build artifacts not found. Run npm run build first.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`LaneSpec server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
