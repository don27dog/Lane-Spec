import React from "react";
import type {
  BowlerProfile,
  LanePlayPlan,
  OilPattern,
  PairNote,
  TransitionPhase,
} from "../types/bowling";
import { ShotTroubleshooter } from "./ShotTroubleshooter";
import { ActivePatternNotesSection } from "./PairNotebookView";

interface AnalysisBreakdownProps {
  pattern: OilPattern;
  profile: BowlerProfile;
  plan: LanePlayPlan;
  transition: TransitionPhase;
  pairNotes: PairNote[];
  onLogMoveToNotebook: (prefill: {
    standBoard: string;
    targetBoard: string;
    breakpointBoard: string;
    noteText: string;
  }) => void;
  onAddPairNote: () => void;
  onEditPairNote: (note: PairNote) => void;
  onDeletePairNote: (id: string) => void;
  onOpenFullNotebook: () => void;
}

export const AnalysisBreakdown: React.FC<AnalysisBreakdownProps> = ({
  pattern,
  profile,
  plan,
  transition,
  pairNotes,
  onLogMoveToNotebook,
  onAddPairNote,
  onEditPairNote,
  onDeletePairNote,
  onOpenFullNotebook,
}) => {
  const gutterLabel = profile.handedness === "right" ? "from right" : "from left";

  return (
    <div className="space-y-6">
      {/* 1. Primary Lane Play Blueprint (4-Column Tabular Telemetry Strip) */}
      <section className="bg-white border border-slate-200 rounded-md">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-sm font-semibold text-slate-900">
            Recommended Alignment & Target Blueprint
          </h2>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>{plan.matchClass}</span>
            <span aria-hidden="true">·</span>
            <span>
              {transition === "fresh"
                ? "Fresh Oil"
                : transition === "transition"
                  ? "Mid-Block Transition"
                  : "Heavy Burn"}
            </span>
            <span aria-hidden="true">·</span>
            <span>{profile.laneSurface === "wood" ? "Wood Surface" : "Synthetic Surface"}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 xl:grid-cols-4 divide-y xl:divide-y-0 xl:divide-x divide-slate-200">
          {/* Stand & Laydown */}
          <div className="p-5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              Stand (Slide Foot)
            </div>
            <div className="mt-1.5 flex items-baseline">
              <span className="font-mono tabular-nums text-2xl font-bold text-slate-900">
                {plan.standBoard}
              </span>
              <span className="ml-1.5 text-xs font-mono text-slate-400">
                bd {gutterLabel}
              </span>
            </div>
            <div className="mt-1.5 text-xs text-slate-500 font-mono tabular-nums">
              Laydown: board {plan.laydownBoard}
            </div>
          </div>

          {/* Target at Arrows */}
          <div className="p-5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              Target at Arrows (15&apos;)
            </div>
            <div className="mt-1.5 flex items-baseline">
              <span className="font-mono tabular-nums text-2xl font-bold text-slate-900">
                {plan.targetArrowsBoard}
              </span>
              <span className="ml-1.5 text-xs font-mono text-slate-400">
                bd {gutterLabel}
              </span>
            </div>
            <div className="mt-1.5 text-xs text-slate-500 font-mono tabular-nums">
              Miss room: ±{(plan.missRoomBoards / 2).toFixed(1)} boards
            </div>
          </div>

          {/* Expected Breakpoint */}
          <div className="p-5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              Expected Breakpoint
            </div>
            <div className="mt-1.5 flex items-baseline">
              <span className="font-mono tabular-nums text-2xl font-bold text-amber-700">
                {plan.breakpointBoard}
              </span>
              <span className="ml-1.5 text-xs font-mono text-slate-400">
                bd @ {plan.breakpointDistanceFt} ft
              </span>
            </div>
            <div className="mt-1.5 text-xs text-slate-500 font-mono tabular-nums">
              Rule of 31 base: bd {plan.ruleOf31Board}
            </div>
          </div>

          {/* Entry Angle & Shape */}
          <div className="p-5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              Pocket Entry Angle
            </div>
            <div className="mt-1.5 flex items-baseline">
              <span className="font-mono tabular-nums text-2xl font-bold text-slate-900">
                {plan.entryAngleDeg.toFixed(1)}°
              </span>
              <span className="ml-1.5 text-xs font-mono text-slate-400">
                {plan.entryAngleDeg >= 4.0 && plan.entryAngleDeg <= 6.2
                  ? "Optimal"
                  : plan.entryAngleDeg < 4.0
                    ? "Straight"
                    : "Steep"}
              </span>
            </div>
            <div className="mt-1.5 text-xs text-slate-500 font-mono tabular-nums">
              Roll phase: {plan.hookEndFt}–60 ft
            </div>
          </div>
        </div>
      </section>

      {/* 2. Custom Ball Motion & Arsenal Recommendations */}
      <section className="bg-white border border-slate-200 rounded-md">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Custom Ball Motion Recommendations
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Target shape: <span className="text-slate-800 font-medium">{plan.shapeLabel}</span>
            </p>
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-500">
            {profile.speedMph.toFixed(1)} mph · {profile.revRate} rpm · {profile.axisRotation}° rot
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          {plan.ballRecommendations.map((rec, index) => (
            <div key={rec.slot} className="p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                    0{index + 1}. {rec.slot}
                  </span>
                </div>

                <h3 className="mt-1.5 font-display text-base font-semibold text-slate-900">
                  {rec.coverstock}
                </h3>
                <p className="text-xs text-blue-700 font-medium mt-0.5">
                  {rec.motionShape}
                </p>

                <dl className="mt-4 space-y-2 text-xs border-t border-slate-100 pt-3">
                  <div className="flex justify-between gap-3">
                    <dt className="text-slate-500 shrink-0">Core</dt>
                    <dd className="text-slate-900 font-medium text-right">
                      {rec.coreType}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-slate-500 shrink-0">RG / Diff</dt>
                    <dd className="font-mono tabular-nums text-slate-800 text-right">
                      {rec.rgDiffSpec}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-slate-500 shrink-0">Surface</dt>
                    <dd className="font-mono text-slate-900 font-medium text-right">
                      {rec.surfaceFinish}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-slate-500 shrink-0">Layout Hint</dt>
                    <dd className="font-mono text-slate-700 text-right">
                      {rec.layoutHint}
                    </dd>
                  </div>
                </dl>

                <p className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-600 leading-relaxed">
                  {rec.rationale}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Live Shot Troubleshooter ("What Did My Ball Do?") */}
      <ShotTroubleshooter
        pattern={pattern}
        profile={profile}
        plan={plan}
        transition={transition}
        onLogMoveToNotebook={onLogMoveToNotebook}
      />

      {/* 4. Inline Center & Pair Notebook for Active Pattern */}
      <ActivePatternNotesSection
        pattern={pattern}
        notes={pairNotes}
        onAddNote={onAddPairNote}
        onEditNote={onEditPairNote}
        onDeleteNote={onDeletePairNote}
        onOpenFullNotebook={onOpenFullNotebook}
      />
    </div>
  );
};
