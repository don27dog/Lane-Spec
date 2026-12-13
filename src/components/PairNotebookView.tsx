import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import type { LanePlayPlan, OilPattern, PairNote } from "../types/bowling";

export interface NoteDraftPrefill {
  patternId?: string;
  standBoard?: string;
  targetBoard?: string;
  breakpointBoard?: string;
  ballUsed?: string;
  topographyAndMoves?: string;
}

interface NoteFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  patterns: OilPattern[];
  activePattern: OilPattern;
  plan: LanePlayPlan;
  editingNote: PairNote | null;
  prefill?: NoteDraftPrefill | null;
  onSave: (note: Omit<PairNote, "id" | "createdAt">, existingId?: string) => void;
}

export const PairNoteModal: React.FC<NoteFormModalProps> = ({
  isOpen,
  onClose,
  patterns,
  activePattern,
  plan,
  editingNote,
  prefill,
  onSave,
}) => {
  const initialPatternId =
    editingNote?.patternId ?? prefill?.patternId ?? activePattern.id;

  const [patternId, setPatternId] = useState(initialPatternId);
  const [centerName, setCenterName] = useState(editingNote?.centerName ?? "");
  const [pairNumber, setPairNumber] = useState(editingNote?.pairNumber ?? "");
  const [dateIso, setDateIso] = useState(
    editingNote?.dateIso ?? new Date().toISOString().slice(0, 10)
  );
  const [ballUsed, setBallUsed] = useState(
    editingNote?.ballUsed ??
      prefill?.ballUsed ??
      plan.ballRecommendations[0]?.coverstock ??
      ""
  );
  const [standBoard, setStandBoard] = useState(
    editingNote?.standBoard ?? prefill?.standBoard ?? String(plan.standBoard)
  );
  const [targetBoard, setTargetBoard] = useState(
    editingNote?.targetBoard ??
      prefill?.targetBoard ??
      String(plan.targetArrowsBoard)
  );
  const [breakpointBoard, setBreakpointBoard] = useState(
    editingNote?.breakpointBoard ??
      prefill?.breakpointBoard ??
      String(plan.breakpointBoard)
  );
  const [blockScore, setBlockScore] = useState(editingNote?.blockScore ?? "");
  const [topographyAndMoves, setTopographyAndMoves] = useState(
    editingNote?.topographyAndMoves ?? prefill?.topographyAndMoves ?? ""
  );

  // Sync form fields when modal opens with a new prefill or editingNote
  React.useEffect(() => {
    if (!isOpen) return;
    setPatternId(editingNote?.patternId ?? prefill?.patternId ?? activePattern.id);
    setCenterName(editingNote?.centerName ?? "");
    setPairNumber(editingNote?.pairNumber ?? "");
    setDateIso(editingNote?.dateIso ?? new Date().toISOString().slice(0, 10));
    setBallUsed(
      editingNote?.ballUsed ??
        prefill?.ballUsed ??
        plan.ballRecommendations[0]?.coverstock ??
        ""
    );
    setStandBoard(
      editingNote?.standBoard ?? prefill?.standBoard ?? String(plan.standBoard)
    );
    setTargetBoard(
      editingNote?.targetBoard ??
        prefill?.targetBoard ??
        String(plan.targetArrowsBoard)
    );
    setBreakpointBoard(
      editingNote?.breakpointBoard ??
        prefill?.breakpointBoard ??
        String(plan.breakpointBoard)
    );
    setBlockScore(editingNote?.blockScore ?? "");
    setTopographyAndMoves(
      editingNote?.topographyAndMoves ?? prefill?.topographyAndMoves ?? ""
    );
  }, [isOpen, editingNote, prefill, activePattern.id, plan]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const matchedPattern =
      patterns.find((p) => p.id === patternId) ?? activePattern;

    onSave(
      {
        patternId: matchedPattern.id,
        patternName: matchedPattern.name,
        centerName: centerName.trim() || "Home Center",
        pairNumber: pairNumber.trim() || "—",
        dateIso,
        ballUsed: ballUsed.trim() || "Benchmark Ball",
        standBoard: standBoard.trim() || String(plan.standBoard),
        targetBoard: targetBoard.trim() || String(plan.targetArrowsBoard),
        breakpointBoard: breakpointBoard.trim() || String(plan.breakpointBoard),
        blockScore: blockScore.trim() || undefined,
        topographyAndMoves:
          topographyAndMoves.trim() || "Logged alignment and starting ball.",
      },
      editingNote?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="note-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-md w-full max-w-xl overflow-hidden shadow-xl my-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2
              id="note-modal-title"
              className="font-display text-base font-semibold text-slate-900"
            >
              {editingNote ? "Edit Center & Pair Note" : "Log Center & Pair Note"}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Save lane topography quirks, starting ball, and game-by-game moves.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 rounded transition-colors cursor-pointer"
            aria-label="Close notebook dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="note-pattern"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Oil Pattern
              </label>
              <select
                id="note-pattern"
                value={patternId}
                onChange={(e) => setPatternId(e.target.value)}
                className="w-full h-9 px-3 text-xs font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              >
                {patterns.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.lengthFeet}&apos; · {p.ratioLabel})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="note-center"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Bowling Center
              </label>
              <input
                id="note-center"
                type="text"
                required
                value={centerName}
                onChange={(e) => setCenterName(e.target.value)}
                placeholder="e.g. South Point Bowling Plaza"
                className="w-full h-9 px-3 text-xs text-slate-900 bg-white border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="note-pair"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Pair / Lanes
                </label>
                <input
                  id="note-pair"
                  type="text"
                  value={pairNumber}
                  onChange={(e) => setPairNumber(e.target.value)}
                  placeholder="e.g. 11–12"
                  className="w-full h-9 px-3 text-xs font-mono text-slate-900 bg-white border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>
              <div>
                <label
                  htmlFor="note-date"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Date
                </label>
                <input
                  id="note-date"
                  type="date"
                  value={dateIso}
                  onChange={(e) => setDateIso(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs font-mono text-slate-900 bg-white border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="note-ball"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Ball & Surface Used
              </label>
              <input
                id="note-ball"
                type="text"
                value={ballUsed}
                onChange={(e) => setBallUsed(e.target.value)}
                placeholder="e.g. Phaze II @ 2000 Abralon"
                className="w-full h-9 px-3 text-xs text-slate-900 bg-white border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <div>
              <label
                htmlFor="note-score"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Series / Scores (optional)
              </label>
              <input
                id="note-score"
                type="text"
                value={blockScore}
                onChange={(e) => setBlockScore(e.target.value)}
                placeholder="e.g. 684 (225-238-221)"
                className="w-full h-9 px-3 text-xs font-mono text-slate-900 bg-white border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
          </div>

          {/* Exact Boards Row */}
          <div className="grid grid-cols-3 gap-3 pt-1">
            <div>
              <label
                htmlFor="note-stand"
                className="block text-[11px] font-mono uppercase text-slate-500 mb-1"
              >
                Stand Bd
              </label>
              <input
                id="note-stand"
                type="text"
                value={standBoard}
                onChange={(e) => setStandBoard(e.target.value)}
                className="w-full h-9 px-3 text-xs font-mono tabular-nums text-slate-900 bg-slate-50 border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
            <div>
              <label
                htmlFor="note-target"
                className="block text-[11px] font-mono uppercase text-slate-500 mb-1"
              >
                Target Bd
              </label>
              <input
                id="note-target"
                type="text"
                value={targetBoard}
                onChange={(e) => setTargetBoard(e.target.value)}
                className="w-full h-9 px-3 text-xs font-mono tabular-nums text-slate-900 bg-slate-50 border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
            <div>
              <label
                htmlFor="note-bp"
                className="block text-[11px] font-mono uppercase text-slate-500 mb-1"
              >
                Breakpoint Bd
              </label>
              <input
                id="note-bp"
                type="text"
                value={breakpointBoard}
                onChange={(e) => setBreakpointBoard(e.target.value)}
                className="w-full h-9 px-3 text-xs font-mono tabular-nums text-slate-900 bg-slate-50 border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="note-body"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Lane Topography Quirks & Game-by-Game Moves
            </label>
            <textarea
              id="note-body"
              rows={3}
              required
              value={topographyAndMoves}
              onChange={(e) => setTopographyAndMoves(e.target.value)}
              placeholder="e.g. Right lane hooks 2 boards earlier than left lane. Moved 3-and-2 inside by Game 2 Frame 5, balled down to clean pearl for Game 3."
              className="w-full p-3 text-xs text-slate-900 bg-white border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 resize-y"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded hover:bg-blue-700 transition-colors cursor-pointer"
            >
              {editingNote ? "Update Note" : "Save Pair Note"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface ActivePatternNotesSectionProps {
  pattern: OilPattern;
  notes: PairNote[];
  onAddNote: () => void;
  onEditNote: (note: PairNote) => void;
  onDeleteNote: (id: string) => void;
  onOpenFullNotebook: () => void;
}

export const ActivePatternNotesSection: React.FC<ActivePatternNotesSectionProps> = ({
  pattern,
  notes,
  onAddNote,
  onEditNote,
  onDeleteNote,
  onOpenFullNotebook,
}) => {
  const patternNotes = useMemo(
    () => notes.filter((n) => n.patternId === pattern.id),
    [notes, pattern.id]
  );

  return (
    <section className="bg-white border border-slate-200 rounded-md overflow-hidden">
      <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-sm font-semibold text-slate-900">
            Center & Pair Notebook — {pattern.name}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {patternNotes.length === 0
              ? "No pair notes logged for this pattern yet."
              : `${patternNotes.length} saved ${patternNotes.length === 1 ? "entry" : "entries"} for this pattern`}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {notes.length > 0 && (
            <button
              type="button"
              onClick={onOpenFullNotebook}
              className="text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer"
            >
              All Notes ({notes.length})
            </button>
          )}
          <button
            type="button"
            onClick={onAddNote}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Log Pair Note
          </button>
        </div>
      </div>

      {patternNotes.length === 0 ? (
        <div className="px-5 py-6 text-xs text-slate-500 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span>
            Record center topography quirks (e.g. &quot;Lane 14 hooks 2 boards earlier&quot;), starting ball, and game-by-game moves so your playbook is ready next time.
          </span>
        </div>
      ) : (
        <div className="divide-y divide-slate-200">
          {patternNotes.slice(0, 3).map((note) => (
            <div
              key={note.id}
              className="p-5 flex flex-col md:flex-row md:items-start justify-between gap-4"
            >
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-slate-900">
                    {note.centerName}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    Pair {note.pairNumber}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{note.dateIso}</span>
                  {note.blockScore && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums text-emerald-700 font-medium">
                        {note.blockScore}
                      </span>
                    </>
                  )}
                </div>

                <p className="text-xs text-slate-700 leading-relaxed">
                  {note.topographyAndMoves}
                </p>

                <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono tabular-nums text-slate-500 pt-0.5">
                  <span>Ball: {note.ballUsed}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    ST {note.standBoard} / TGT {note.targetBoard} / BP{" "}
                    {note.breakpointBoard}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onEditNote(note)}
                  className="p-1.5 text-slate-400 hover:text-slate-900 rounded transition-colors cursor-pointer"
                  aria-label={`Edit note for ${note.centerName}`}
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteNote(note.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                  aria-label={`Delete note for ${note.centerName}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

interface PairNotebookViewProps {
  notes: PairNote[];
  patterns: OilPattern[];
  onAddNote: () => void;
  onEditNote: (note: PairNote) => void;
  onDeleteNote: (id: string) => void;
  onOpenPattern: (patternId: string) => void;
}

export const PairNotebookView: React.FC<PairNotebookViewProps> = ({
  notes,
  patterns,
  onAddNote,
  onEditNote,
  onDeleteNote,
  onOpenPattern,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [patternFilter, setPatternFilter] = useState("all");

  const filtered = useMemo(() => {
    return notes.filter((n) => {
      if (patternFilter !== "all" && n.patternId !== patternFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          n.centerName.toLowerCase().includes(q) ||
          n.pairNumber.toLowerCase().includes(q) ||
          n.patternName.toLowerCase().includes(q) ||
          n.ballUsed.toLowerCase().includes(q) ||
          n.topographyAndMoves.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [notes, patternFilter, searchQuery]);

  const referencedPatterns = useMemo(() => {
    const ids = new Set(notes.map((n) => n.patternId));
    return patterns.filter((p) => ids.has(p.id));
  }, [notes, patterns]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Center & Pair Notebook
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Your saved lane topography quirks, starting equipment, and transition moves across bowling centers.
          </p>
        </div>

        <button
          type="button"
          onClick={onAddNote}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start md:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          New Pair Note
        </button>
      </div>

      {notes.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-md p-12 text-center max-w-xl mx-auto my-8">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Your Pair Notebook is Empty
          </h2>
          <p className="text-sm text-slate-500 mt-2 leading-relaxed">
            Log lane pair quirks, starting ball choices, board alignments, and game-by-game transition moves tied to any library or scanned oil pattern. Everything stays saved locally on your device.
          </p>
          <button
            type="button"
            onClick={onAddNote}
            className="mt-6 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded hover:bg-blue-700 transition-colors cursor-pointer"
          >
            Log First Pair Note
          </button>
        </div>
      ) : (
        <>
          {/* Filter & Search Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search center, pair, ball, or notes..."
                className="w-full h-9 pl-9 pr-3 text-xs text-slate-900 bg-white border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <div className="flex items-center gap-2">
              <label
                htmlFor="notebook-pattern-filter"
                className="text-xs text-slate-500 whitespace-nowrap"
              >
                Pattern:
              </label>
              <select
                id="notebook-pattern-filter"
                value={patternFilter}
                onChange={(e) => setPatternFilter(e.target.value)}
                className="h-9 px-3 text-xs font-medium text-slate-900 bg-white border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              >
                <option value="all">All Patterns ({notes.length})</option>
                {referencedPatterns.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Notes List */}
          {filtered.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-md p-10 text-center text-sm text-slate-500">
              No notebook entries match your search or pattern filter.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {filtered.map((note) => (
                <article
                  key={note.id}
                  className="bg-white border border-slate-200 rounded-md p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                          <span className="font-mono tabular-nums">
                            {note.dateIso}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            Pair {note.pairNumber}
                          </span>
                          {note.blockScore && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums font-medium text-emerald-700">
                                {note.blockScore}
                              </span>
                            </>
                          )}
                        </div>
                        <h2 className="mt-1 font-display text-base font-semibold text-slate-900">
                          {note.centerName}
                        </h2>
                        <div className="text-xs text-blue-700 font-medium mt-0.5">
                          {note.patternName}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onEditNote(note)}
                          className="p-1.5 text-slate-400 hover:text-slate-900 rounded transition-colors cursor-pointer"
                          aria-label={`Edit note for ${note.centerName}`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteNote(note.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                          aria-label={`Delete note for ${note.centerName}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Recorded Alignment Strip */}
                    <dl className="mt-4 grid grid-cols-4 gap-2 py-2.5 border-y border-slate-100 text-center">
                      <div>
                        <dt className="text-[10px] font-mono uppercase text-slate-400">
                          Stand
                        </dt>
                        <dd className="font-mono tabular-nums text-xs font-semibold text-slate-900 mt-0.5">
                          Bd {note.standBoard}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[10px] font-mono uppercase text-slate-400">
                          Target
                        </dt>
                        <dd className="font-mono tabular-nums text-xs font-semibold text-slate-900 mt-0.5">
                          Bd {note.targetBoard}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[10px] font-mono uppercase text-slate-400">
                          Breakpoint
                        </dt>
                        <dd className="font-mono tabular-nums text-xs font-semibold text-amber-700 mt-0.5">
                          Bd {note.breakpointBoard}
                        </dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-[10px] font-mono uppercase text-slate-400">
                          Ball
                        </dt>
                        <dd
                          className="text-xs font-medium text-slate-900 mt-0.5 truncate"
                          title={note.ballUsed}
                        >
                          {note.ballUsed}
                        </dd>
                      </div>
                    </dl>

                    <p className="mt-3.5 text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                      {note.topographyAndMoves}
                    </p>
                  </div>

                  <div className="pt-2 flex items-center justify-end">
                    <button
                      type="button"
                      onClick={() => onOpenPattern(note.patternId)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-800 transition-colors cursor-pointer"
                    >
                      Load Pattern in Analyzer
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};
