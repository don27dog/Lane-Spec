import { useEffect, useMemo, useState } from "react";
import { ScanLine } from "lucide-react";
import { OIL_PATTERN_LIBRARY } from "./data/oilPatterns";
import type {
  BowlerProfile,
  OilPattern,
  PairNote,
  TransitionPhase,
} from "./types/bowling";
import { computeLanePlayPlan } from "./utils/lanePhysics";
import { BowlerControlsPanel } from "./components/BowlerControlsPanel";
import { LaneVisualizer } from "./components/LaneVisualizer";
import { AnalysisBreakdown } from "./components/AnalysisBreakdown";
import { PatternScannerModal } from "./components/PatternScannerModal";
import { PatternLibraryView } from "./components/PatternLibraryView";
import { LanePlayGuideView } from "./components/LanePlayGuideView";
import { PatternOverviewBanner } from "./components/PatternOverviewBanner";
import {
  PairNoteModal,
  PairNotebookView,
  type NoteDraftPrefill,
} from "./components/PairNotebookView";

type ActiveTab = "analyzer" | "library" | "scans" | "notebook" | "guide";

const STORAGE_PROFILE_KEY = "lanespec_bowler_profile_v1";
const STORAGE_SCANS_KEY = "lanespec_scanned_patterns_v1";
const STORAGE_NOTES_KEY = "lanespec_pair_notebook_v1";

const DEFAULT_PROFILE: BowlerProfile = {
  handedness: "right",
  style: "tweener",
  speedMph: 16.8,
  revRate: 335,
  axisRotation: 45,
  axisTilt: 14,
  laneSurface: "synthetic",
};

function loadSavedProfile(): BowlerProfile {
  try {
    const raw = localStorage.getItem(STORAGE_PROFILE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw) as Partial<BowlerProfile>;
    return { ...DEFAULT_PROFILE, ...parsed };
  } catch {
    return DEFAULT_PROFILE;
  }
}

function loadSavedScans(): OilPattern[] {
  try {
    const raw = localStorage.getItem(STORAGE_SCANS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as OilPattern[]) : [];
  } catch {
    return [];
  }
}

function loadSavedNotes(): PairNote[] {
  try {
    const raw = localStorage.getItem(STORAGE_NOTES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PairNote[]) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("analyzer");
  const [profile, setProfile] = useState<BowlerProfile>(loadSavedProfile);
  const [scannedPatterns, setScannedPatterns] = useState<OilPattern[]>(loadSavedScans);
  const [pairNotes, setPairNotes] = useState<PairNote[]>(loadSavedNotes);
  const [activePatternId, setActivePatternId] = useState<string>("pba-scorpion-42");
  const [transition, setTransition] = useState<TransitionPhase>("fresh");
  const [scannerOpen, setScannerOpen] = useState(false);
  const [overviewExpanded, setOverviewExpanded] = useState(true);
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<PairNote | null>(null);
  const [notePrefill, setNotePrefill] = useState<NoteDraftPrefill | null>(null);

  // Persist profile & scanned sheets locally
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PROFILE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore quota errors
    }
  }, [profile]);

  useEffect(() => {
    try {
      // Strip heavy thumbnails if storage gets tight
      const compact = scannedPatterns.slice(0, 12).map((p) => ({
        ...p,
        thumbnailDataUrl: undefined,
      }));
      localStorage.setItem(STORAGE_SCANS_KEY, JSON.stringify(compact));
    } catch {
      // Ignore quota errors
    }
  }, [scannedPatterns]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_NOTES_KEY, JSON.stringify(pairNotes));
    } catch {
      // Ignore quota errors
    }
  }, [pairNotes]);

  const allPatterns = useMemo(
    () => [...scannedPatterns, ...OIL_PATTERN_LIBRARY],
    [scannedPatterns]
  );

  const activePattern = useMemo(
    () => allPatterns.find((p) => p.id === activePatternId) ?? OIL_PATTERN_LIBRARY[0],
    [allPatterns, activePatternId]
  );

  const lanePlayPlan = useMemo(
    () => computeLanePlayPlan(activePattern, profile, transition),
    [activePattern, profile, transition]
  );

  const handlePatternScanned = (scanned: OilPattern) => {
    setScannedPatterns((prev) => [scanned, ...prev]);
    setActivePatternId(scanned.id);
    setTransition("fresh");
    setOverviewExpanded(true);
    setActiveTab("analyzer");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDeleteScanned = (id: string) => {
    setScannedPatterns((prev) => prev.filter((p) => p.id !== id));
    if (activePatternId === id) {
      setActivePatternId(OIL_PATTERN_LIBRARY[0].id);
    }
  };

  const handleSelectPattern = (id: string) => {
    setActivePatternId(id);
    setOverviewExpanded(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSelectAndAnalyze = (id: string) => {
    setActivePatternId(id);
    setOverviewExpanded(true);
    setActiveTab("analyzer");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openNewPairNote = (prefill?: NoteDraftPrefill) => {
    setEditingNote(null);
    setNotePrefill(prefill ?? null);
    setNoteModalOpen(true);
  };

  const openEditPairNote = (note: PairNote) => {
    setEditingNote(note);
    setNotePrefill(null);
    setNoteModalOpen(true);
  };

  const handleSavePairNote = (
    payload: Omit<PairNote, "id" | "createdAt">,
    existingId?: string
  ) => {
    if (existingId) {
      setPairNotes((prev) =>
        prev.map((n) => (n.id === existingId ? { ...n, ...payload } : n))
      );
    } else {
      const created: PairNote = {
        ...payload,
        id: `note-${Date.now()}`,
        createdAt: Date.now(),
      };
      setPairNotes((prev) => [created, ...prev]);
    }
  };

  const handleDeletePairNote = (id: string) => {
    setPairNotes((prev) => prev.filter((n) => n.id !== id));
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          {/* Zone 1: Single text wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab("analyzer")}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            LaneSpec
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav
            className="hidden md:flex items-center gap-7 text-sm font-medium"
            aria-label="Primary"
          >
            {(
              [
                { id: "analyzer", label: "Analyzer" },
                { id: "library", label: "Pattern Library" },
                { id: "scans", label: "Saved Scans" },
                { id: "notebook", label: "Notebook" },
                { id: "guide", label: "Play Guide" },
              ] as const
            ).map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? "border-blue-600 text-slate-900"
                      : "border-transparent text-slate-500 hover:text-slate-900 hover:border-slate-300"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary CTA action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setScannerOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ScanLine className="w-3.5 h-3.5" />
              Scan Pattern Sheet
            </button>
          </div>
        </div>

        {/* Compact mobile navigation row */}
        <div className="md:hidden border-t border-slate-100 px-4 flex items-center gap-5 overflow-x-auto h-10 text-xs font-medium">
          {(
            [
              { id: "analyzer", label: "Analyzer" },
              { id: "library", label: "Pattern Library" },
              { id: "scans", label: "Saved Scans" },
              { id: "notebook", label: "Notebook" },
              { id: "guide", label: "Play Guide" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`h-full border-b-2 whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === item.id
                  ? "border-blue-600 text-slate-900"
                  : "border-transparent text-slate-500"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      {/* Main Content Container (1440px Desktop Baseline) */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6">
        {activeTab === "analyzer" && (
          <div className="space-y-6">
            {/* Top Full-Width Pattern Overview (Telemetry, Characteristics, Transition & AI Readout) */}
            <PatternOverviewBanner
              pattern={activePattern}
              plan={lanePlayPlan}
              expanded={overviewExpanded}
              onToggleExpanded={() => setOverviewExpanded((v) => !v)}
            />

            <div className="flex flex-col lg:flex-row items-start gap-6">
              {/* Left Calibration Console */}
              <BowlerControlsPanel
                patterns={allPatterns}
                activePattern={activePattern}
                onSelectPattern={handleSelectPattern}
                onOpenScanner={() => setScannerOpen(true)}
                profile={profile}
                onChangeProfile={setProfile}
                transition={transition}
                onChangeTransition={setTransition}
                plan={lanePlayPlan}
              />

              {/* Main Analytical Stage */}
              <div className="flex-1 min-w-0 w-full space-y-6">
                {/* Centerpiece: Interactive 60-Foot Lane Schematic */}
                <LaneVisualizer
                  pattern={activePattern}
                  profile={profile}
                  plan={lanePlayPlan}
                  transition={transition}
                />

                {/* Blueprint, Ball Motion Recommendations, Live Troubleshooter & Pair Notes */}
                <AnalysisBreakdown
                  pattern={activePattern}
                  profile={profile}
                  plan={lanePlayPlan}
                  transition={transition}
                  pairNotes={pairNotes}
                  onLogMoveToNotebook={(prefill) =>
                    openNewPairNote({
                      patternId: activePattern.id,
                      standBoard: prefill.standBoard,
                      targetBoard: prefill.targetBoard,
                      breakpointBoard: prefill.breakpointBoard,
                      topographyAndMoves: prefill.noteText,
                    })
                  }
                  onAddPairNote={() => openNewPairNote({ patternId: activePattern.id })}
                  onEditPairNote={openEditPairNote}
                  onDeletePairNote={handleDeletePairNote}
                  onOpenFullNotebook={() => setActiveTab("notebook")}
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === "library" && (
          <PatternLibraryView
            patterns={allPatterns}
            activePatternId={activePattern.id}
            onSelectAndAnalyze={handleSelectAndAnalyze}
            onDeleteScanned={handleDeleteScanned}
            onOpenScanner={() => setScannerOpen(true)}
          />
        )}

        {activeTab === "scans" && (
          <PatternLibraryView
            patterns={allPatterns}
            activePatternId={activePattern.id}
            onSelectAndAnalyze={handleSelectAndAnalyze}
            onDeleteScanned={handleDeleteScanned}
            onlyScanned
            onOpenScanner={() => setScannerOpen(true)}
          />
        )}

        {activeTab === "notebook" && (
          <PairNotebookView
            notes={pairNotes}
            patterns={allPatterns}
            onAddNote={() => openNewPairNote()}
            onEditNote={openEditPairNote}
            onDeleteNote={handleDeletePairNote}
            onOpenPattern={handleSelectAndAnalyze}
          />
        )}

        {activeTab === "guide" && <LanePlayGuideView />}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white mt-10">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>LaneSpec · Bowling Oil Pattern Analysis & Ball Motion Reference</span>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setActiveTab("library")}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Pattern Library
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("notebook")}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Pair Notebook
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("guide")}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Rule of 31 Guide
            </button>
            <button
              type="button"
              onClick={() => setScannerOpen(true)}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Scan Sheet
            </button>
          </div>
        </div>
      </footer>

      {/* Pattern Sheet Vision Scanner Modal */}
      <PatternScannerModal
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        profile={profile}
        onPatternScanned={handlePatternScanned}
      />

      {/* Center & Pair Note Editor Modal */}
      <PairNoteModal
        isOpen={noteModalOpen}
        onClose={() => setNoteModalOpen(false)}
        patterns={allPatterns}
        activePattern={activePattern}
        plan={lanePlayPlan}
        editingNote={editingNote}
        prefill={notePrefill}
        onSave={handleSavePairNote}
      />
    </div>
  );
}
