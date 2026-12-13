import React, { useMemo, useState } from "react";
import { ArrowRight, Search, Trash2 } from "lucide-react";
import type { OilPattern, PatternCategory } from "../types/bowling";

interface PatternLibraryViewProps {
  patterns: OilPattern[];
  activePatternId: string;
  onSelectAndAnalyze: (id: string) => void;
  onDeleteScanned?: (id: string) => void;
  onlyScanned?: boolean;
  onOpenScanner: () => void;
}

export const PatternLibraryView: React.FC<PatternLibraryViewProps> = ({
  patterns,
  activePatternId,
  onSelectAndAnalyze,
  onDeleteScanned,
  onlyScanned = false,
  onOpenScanner,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<"All" | PatternCategory>("All");
  const [lengthFilter, setLengthFilter] = useState<"All" | "Short" | "Medium" | "Long">("All");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    return patterns.filter((p) => {
      if (onlyScanned && !p.isScanned) return false;
      if (!onlyScanned && categoryFilter !== "All" && p.category !== categoryFilter) {
        return false;
      }
      if (lengthFilter === "Short" && p.lengthFeet > 37) return false;
      if (lengthFilter === "Medium" && (p.lengthFeet < 38 || p.lengthFeet > 42)) return false;
      if (lengthFilter === "Long" && p.lengthFeet < 43) return false;

      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.organization.toLowerCase().includes(q) ||
          p.characteristicsSummary.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [patterns, onlyScanned, categoryFilter, lengthFilter, query]);

  if (onlyScanned && patterns.filter((p) => p.isScanned).length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-md p-12 text-center max-w-xl mx-auto my-8">
        <h2 className="font-display text-lg font-semibold text-slate-900">
          No Scanned Oil Pattern Sheets Yet
        </h2>
        <p className="text-sm text-slate-500 mt-2 leading-relaxed">
          Upload or photograph a Kegel, PBA, USBC, or league oil pattern graph to extract its length, volume, oil ratio, and custom lane-play plan. Scanned sheets are saved locally for quick reference during league or tournaments.
        </p>
        <button
          type="button"
          onClick={onOpenScanner}
          className="mt-6 px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded hover:bg-blue-700 transition-colors cursor-pointer"
        >
          Scan First Pattern Sheet
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            {onlyScanned ? "Saved Pattern Scans" : "Researched Oil Pattern Library"}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {onlyScanned
              ? "Oil pattern sheets extracted with vision analysis and saved to this device."
              : "Standard PBA Animal, USBC Championship, Kegel Challenge, and House Shot specifications."}
          </p>
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search patterns..."
            className="w-full h-9 pl-9 pr-3 text-xs text-slate-900 bg-white border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
        </div>
      </div>

      {/* Interactive Segmented Filters */}
      {!onlyScanned && (
        <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-slate-200">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded border border-slate-200/70">
            {(["All", "House", "Challenge", "Sport"] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap cursor-pointer ${
                  categoryFilter === cat
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded border border-slate-200/70">
            {(
              [
                { id: "All", label: "All Lengths" },
                { id: "Short", label: "Short (≤37')" },
                { id: "Medium", label: "Medium (38–42')" },
                { id: "Long", label: "Long (43'+)" },
              ] as const
            ).map((len) => (
              <button
                key={len.id}
                type="button"
                onClick={() => setLengthFilter(len.id)}
                className={`px-3 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap cursor-pointer ${
                  lengthFilter === len.id
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {len.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Pattern Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-md p-10 text-center text-sm text-slate-500">
          No oil patterns match your current filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((p) => {
            const isActive = p.id === activePatternId;
            return (
              <article
                key={p.id}
                className={`bg-white border rounded-md p-5 flex flex-col justify-between transition-colors ${
                  isActive ? "border-blue-600" : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <div>
                  {/* Quiet 1-line unboxed kicker */}
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <div className="flex items-center gap-1.5 truncate">
                      <span>{p.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{p.organization}</span>
                    </div>
                    {p.isScanned && onDeleteScanned && (
                      <button
                        type="button"
                        onClick={() => onDeleteScanned(p.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                        aria-label={`Delete ${p.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <h2 className="mt-1.5 font-display text-base font-semibold text-slate-900">
                    {p.name}
                  </h2>

                  {/* Mini Cross-Section SVG Spark-Bar */}
                  <div className="mt-3.5 h-12 flex items-end gap-[1.5px] bg-slate-50 border border-slate-200/80 rounded-sm px-1.5 pt-2 pb-1">
                    {Array.from({ length: 39 }, (_, i) => {
                      const bd = i + 1;
                      const edge = Math.min(bd, 40 - bd);
                      const val = p.crossSection20[edge - 1] ?? 50;
                      return (
                        <div
                          key={bd}
                          className="flex-1 bg-blue-600/75 rounded-t-[1px]"
                          style={{ height: `${Math.max(6, val)}%` }}
                        />
                      );
                    })}
                  </div>

                  {/* Tabular Specs Row */}
                  <dl className="mt-4 grid grid-cols-4 gap-2 py-2.5 border-y border-slate-100 text-center">
                    <div>
                      <dt className="text-[10px] font-mono uppercase text-slate-400">
                        Length
                      </dt>
                      <dd className="font-mono tabular-nums text-xs font-semibold text-slate-900 mt-0.5">
                        {p.lengthFeet}&apos;
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-mono uppercase text-slate-400">
                        Volume
                      </dt>
                      <dd className="font-mono tabular-nums text-xs font-semibold text-slate-900 mt-0.5">
                        {p.volumeMl.toFixed(1)} mL
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-mono uppercase text-slate-400">
                        Ratio
                      </dt>
                      <dd className="font-mono tabular-nums text-xs font-semibold text-slate-900 mt-0.5">
                        {p.ratioLabel}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-mono uppercase text-slate-400">
                        Rule 31
                      </dt>
                      <dd className="font-mono tabular-nums text-xs font-semibold text-amber-700 mt-0.5">
                        Bd {Math.max(3, p.lengthFeet - 31)}
                      </dd>
                    </div>
                  </dl>

                  <p className="mt-3 text-xs text-slate-600 leading-relaxed line-clamp-3">
                    {p.characteristicsSummary}
                  </p>
                </div>

                <div className="mt-4 pt-3 flex items-center justify-between">
                  <span className="text-[11px] font-mono text-slate-400">
                    {p.forwardPercent}% Fwd / {p.reversePercent}% Rev
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectAndAnalyze(p.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-800 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {isActive ? "View Active Plan" : "Open in Analyzer"}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
