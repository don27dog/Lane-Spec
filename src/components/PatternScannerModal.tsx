import React, { useRef, useState } from "react";
import {
  Camera,
  Upload,
  X,
  AlertCircle,
  Loader2,
  FileImage,
  Check,
} from "lucide-react";
import type { BowlerProfile, OilPattern, ProfileShape } from "../types/bowling";
import { OIL_PATTERN_LIBRARY } from "../data/oilPatterns";
import { generateSamplePatternSheetDataUrl } from "../utils/sampleSheetGenerator";

interface PatternScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: BowlerProfile;
  onPatternScanned: (pattern: OilPattern) => void;
}

interface ApiAnalysisResponse {
  analysis?: {
    isValidPatternSheet: boolean;
    rejectionReason?: string;
    name: string;
    organization: string;
    lengthFeet: number;
    volumeMl: number;
    ratio: number;
    ratioLabel: string;
    category: "House" | "Challenge" | "Sport";
    forwardPercent: number;
    reversePercent: number;
    profileShape: ProfileShape;
    outsideFriction: "High" | "Moderate" | "Low";
    crossSection20: number[];
    characteristicsSummary: string;
    keyCharacteristics: string[];
    transitionNotes: string;
    aiCoachRecommendation: string;
    recommendedCoverstock: string;
    confidence: number;
  };
  error?: string;
}

const VALID_SHAPES = new Set<ProfileShape>([
  "wall",
  "christmas-tree",
  "flat",
  "crowned",
  "reverse-block",
  "tapered",
]);

export const PatternScannerModal: React.FC<PatternScannerModalProps> = ({
  isOpen,
  onClose,
  profile,
  onPatternScanned,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>("image/png");
  const [notes, setNotes] = useState<string>("");
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  if (!isOpen) return null;

  const handleFile = (file: File) => {
    setError(null);
    if (!file.type.startsWith("image/")) {
      setError("Please upload an image file (PNG, JPG, or WebP) of an oil pattern sheet.");
      return;
    }
    if (file.size > 7 * 1024 * 1024) {
      setError("Image file is larger than 7 MB. Please choose a smaller screenshot or photo.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result === "string") {
        setPreviewUrl(result);
        setMimeType(file.type || "image/png");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const loadSampleSheet = (patternId: string) => {
    const base = OIL_PATTERN_LIBRARY.find((p) => p.id === patternId);
    if (!base) return;
    setError(null);
    const dataUrl = generateSamplePatternSheetDataUrl(base);
    setPreviewUrl(dataUrl);
    setMimeType("image/png");
  };

  const runScan = async () => {
    if (!previewUrl) return;
    setIsScanning(true);
    setError(null);

    try {
      const res = await fetch("/api/analyze-pattern", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: previewUrl,
          mimeType,
          bowlerProfile: profile,
          notes: notes.trim() || undefined,
        }),
      });

      const data = (await res.json()) as ApiAnalysisResponse;

      if (!res.ok || data.error) {
        throw new Error(data.error || "Unable to analyze this oil pattern sheet.");
      }

      const a = data.analysis;
      if (!a) {
        throw new Error("Empty analysis returned from server.");
      }

      if (!a.isValidPatternSheet) {
        setError(
          a.rejectionReason ||
            "This image does not appear to be a bowling oil pattern sheet. Please upload a Kegel, PBA, USBC, or lane graph image."
        );
        setIsScanning(false);
        return;
      }

      // Normalize crossSection20 to exact length 20
      const rawCross = Array.isArray(a.crossSection20) ? a.crossSection20 : [];
      const cross20 = Array.from({ length: 20 }, (_, i) => {
        const val = rawCross[i] ?? rawCross[rawCross.length - 1] ?? 60;
        return Math.max(0, Math.min(100, Math.round(Number(val) || 0)));
      });

      const shape: ProfileShape = VALID_SHAPES.has(a.profileShape)
        ? a.profileShape
        : "tapered";

      const scanned: OilPattern = {
        id: `scanned-${Date.now()}`,
        name: a.name || "Scanned Oil Pattern",
        organization: a.organization || "Scanned Sheet",
        lengthFeet: Math.max(30, Math.min(52, Math.round(Number(a.lengthFeet) || 40))),
        volumeMl: Math.max(12, Math.min(42, Number(a.volumeMl) || 25)),
        ratio: Math.max(1, Math.min(20, Number(a.ratio) || 3)),
        ratioLabel: a.ratioLabel || `${Number(a.ratio || 3).toFixed(1)}:1`,
        category:
          a.category === "House" || a.category === "Challenge" || a.category === "Sport"
            ? a.category
            : Number(a.ratio) >= 8
              ? "House"
              : Number(a.ratio) >= 4.2
                ? "Challenge"
                : "Sport",
        forwardPercent: Math.max(20, Math.min(90, Math.round(Number(a.forwardPercent) || 60))),
        reversePercent: Math.max(10, Math.min(80, Math.round(Number(a.reversePercent) || 40))),
        profileShape: shape,
        outsideFriction:
          a.outsideFriction === "High" ||
          a.outsideFriction === "Moderate" ||
          a.outsideFriction === "Low"
            ? a.outsideFriction
            : "Moderate",
        crossSection20: cross20,
        characteristicsSummary:
          a.characteristicsSummary ||
          "Oil pattern analyzed from uploaded lane sheet.",
        keyCharacteristics:
          Array.isArray(a.keyCharacteristics) && a.keyCharacteristics.length > 0
            ? a.keyCharacteristics
            : [
                `Pattern length measured at ${a.lengthFeet} feet.`,
                `Total oil volume estimated near ${a.volumeMl} mL.`,
              ],
        transitionNotes:
          a.transitionNotes ||
          "Monitor front-lane hook after Game 1 and move inside progressively as track friction builds.",
        isScanned: true,
        scannedAt: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        aiCoachRecommendation: a.aiCoachRecommendation,
        recommendedCoverstock: a.recommendedCoverstock,
        confidence: a.confidence,
        thumbnailDataUrl: previewUrl,
      };

      onPatternScanned(scanned);
      setPreviewUrl(null);
      setNotes("");
      onClose();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Network error while scanning pattern sheet."
      );
    } finally {
      setIsScanning(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scanner-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-md w-full max-w-2xl overflow-hidden shadow-xl my-auto">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2
              id="scanner-modal-title"
              className="font-display text-base font-semibold text-slate-900"
            >
              Scan Oil Pattern Sheet
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Upload or photograph any Kegel, PBA, USBC, or league oil pattern graph.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isScanning}
            className="p-2 text-slate-400 hover:text-slate-700 rounded transition-colors cursor-pointer"
            aria-label="Close scanner"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Hidden inputs */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
            }}
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
            }}
          />

          {/* Dropzone or Image Preview */}
          {!previewUrl ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-md p-8 text-center transition-colors ${
                isDragging
                  ? "border-blue-600 bg-blue-50/50"
                  : "border-slate-300 bg-slate-50/70"
              }`}
            >
              <div className="mx-auto w-10 h-10 rounded bg-white border border-slate-200 flex items-center justify-center mb-3">
                <FileImage className="w-5 h-5 text-slate-600" />
              </div>
              <p className="text-sm font-medium text-slate-900">
                Drop a pattern sheet screenshot here, or choose an input method
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Supports Kegel composite charts, tournament flyers, and center oil graphs (PNG, JPG, WebP)
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Upload Image
                </button>
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Camera className="w-3.5 h-3.5" />
                  Take Photo
                </button>
              </div>
            </div>
          ) : (
            <div className="border border-slate-200 rounded-md overflow-hidden bg-slate-50">
              <div className="flex items-center justify-between px-4 py-2 bg-white border-b border-slate-200 text-xs">
                <span className="font-medium text-slate-700">
                  Pattern Sheet Ready for Extraction
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setPreviewUrl(null);
                    setError(null);
                  }}
                  disabled={isScanning}
                  className="text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
                >
                  Replace Image
                </button>
              </div>
              <div className="p-3 flex justify-center max-h-64 overflow-hidden">
                <img
                  src={previewUrl}
                  alt="Uploaded oil pattern sheet preview"
                  className="max-h-56 w-auto object-contain rounded border border-slate-200 bg-white"
                  referrerPolicy="no-referrer"
                />
              </div>
            </div>
          )}

          {/* Quick Sample Sheet Loader for instant testing */}
          <div className="pt-1">
            <div className="text-xs font-medium text-slate-700 mb-2">
              No pattern sheet handy? Generate a realistic Kegel-format sheet to test live scanning:
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {[
                { id: "pba-cheetah-35", label: "PBA Cheetah 35' Sheet" },
                { id: "pba-scorpion-42", label: "PBA Scorpion 42' Sheet" },
                { id: "usbc-open-team-41", label: "USBC Open 41' Sheet" },
              ].map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  disabled={isScanning}
                  onClick={() => loadSampleSheet(sample.id)}
                  className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded hover:border-blue-500 hover:text-blue-700 transition-colors text-left truncate cursor-pointer"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>

          {/* Optional Lane Context Notes */}
          <div>
            <label
              htmlFor="scan-notes"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Optional Center Notes (surface, humidity, squad traffic)
            </label>
            <input
              id="scan-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={isScanning}
              placeholder="e.g. Older synthetic lanes, high friction backends, 4-bowler league pair"
              className="w-full h-9 px-3 text-xs text-slate-900 bg-white border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          {/* Error state */}
          {error && (
            <div className="flex items-start gap-2.5 p-3.5 bg-rose-50 border border-rose-200 rounded text-xs text-rose-800">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 bg-slate-50 border-t border-slate-200">
          <div className="text-xs text-slate-500 truncate">
            Calibrated for{" "}
            <span className="font-medium text-slate-700">
              {profile.handedness === "right" ? "RH" : "LH"} {profile.style}
            </span>{" "}
            · <span className="font-mono tabular-nums">{profile.speedMph.toFixed(1)} mph</span> /{" "}
            <span className="font-mono tabular-nums">{profile.revRate} rpm</span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={isScanning}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={runScan}
              disabled={!previewUrl || isScanning}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
            >
              {isScanning ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Extracting Pattern...
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Analyze Pattern
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
