import React, { useMemo, useState } from "react";
import { NotebookPen } from "lucide-react";
import type {
  BowlerProfile,
  LanePlayPlan,
  OilPattern,
  ShotSymptomId,
  TransitionPhase,
} from "../types/bowling";
import {
  diagnoseShotReaction,
  getShotSymptomOptions,
} from "../utils/shotTroubleshooter";

interface ShotTroubleshooterProps {
  pattern: OilPattern;
  profile: BowlerProfile;
  plan: LanePlayPlan;
  transition: TransitionPhase;
  onLogMoveToNotebook: (prefill: {
    standBoard: string;
    targetBoard: string;
    breakpointBoard: string;
    noteText: string;
  }) => void;
}

export const ShotTroubleshooter: React.FC<ShotTroubleshooterProps> = ({
  pattern,
  profile,
  plan,
  transition,
  onLogMoveToNotebook,
}) => {
  const [selectedSymptom, setSelectedSymptom] =
    useState<ShotSymptomId>("flat-corner");

  const options = useMemo(
    () => getShotSymptomOptions(profile.handedness),
    [profile.handedness]
  );

  const diagnosis = useMemo(
    () =>
      diagnoseShotReaction(selectedSymptom, pattern, profile, plan, transition),
    [selectedSymptom, pattern, profile, plan, transition]
  );

  const standDelta = Math.round((diagnosis.nextStandBoard - plan.standBoard) * 10) / 10;
  const targetDelta =
    Math.round((diagnosis.nextTargetBoard - plan.targetArrowsBoard) * 10) / 10;

  const formatDelta = (delta: number) => {
    if (delta === 0) return "Hold";
    const dir =
      profile.handedness === "right"
        ? delta > 0
          ? "L"
          : "R"
        : delta > 0
          ? "R"
          : "L";
    return `${Math.abs(delta)} ${dir}`;
  };

  return (
    <section className="bg-white border border-slate-200 rounded-md overflow-hidden">
      {/* Header */}
      <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-sm font-semibold text-slate-900">
            Live Shot Troubleshooter — What Did My Ball Do?
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Select your pin leave or ball reaction for an exact move calibrated to{" "}
            {pattern.name} and your{" "}
            {profile.handedness === "right" ? "right-handed" : "left-handed"} line.
          </p>
        </div>
        <span className="text-xs font-mono text-slate-400">
          Base: ST {plan.standBoard} / TGT {plan.targetArrowsBoard}
        </span>
      </div>

      {/* 8-Button Diagnostic Selector Grid */}
      <div className="p-5 border-b border-slate-200 bg-slate-50/40">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {options.map((opt) => {
            const active = selectedSymptom === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSelectedSymptom(opt.id)}
                className={`px-3 py-2.5 rounded border text-left transition-colors cursor-pointer ${
                  active
                    ? "bg-slate-900 border-slate-900 text-white"
                    : "bg-white border-slate-200 text-slate-800 hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <div className="text-xs font-semibold truncate">{opt.label}</div>
                <div
                  className={`text-[11px] mt-0.5 truncate ${
                    active ? "text-slate-300" : "text-slate-500"
                  }`}
                >
                  {opt.sublabel}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Calibrated Fix Prescription */}
      <div className="p-5 space-y-5">
        {/* Diagnosis Summary Row + Exact Next Board Numbers */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-semibold text-slate-900">
                {diagnosis.label}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-amber-700 font-medium">
                {diagnosis.shortTag}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-slate-600 leading-relaxed max-w-3xl">
              {diagnosis.physicsCause}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 shrink-0">
            <div className="flex items-center gap-4">
              <div>
                <div className="text-[10px] font-mono uppercase text-slate-400">
                  Next Stand
                </div>
                <div className="font-mono tabular-nums text-base font-bold text-slate-900">
                  Bd {diagnosis.nextStandBoard}
                  <span className="ml-1.5 text-[11px] font-medium text-blue-700">
                    ({formatDelta(standDelta)})
                  </span>
                </div>
              </div>
              <div>
                <div className="text-[10px] font-mono uppercase text-slate-400">
                  Next Target
                </div>
                <div className="font-mono tabular-nums text-base font-bold text-slate-900">
                  Bd {diagnosis.nextTargetBoard}
                  <span className="ml-1.5 text-[11px] font-medium text-blue-700">
                    ({formatDelta(targetDelta)})
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                onLogMoveToNotebook({
                  standBoard: String(diagnosis.nextStandBoard),
                  targetBoard: String(diagnosis.nextTargetBoard),
                  breakpointBoard: String(plan.breakpointBoard),
                  noteText: diagnosis.quickNoteTemplate,
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded hover:border-blue-500 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <NotebookPen className="w-3.5 h-3.5" />
              Log Move
            </button>
          </div>
        </div>

        {/* 3-Column Actionable Fix Breakdown */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
              01. Alignment Move
            </div>
            <p className="text-slate-700 leading-relaxed">
              {diagnosis.alignmentMove}
            </p>
          </div>

          <div className="md:border-l md:border-slate-100 md:pl-5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
              02. Physical Adjustment
            </div>
            <p className="text-slate-700 leading-relaxed">
              {diagnosis.physicalTweak}
            </p>
          </div>

          <div className="md:border-l md:border-slate-100 md:pl-5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
              03. Ball & Surface Move
            </div>
            <p className="text-slate-700 leading-relaxed">
              {diagnosis.equipmentTweak}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
