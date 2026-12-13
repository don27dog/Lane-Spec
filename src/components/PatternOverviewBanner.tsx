import React from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import type { LanePlayPlan, OilPattern } from "../types/bowling";

interface PatternOverviewBannerProps {
  pattern: OilPattern;
  plan: LanePlayPlan;
  expanded: boolean;
  onToggleExpanded: () => void;
}

export const PatternOverviewBanner: React.FC<PatternOverviewBannerProps> = ({
  pattern,
  plan,
  expanded,
  onToggleExpanded,
}) => {
  return (
    <section className="bg-white border border-slate-200 rounded-md overflow-hidden">
      {/* Top Identity & Telemetry Specs Bar */}
      <div className="p-5 flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>{pattern.category} Pattern</span>
            <span aria-hidden="true">·</span>
            <span>{pattern.organization}</span>
            <span aria-hidden="true">·</span>
            <span>
              {plan.lengthClass} / {plan.volumeClass} Volume
            </span>
            {pattern.isScanned && pattern.scannedAt && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-blue-700 font-medium">
                  Scanned {pattern.scannedAt}
                </span>
              </>
            )}
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 tracking-tight">
            {pattern.name}
          </h1>
        </div>

        {/* Key Oil Pattern Numbers + Expand Toggle */}
        <div className="flex flex-wrap items-end justify-between xl:justify-end gap-x-6 gap-y-3 border-t xl:border-t-0 pt-3 xl:pt-0 border-slate-100">
          <dl className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <div>
              <dt className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Length
              </dt>
              <dd className="font-mono tabular-nums text-lg font-semibold text-slate-900">
                {pattern.lengthFeet}
                <span className="text-xs font-normal text-slate-400 ml-1">ft</span>
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Volume
              </dt>
              <dd className="font-mono tabular-nums text-lg font-semibold text-slate-900">
                {pattern.volumeMl.toFixed(1)}
                <span className="text-xs font-normal text-slate-400 ml-1">mL</span>
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Ratio
              </dt>
              <dd className="font-mono tabular-nums text-lg font-semibold text-slate-900">
                {pattern.ratioLabel}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Fwd / Rev
              </dt>
              <dd className="font-mono tabular-nums text-lg font-semibold text-slate-900">
                {pattern.forwardPercent}/{pattern.reversePercent}
                <span className="text-xs font-normal text-slate-400 ml-0.5">%</span>
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Rule of 31
              </dt>
              <dd className="font-mono tabular-nums text-lg font-semibold text-amber-700">
                Bd {plan.ruleOf31Board}
              </dd>
            </div>
          </dl>

          <button
            type="button"
            onClick={onToggleExpanded}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-50 border border-slate-200 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-expanded={expanded}
          >
            {expanded ? (
              <>
                Hide Overview
                <ChevronUp className="w-3.5 h-3.5" />
              </>
            ) : (
              <>
                Show Overview
                <ChevronDown className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>
      </div>

      {/* Expanded Pattern Characteristics & Transition Overview */}
      {expanded && (
        <div className="border-t border-slate-200 bg-slate-50/40 grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          {/* Left 7 cols: Pattern Summary & Key Oil Characteristics */}
          <div className="lg:col-span-7 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <h2 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-500">
                Pattern Characteristics
              </h2>
              <span className="text-xs font-mono text-slate-500">
                Shape: {pattern.profileShape.replace("-", " ")} · Outside Friction:{" "}
                {pattern.outsideFriction}
              </span>
            </div>

            <p className="text-sm text-slate-700 leading-relaxed">
              {pattern.characteristicsSummary}
            </p>

            <ul className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs text-slate-700">
              {pattern.keyCharacteristics.map((item, i) => (
                <li key={i} className="flex items-start gap-2 leading-relaxed">
                  <span className="font-mono text-slate-400 shrink-0 mt-0.5">
                    0{i + 1}.
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Right 5 cols: Transition Profile + Scanned AI Readout */}
          <div className="lg:col-span-5 p-5 flex flex-col justify-between gap-4">
            {pattern.isScanned && pattern.aiCoachRecommendation ? (
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <h2 className="font-display text-xs font-semibold uppercase tracking-wider text-blue-700">
                    Scanned Sheet Coaching Readout
                  </h2>
                  {typeof pattern.confidence === "number" && (
                    <span className="font-mono tabular-nums text-xs text-slate-500">
                      {pattern.confidence}% confidence
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">
                  {pattern.aiCoachRecommendation}
                </p>
                {pattern.recommendedCoverstock && (
                  <div className="mt-2 text-xs text-slate-600">
                    <span className="text-slate-400 font-mono uppercase mr-1.5">
                      Suggested Cover:
                    </span>
                    <span className="font-medium text-slate-900">
                      {pattern.recommendedCoverstock}
                    </span>
                  </div>
                )}
              </div>
            ) : null}

            <div className={pattern.isScanned && pattern.aiCoachRecommendation ? "pt-3 border-t border-slate-200/80" : ""}>
              <h2 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Expected Transition Profile
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                {pattern.transitionNotes}
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
