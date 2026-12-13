import React from "react";
import { ScanLine, RotateCcw } from "lucide-react";
import type {
  BowlerProfile,
  BowlerStyleArchetype,
  LanePlayPlan,
  OilPattern,
  TransitionPhase,
} from "../types/bowling";
import { STYLE_PRESETS } from "../utils/lanePhysics";

interface BowlerControlsPanelProps {
  patterns: OilPattern[];
  activePattern: OilPattern;
  onSelectPattern: (id: string) => void;
  onOpenScanner: () => void;
  profile: BowlerProfile;
  onChangeProfile: (next: BowlerProfile) => void;
  transition: TransitionPhase;
  onChangeTransition: (next: TransitionPhase) => void;
  plan: LanePlayPlan;
}

export const BowlerControlsPanel: React.FC<BowlerControlsPanelProps> = ({
  patterns,
  activePattern,
  onSelectPattern,
  onOpenScanner,
  profile,
  onChangeProfile,
  transition,
  onChangeTransition,
  plan,
}) => {
  const applyStylePreset = (style: BowlerStyleArchetype) => {
    const preset = STYLE_PRESETS[style];
    onChangeProfile({
      ...profile,
      style,
      speedMph: preset.speedMph,
      revRate: preset.revRate,
      axisRotation: preset.axisRotation,
      axisTilt: preset.axisTilt,
    });
  };

  const resetDefaults = () => {
    applyStylePreset("tweener");
    onChangeTransition("fresh");
  };

  return (
    <aside className="w-full lg:w-[348px] shrink-0 space-y-5">
      {/* Pattern Selector Block */}
      <section className="bg-white border border-slate-200 rounded-md p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2 className="font-display text-sm font-semibold text-slate-900">
            Active Oil Pattern
          </h2>
          <button
            type="button"
            onClick={onOpenScanner}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ScanLine className="w-3.5 h-3.5" />
            Scan Sheet
          </button>
        </div>

        <label htmlFor="pattern-select" className="sr-only">
          Select Oil Pattern
        </label>
        <select
          id="pattern-select"
          value={activePattern.id}
          onChange={(e) => onSelectPattern(e.target.value)}
          className="w-full h-10 px-3 text-sm font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
        >
          {patterns.some((p) => p.isScanned) && (
            <optgroup label="Your Scanned Sheets">
              {patterns
                .filter((p) => p.isScanned)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.lengthFeet}&apos; · {p.ratioLabel})
                  </option>
                ))}
            </optgroup>
          )}
          <optgroup label="Researched Pattern Library">
            {patterns
              .filter((p) => !p.isScanned)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.lengthFeet}&apos; · {p.ratioLabel})
                </option>
              ))}
          </optgroup>
        </select>

        {/* Transition Phase Segmented Selector */}
        <div className="mt-4 pt-4 border-t border-slate-100">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-700">
              Lane Transition State
            </span>
            <span className="text-xs font-mono text-slate-400">
              {transition === "fresh"
                ? "Game 1"
                : transition === "transition"
                  ? "Games 2–3"
                  : "Games 4+"}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded border border-slate-200/70">
            {(
              [
                { id: "fresh", label: "Fresh" },
                { id: "transition", label: "Transition" },
                { id: "burn", label: "Burn" },
              ] as const
            ).map((phase) => (
              <button
                key={phase.id}
                type="button"
                onClick={() => onChangeTransition(phase.id)}
                className={`py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap cursor-pointer ${
                  transition === phase.id
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {phase.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Bowler Style Calibration Block */}
      <section className="bg-white border border-slate-200 rounded-md p-5">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h2 className="font-display text-sm font-semibold text-slate-900">
            Bowler Style Calibration
          </h2>
          <button
            type="button"
            onClick={resetDefaults}
            className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
            title="Reset to balanced tweener defaults"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
        </div>

        {/* Handedness */}
        <div className="mb-4">
          <span className="block text-xs font-medium text-slate-700 mb-1.5">
            Handedness
          </span>
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded border border-slate-200/70">
            {(
              [
                { id: "right", label: "Right-Handed" },
                { id: "left", label: "Left-Handed" },
              ] as const
            ).map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => onChangeProfile({ ...profile, handedness: h.id })}
                className={`py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap cursor-pointer ${
                  profile.handedness === h.id
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {h.label}
              </button>
            ))}
          </div>
        </div>

        {/* Style Archetype Presets */}
        <div className="mb-5">
          <span className="block text-xs font-medium text-slate-700 mb-1.5">
            Style Archetype
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            {(Object.keys(STYLE_PRESETS) as BowlerStyleArchetype[]).map((key) => {
              const active = profile.style === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => applyStylePreset(key)}
                  className={`px-3 py-2 text-xs font-medium rounded border text-left transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  {STYLE_PRESETS[key].label}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-slate-500 leading-relaxed">
            {STYLE_PRESETS[profile.style].summary}
          </p>
        </div>

        {/* Precision Sliders */}
        <div className="space-y-4 pt-4 border-t border-slate-100">
          {/* Speed */}
          <div>
            <div className="flex items-baseline justify-between mb-1.5">
              <label htmlFor="speed-slider" className="text-xs font-medium text-slate-700">
                Launch Speed
              </label>
              <span className="font-mono tabular-nums text-sm font-semibold text-slate-900">
                {profile.speedMph.toFixed(1)}{" "}
                <span className="text-[11px] font-normal text-slate-400">mph</span>
              </span>
            </div>
            <input
              id="speed-slider"
              type="range"
              min={12.0}
              max={20.5}
              step={0.1}
              value={profile.speedMph}
              onChange={(e) =>
                onChangeProfile({ ...profile, speedMph: parseFloat(e.target.value) })
              }
              className="w-full precision-slider"
            />
            <div className="flex justify-between text-[10px] font-mono text-slate-400 mt-1">
              <span>12.0</span>
              <span>16.5</span>
              <span>20.5</span>
            </div>
          </div>

          {/* Rev Rate */}
          <div>
            <div className="flex items-baseline justify-between mb-1.5">
              <label htmlFor="rev-slider" className="text-xs font-medium text-slate-700">
                Rev Rate
              </label>
              <span className="font-mono tabular-nums text-sm font-semibold text-slate-900">
                {profile.revRate}{" "}
                <span className="text-[11px] font-normal text-slate-400">rpm</span>
              </span>
            </div>
            <input
              id="rev-slider"
              type="range"
              min={150}
              max={550}
              step={5}
              value={profile.revRate}
              onChange={(e) =>
                onChangeProfile({ ...profile, revRate: parseInt(e.target.value, 10) })
              }
              className="w-full precision-slider"
            />
            <div className="flex justify-between text-[10px] font-mono text-slate-400 mt-1">
              <span>150</span>
              <span>350</span>
              <span>550</span>
            </div>
          </div>

          {/* Axis Rotation */}
          <div>
            <div className="flex items-baseline justify-between mb-1.5">
              <label htmlFor="rot-slider" className="text-xs font-medium text-slate-700">
                Axis Rotation
              </label>
              <span className="font-mono tabular-nums text-sm font-semibold text-slate-900">
                {profile.axisRotation}
                <span className="text-[11px] font-normal text-slate-400">°</span>
              </span>
            </div>
            <input
              id="rot-slider"
              type="range"
              min={15}
              max={75}
              step={1}
              value={profile.axisRotation}
              onChange={(e) =>
                onChangeProfile({
                  ...profile,
                  axisRotation: parseInt(e.target.value, 10),
                })
              }
              className="w-full precision-slider"
            />
            <div className="flex justify-between text-[10px] font-mono text-slate-400 mt-1">
              <span>15° End-over-end</span>
              <span>75° Side-roll</span>
            </div>
          </div>

          {/* Axis Tilt */}
          <div>
            <div className="flex items-baseline justify-between mb-1.5">
              <label htmlFor="tilt-slider" className="text-xs font-medium text-slate-700">
                Axis Tilt
              </label>
              <span className="font-mono tabular-nums text-sm font-semibold text-slate-900">
                {profile.axisTilt}
                <span className="text-[11px] font-normal text-slate-400">°</span>
              </span>
            </div>
            <input
              id="tilt-slider"
              type="range"
              min={5}
              max={25}
              step={1}
              value={profile.axisTilt}
              onChange={(e) =>
                onChangeProfile({
                  ...profile,
                  axisTilt: parseInt(e.target.value, 10),
                })
              }
              className="w-full precision-slider"
            />
          </div>

          {/* Lane Surface */}
          <div className="pt-2">
            <span className="block text-xs font-medium text-slate-700 mb-1.5">
              Center Lane Surface
            </span>
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded border border-slate-200/70">
              {(
                [
                  { id: "synthetic", label: "Synthetic" },
                  { id: "wood", label: "Wood (Higher Friction)" },
                ] as const
              ).map((surf) => (
                <button
                  key={surf.id}
                  type="button"
                  onClick={() => onChangeProfile({ ...profile, laneSurface: surf.id })}
                  className={`py-1.5 px-2 text-xs font-medium rounded-sm transition-colors truncate cursor-pointer ${
                    profile.laneSurface === surf.id
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {surf.id === "synthetic" ? "Synthetic" : "Wood"}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Computed Speed-to-Rev Match Readout */}
        <div className="mt-5 pt-4 border-t border-slate-200">
          <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
            Speed-to-Rev Classification
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="font-display text-sm font-semibold text-slate-900">
              {plan.matchClass}
            </span>
            <span className="font-mono tabular-nums text-xs text-slate-500">
              Index {plan.matchScore > 0 ? `+${plan.matchScore}` : plan.matchScore}
            </span>
          </div>
        </div>
      </section>
    </aside>
  );
};
