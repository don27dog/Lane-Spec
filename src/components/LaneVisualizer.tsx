import React, { useMemo, useState } from "react";
import type {
  BowlerProfile,
  LanePlayPlan,
  OilPattern,
  TransitionPhase,
} from "../types/bowling";
import { sampleOilAt } from "../utils/lanePhysics";

interface LaneVisualizerProps {
  pattern: OilPattern;
  profile: BowlerProfile;
  plan: LanePlayPlan;
  transition: TransitionPhase;
}

interface HoverProbe {
  foot: number;
  bowlerBoard: number;
  oilUnits: number;
  zone: "Heads" | "Midlane" | "Backend";
  svgX: number;
  svgY: number;
}

// SVG Coordinate constants (Horizontal lane: Approach on left -> Pins on right)
const SVG_W = 980;
const SVG_H = 340;
const APPROACH_X = 24;
const APPROACH_W = 104;
const FOUL_X = APPROACH_X + APPROACH_W; // 128
const LANE_W = 780; // 60 feet -> 13 px per foot
const PINDECK_X = FOUL_X + LANE_W; // 908
const LANE_TOP = 54;
const LANE_H = 234; // 39 boards -> 6 px per board
const LANE_BOTTOM = LANE_TOP + LANE_H;

function footToX(foot: number): number {
  return FOUL_X + (foot / 60) * LANE_W;
}

/**
 * Converts a board counted from the bowler's gutter (1 = bowler's outside gutter, 20 = center, 39 = opposite gutter)
 * into vertical SVG Y coordinate.
 * Right-Handed: Board 1 is at the BOTTOM (right side looking down the lane from left to right).
 * Left-Handed: Board 1 is at the TOP (left side looking down the lane from left to right).
 */
function bowlerBoardToY(board: number, handedness: "right" | "left"): number {
  const clamped = Math.max(0.5, Math.min(39.5, board));
  if (handedness === "right") {
    return LANE_BOTTOM - ((clamped - 0.5) / 39) * LANE_H;
  }
  return LANE_TOP + ((clamped - 0.5) / 39) * LANE_H;
}

function yToBowlerBoard(y: number, handedness: "right" | "left"): number {
  const norm = Math.max(0, Math.min(1, (y - LANE_TOP) / LANE_H));
  if (handedness === "right") {
    return Math.max(1, Math.min(39, Math.round((1 - norm) * 39 + 0.5)));
  }
  return Math.max(1, Math.min(39, Math.round(norm * 39 + 0.5)));
}

export const LaneVisualizer: React.FC<LaneVisualizerProps> = ({
  pattern,
  profile,
  plan,
  transition,
}) => {
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [showTrajectory, setShowTrajectory] = useState(true);
  const [showPhases, setShowPhases] = useState(true);
  const [showMissRoom, setShowMissRoom] = useState(true);
  const [probe, setProbe] = useState<HoverProbe | null>(null);
  const [hoveredCrossBoard, setHoveredCrossBoard] = useState<number | null>(null);

  // Precompute oil heatmap cells (30 columns x 13 merged lateral bands = 390 crisp rects for ultra-fast rendering)
  const heatmapCells = useMemo(() => {
    const cells: Array<{
      x: number;
      y: number;
      w: number;
      h: number;
      oil: number;
    }> = [];
    const ftStep = 2; // 2-ft longitudinal resolution
    const bdStep = 1; // 1-board lateral resolution for surgical accuracy

    for (let ft = 0; ft < 60; ft += ftStep) {
      if (ft > pattern.lengthFeet + 3) continue;
      const x = footToX(ft);
      const w = (ftStep / 60) * LANE_W + 0.4;

      for (let b = 1; b <= 39; b += bdStep) {
        const oil = sampleOilAt(pattern, b, ft + ftStep * 0.5, transition);
        if (oil < 4) continue;
        const y = LANE_TOP + ((b - 1) / 39) * LANE_H;
        const h = (bdStep / 39) * LANE_H + 0.3;
        cells.push({ x, y, w, h, oil });
      }
    }
    return cells;
  }, [pattern, transition]);

  // Compute key coordinates along the bowler's path
  const coords = useMemo(() => {
    const hand = profile.handedness;
    const standX = APPROACH_X + 26;
    const standY = bowlerBoardToY(plan.standBoard, hand);

    const laydownX = footToX(0);
    const laydownY = bowlerBoardToY(plan.laydownBoard, hand);

    const arrowsX = footToX(15);
    const arrowsY = bowlerBoardToY(plan.targetArrowsBoard, hand);

    const bpX = footToX(plan.breakpointDistanceFt);
    const bpY = bowlerBoardToY(plan.breakpointBoard, hand);

    // 1-3 pocket for RH is 17.5 board from right; 1-2 pocket for LH is 17.5 board from left
    const pocketX = footToX(60);
    const pocketY = bowlerBoardToY(17.5, hand);

    const skidEndX = footToX(plan.skidEndFt);
    // Point along straight line from laydown -> arrows -> breakpoint at skidEndFt
    const skidT = plan.skidEndFt / Math.max(plan.breakpointDistanceFt, 1);
    const skidEndY = laydownY + (bpY - laydownY) * skidT;

    const hookEndX = footToX(plan.hookEndFt);
    const hookT =
      (plan.hookEndFt - plan.breakpointDistanceFt) /
      Math.max(60 - plan.breakpointDistanceFt, 1);
    const hookEndY =
      bpY + (pocketY - bpY) * Math.min(1, Math.max(0.2, hookT * 0.85));

    // Smooth SVG path segments for Skid, Hook, Roll
    const skidPath = `M ${laydownX} ${laydownY} L ${arrowsX} ${arrowsY} L ${skidEndX} ${skidEndY}`;
    // Hook curves from skidEnd through breakpoint toward hookEnd
    const hookPath = `M ${skidEndX} ${skidEndY} Q ${bpX} ${bpY} ${hookEndX} ${hookEndY}`;
    // Roll drives cleanly from hookEnd into pocket
    const rollPath = `M ${hookEndX} ${hookEndY} L ${pocketX} ${pocketY}`;

    // Miss room envelope polygon around arrows & breakpoint
    const halfMissPx = ((plan.missRoomBoards * 0.5) / 39) * LANE_H;
    const missPoly = [
      `${laydownX},${laydownY - 3}`,
      `${arrowsX},${arrowsY - halfMissPx}`,
      `${bpX},${bpY - halfMissPx * 1.15}`,
      `${pocketX},${pocketY - 5}`,
      `${pocketX},${pocketY + 5}`,
      `${bpX},${bpY + halfMissPx * 1.15}`,
      `${arrowsX},${arrowsY + halfMissPx}`,
      `${laydownX},${laydownY + 3}`,
    ].join(" ");

    return {
      standX,
      standY,
      laydownX,
      laydownY,
      arrowsX,
      arrowsY,
      bpX,
      bpY,
      pocketX,
      pocketY,
      skidEndX,
      skidEndY,
      hookEndX,
      hookEndY,
      skidPath,
      hookPath,
      rollPath,
      missPoly,
    };
  }, [plan, profile.handedness]);

  // 10-Pin triangle positions at Pin Deck (boards 20 center, spaced ~12 in = ~11.2 boards between pins horizontally)
  const pins = useMemo(() => {
    // Standard 4 rows behind 60 ft head pin: 1, 2-3, 4-5-6, 7-8-9-10
    const rowOffsetsFt = [0, 0.86, 1.73, 2.6];
    const pinBoards: Array<{ row: number; board: number; num: number }> = [
      { row: 0, board: 20, num: 1 },
      { row: 1, board: 14.5, num: 3 },
      { row: 1, board: 25.5, num: 2 },
      { row: 2, board: 9, num: 6 },
      { row: 2, board: 20, num: 5 },
      { row: 2, board: 31, num: 4 },
      { row: 3, board: 3.5, num: 10 },
      { row: 3, board: 14.5, num: 9 },
      { row: 3, board: 25.5, num: 8 },
      { row: 3, board: 36.5, num: 7 },
    ];
    return pinBoards.map((p) => ({
      ...p,
      cx: PINDECK_X + 6 + rowOffsetsFt[p.row] * 14,
      cy: bowlerBoardToY(p.board, "right"),
    }));
  }, []);

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = SVG_W / rect.width;
    const scaleY = SVG_H / rect.height;
    const svgX = (e.clientX - rect.left) * scaleX;
    const svgY = (e.clientY - rect.top) * scaleY;

    if (
      svgX < FOUL_X ||
      svgX > PINDECK_X ||
      svgY < LANE_TOP ||
      svgY > LANE_BOTTOM
    ) {
      setProbe(null);
      return;
    }

    const foot = Math.max(0, Math.min(60, Math.round(((svgX - FOUL_X) / LANE_W) * 60)));
    const bowlerBoard = yToBowlerBoard(svgY, profile.handedness);
    const oilUnits = sampleOilAt(pattern, bowlerBoard, foot, transition);
    const zone: HoverProbe["zone"] =
      foot <= 18 ? "Heads" : foot <= pattern.lengthFeet ? "Midlane" : "Backend";

    setProbe({ foot, bowlerBoard, oilUnits, zone, svgX, svgY });
  };

  // Full 39-board cross section for bottom profile chart
  const crossSection39 = useMemo(() => {
    return Array.from({ length: 39 }, (_, i) => {
      const boardFromBowlerGutter = i + 1; // 1..39
      const distFromEdge = Math.min(boardFromBowlerGutter, 40 - boardFromBowlerGutter);
      const oil = pattern.crossSection20[distFromEdge - 1] ?? 50;
      return { board: boardFromBowlerGutter, oil };
    });
  }, [pattern]);

  return (
    <div className="bg-white border border-slate-200 rounded-md">
      {/* Visualizer Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 border-b border-slate-200">
        <div className="flex items-center gap-3 min-w-0">
          <h2 className="font-display text-sm font-semibold text-slate-900 whitespace-nowrap">
            Interactive 60-Foot Lane Schematic
          </h2>
          <span className="text-xs text-slate-400" aria-hidden="true">
            ·
          </span>
          <span className="text-xs text-slate-500 truncate">
            {profile.handedness === "right"
              ? "Right-Handed View (Board 1 bottom)"
              : "Left-Handed View (Board 1 top)"}
          </span>
        </div>

        {/* Layer toggles (interactive segmented controls) */}
        <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded border border-slate-200/80">
          {[
            { label: "Oil Map", active: showHeatmap, toggle: () => setShowHeatmap((v) => !v) },
            { label: "Ball Path", active: showTrajectory, toggle: () => setShowTrajectory((v) => !v) },
            { label: "Phases", active: showPhases, toggle: () => setShowPhases((v) => !v) },
            { label: "Miss Room", active: showMissRoom, toggle: () => setShowMissRoom((v) => !v) },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.toggle}
              className={`px-2.5 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                item.active
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Live Crosshair Telemetry Readout Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-2 bg-slate-50/70 border-b border-slate-200/80 text-xs">
        <div className="flex flex-wrap items-center gap-4 text-slate-600">
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="inline-block w-3 h-2 rounded-[1px] bg-blue-600/80" />
            Heavy Oil
          </span>
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="inline-block w-3 h-2 rounded-[1px] bg-blue-300/60" />
            Light Oil
          </span>
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="inline-block w-3 h-2 rounded-[1px] bg-amber-100 border border-amber-300/80" />
            Dry Friction
          </span>
          <span className="text-slate-300" aria-hidden="true">
            |
          </span>
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="inline-block w-3 h-0.5 bg-slate-800" />
            Skid
          </span>
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="inline-block w-3 h-0.5 bg-amber-600" />
            Hook
          </span>
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="inline-block w-3 h-0.5 bg-emerald-600" />
            Roll
          </span>
        </div>

        <div className="font-mono tabular-nums text-slate-700 whitespace-nowrap">
          {probe ? (
            <span>
              <span className="text-slate-400">DIST</span> {probe.foot} ft
              <span className="mx-2 text-slate-300">/</span>
              <span className="text-slate-400">BD</span> {probe.bowlerBoard}
              <span className="mx-2 text-slate-300">/</span>
              <span className="text-slate-400">OIL</span> {probe.oilUnits} u
              <span className="mx-2 text-slate-300">/</span>
              <span className="text-slate-600">{probe.zone}</span>
            </span>
          ) : (
            <span className="text-slate-400">
              Hover lane to inspect board & oil depth
            </span>
          )}
        </div>
      </div>

      {/* Main SVG Bowling Lane Canvas */}
      <div className="px-4 py-4 overflow-x-auto">
        <svg
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          className="w-full min-w-[720px] h-auto select-none cursor-crosshair"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setProbe(null)}
          role="img"
          aria-label={`Interactive bowling lane oil map for ${pattern.name}`}
        >
          <defs>
            {/* Subtle maple wood grain base */}
            <linearGradient id="mapleBase" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#FDF6E7" />
              <stop offset="65%" stopColor="#FBF1DC" />
              <stop offset="100%" stopColor="#F7E8C8" />
            </linearGradient>
            <linearGradient id="approachWood" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#F1F5F9" />
              <stop offset="100%" stopColor="#E2E8F0" />
            </linearGradient>
          </defs>

          {/* Top & Bottom Gutter Channels */}
          <rect
            x={FOUL_X}
            y={LANE_TOP - 14}
            width={LANE_W + 52}
            height={14}
            fill="#E2E8F0"
            stroke="#CBD5E1"
            strokeWidth={0.75}
          />
          <rect
            x={FOUL_X}
            y={LANE_BOTTOM}
            width={LANE_W + 52}
            height={14}
            fill="#E2E8F0"
            stroke="#CBD5E1"
            strokeWidth={0.75}
          />

          {/* Approach Zone */}
          <rect
            x={APPROACH_X}
            y={LANE_TOP}
            width={APPROACH_W}
            height={LANE_H}
            fill="url(#approachWood)"
            stroke="#CBD5E1"
            strokeWidth={1}
          />
          <text
            x={APPROACH_X + APPROACH_W / 2}
            y={LANE_TOP - 18}
            textAnchor="middle"
            className="fill-slate-500 text-[10px] font-mono"
          >
            APPROACH
          </text>

          {/* Approach alignment dots (boards 5, 10, 15, 20, 25, 30, 35) */}
          {[5, 10, 15, 20, 25, 30, 35].map((bd) => (
            <circle
              key={`app-dot-${bd}`}
              cx={FOUL_X - 24}
              cy={bowlerBoardToY(bd, profile.handedness)}
              r={bd === 20 ? 2.5 : 1.75}
              fill="#64748B"
            />
          ))}

          {/* Main Maple Lane Surface (0 to 60 ft + Pin Deck) */}
          <rect
            x={FOUL_X}
            y={LANE_TOP}
            width={LANE_W + 52}
            height={LANE_H}
            fill="url(#mapleBase)"
            stroke="#94A3B8"
            strokeWidth={1}
          />

          {/* Subtle board lines every 5 boards */}
          {[5, 10, 15, 20, 25, 30, 35].map((bd) => {
            const y = bowlerBoardToY(bd, profile.handedness);
            return (
              <g key={`board-line-${bd}`}>
                <line
                  x1={FOUL_X}
                  y1={y}
                  x2={PINDECK_X}
                  y2={y}
                  stroke={bd === 20 ? "rgba(15,23,42,0.16)" : "rgba(15,23,42,0.08)"}
                  strokeWidth={bd === 20 ? 1 : 0.75}
                  strokeDasharray={bd === 20 ? "4 4" : undefined}
                />
                {/* Board number tick on approach left edge */}
                <text
                  x={APPROACH_X - 6}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-slate-400 text-[9px] font-mono"
                >
                  {bd}
                </text>
              </g>
            );
          })}

          {/* Board-by-Board Oil Density Heatmap */}
          {showHeatmap && (
            <g>
              {heatmapCells.map((c, idx) => {
                // Smooth calibrated Cobalt oil density scale
                const alpha = Math.min(0.84, (c.oil / 100) * 0.82);
                return (
                  <rect
                    key={idx}
                    x={c.x}
                    y={c.y}
                    width={c.w}
                    height={c.h}
                    fill={`rgba(37, 99, 235, ${alpha.toFixed(3)})`}
                  />
                );
              })}
            </g>
          )}

          {/* Foul Line */}
          <line
            x1={FOUL_X}
            y1={LANE_TOP - 14}
            x2={FOUL_X}
            y2={LANE_BOTTOM + 14}
            stroke="#0F172A"
            strokeWidth={2.5}
          />

          {/* Targeting Arrows at 15 ft (Boards 5, 10, 15, 20, 25, 30, 35) */}
          {[5, 10, 15, 20, 25, 30, 35].map((bd) => {
            const ax = footToX(15);
            const ay = bowlerBoardToY(bd, profile.handedness);
            return (
              <polygon
                key={`arrow-${bd}`}
                points={`${ax - 5},${ay - 2.6} ${ax + 4},${ay} ${ax - 5},${ay + 2.6}`}
                fill="#0F172A"
                opacity={0.78}
              />
            );
          })}

          {/* Downlane Range Finders (34-43 ft on boards 10, 15, 25, 30) */}
          {[10, 15, 25, 30].map((bd) => {
            const ry = bowlerBoardToY(bd, profile.handedness);
            const rxStart = footToX(bd === 15 || bd === 25 ? 40 : 34);
            return (
              <line
                key={`rf-${bd}`}
                x1={rxStart}
                y1={ry}
                x2={rxStart + 36}
                y2={ry}
                stroke="#334155"
                strokeWidth={1.6}
                opacity={0.45}
              />
            );
          })}

          {/* Oil Pattern Cutoff Line */}
          <line
            x1={footToX(pattern.lengthFeet)}
            y1={LANE_TOP - 16}
            x2={footToX(pattern.lengthFeet)}
            y2={LANE_BOTTOM + 16}
            stroke="#1D4ED8"
            strokeWidth={1.5}
            strokeDasharray="4 3"
          />
          <text
            x={footToX(pattern.lengthFeet)}
            y={LANE_TOP - 22}
            textAnchor="middle"
            className="fill-blue-700 text-[10px] font-mono font-semibold"
          >
            OIL END {pattern.lengthFeet}&apos;
          </text>

          {/* Distance Foot Ticks along bottom */}
          {[0, 15, 30, 45, 60].map((ft) => (
            <g key={`ft-${ft}`}>
              <line
                x1={footToX(ft)}
                y1={LANE_BOTTOM + 14}
                x2={footToX(ft)}
                y2={LANE_BOTTOM + 20}
                stroke="#94A3B8"
                strokeWidth={1}
              />
              <text
                x={footToX(ft)}
                y={LANE_BOTTOM + 32}
                textAnchor="middle"
                className="fill-slate-500 text-[10px] font-mono"
              >
                {ft === 0 ? "0' FOUL" : ft === 15 ? "15' ARROWS" : ft === 60 ? "60' PINS" : `${ft}'`}
              </text>
            </g>
          ))}

          {/* Skid / Hook / Roll Phase Brackets */}
          {showPhases && (
            <g>
              {/* Skid bracket */}
              <line
                x1={footToX(0)}
                y1={20}
                x2={footToX(plan.skidEndFt) - 3}
                y2={20}
                stroke="#475569"
                strokeWidth={2}
              />
              <text
                x={(footToX(0) + footToX(plan.skidEndFt)) / 2}
                y={14}
                textAnchor="middle"
                className="fill-slate-600 text-[9px] font-mono font-medium"
              >
                SKID 0–{plan.skidEndFt}&apos;
              </text>

              {/* Hook bracket */}
              <line
                x1={footToX(plan.skidEndFt) + 3}
                y1={20}
                x2={footToX(plan.hookEndFt) - 3}
                y2={20}
                stroke="#D97706"
                strokeWidth={2}
              />
              <text
                x={(footToX(plan.skidEndFt) + footToX(plan.hookEndFt)) / 2}
                y={14}
                textAnchor="middle"
                className="fill-amber-700 text-[9px] font-mono font-medium"
              >
                HOOK {plan.skidEndFt}–{plan.hookEndFt}&apos;
              </text>

              {/* Roll bracket */}
              <line
                x1={footToX(plan.hookEndFt) + 3}
                y1={20}
                x2={footToX(60)}
                y2={20}
                stroke="#059669"
                strokeWidth={2}
              />
              <text
                x={(footToX(plan.hookEndFt) + footToX(60)) / 2}
                y={14}
                textAnchor="middle"
                className="fill-emerald-700 text-[9px] font-mono font-medium"
              >
                ROLL
              </text>
            </g>
          )}

          {/* Miss Room Tolerance Corridor */}
          {showMissRoom && showTrajectory && (
            <polygon
              points={coords.missPoly}
              fill="rgba(217, 119, 6, 0.16)"
              stroke="rgba(217, 119, 6, 0.35)"
              strokeWidth={1}
              strokeDasharray="3 3"
            />
          )}

          {/* 10-Pin Rack */}
          <g>
            {pins.map((p) => (
              <circle
                key={`pin-${p.num}`}
                cx={p.cx}
                cy={p.cy}
                r={5.2}
                fill="#FFFFFF"
                stroke="#0F172A"
                strokeWidth={1.3}
              />
            ))}
          </g>

          {/* Animated Ball Trajectory & Key Markers */}
          {showTrajectory && (
            <g>
              {/* Stance to Laydown guide */}
              <line
                x1={coords.standX}
                y1={coords.standY}
                x2={coords.laydownX}
                y2={coords.laydownY}
                stroke="#64748B"
                strokeWidth={1.25}
                strokeDasharray="3 3"
              />

              {/* Skid Phase Line */}
              <path
                d={coords.skidPath}
                fill="none"
                stroke="#0F172A"
                strokeWidth={2.8}
                strokeLinecap="round"
              />
              {/* Hook Phase Curve */}
              <path
                d={coords.hookPath}
                fill="none"
                stroke="#D97706"
                strokeWidth={3.2}
                strokeLinecap="round"
              />
              {/* Roll Phase into Pocket */}
              <path
                d={coords.rollPath}
                fill="none"
                stroke="#059669"
                strokeWidth={3.2}
                strokeLinecap="round"
              />

              {/* Stand Marker (Slide Foot) */}
              <g transform={`translate(${coords.standX}, ${coords.standY})`}>
                <rect
                  x={-7}
                  y={-5}
                  width={14}
                  height={10}
                  rx={2}
                  fill="#0F172A"
                  stroke="#FFFFFF"
                  strokeWidth={1.5}
                />
                <text
                  x={0}
                  y={-10}
                  textAnchor="middle"
                  className="fill-slate-900 text-[10px] font-mono font-bold"
                >
                  ST {plan.standBoard}
                </text>
              </g>

              {/* Target at Arrows Marker (15 ft) */}
              <g transform={`translate(${coords.arrowsX}, ${coords.arrowsY})`}>
                <circle
                  r={6.5}
                  fill="#FFFFFF"
                  stroke="#0F172A"
                  strokeWidth={2}
                />
                <circle r={2.2} fill="#0F172A" />
                <rect
                  x={-28}
                  y={profile.handedness === "right" ? -26 : 12}
                  width={56}
                  height={15}
                  rx={2}
                  fill="#0F172A"
                />
                <text
                  x={0}
                  y={profile.handedness === "right" ? -15 : 23}
                  textAnchor="middle"
                  className="fill-white text-[9.5px] font-mono font-semibold"
                >
                  TGT {plan.targetArrowsBoard}
                </text>
              </g>

              {/* Breakpoint Marker */}
              <g transform={`translate(${coords.bpX}, ${coords.bpY})`}>
                <circle
                  r={7}
                  fill="#FFFBEB"
                  stroke="#D97706"
                  strokeWidth={2.2}
                />
                <circle r={2.5} fill="#D97706" />
                <rect
                  x={-34}
                  y={profile.handedness === "right" ? -28 : 13}
                  width={68}
                  height={16}
                  rx={2}
                  fill="#B45309"
                />
                <text
                  x={0}
                  y={profile.handedness === "right" ? -17 : 24}
                  textAnchor="middle"
                  className="fill-white text-[9.5px] font-mono font-semibold"
                >
                  BP {plan.breakpointBoard}@{plan.breakpointDistanceFt}&apos;
                </text>
              </g>

              {/* Pocket Impact Marker */}
              <circle
                cx={coords.pocketX}
                cy={coords.pocketY}
                r={5.5}
                fill="#059669"
                stroke="#FFFFFF"
                strokeWidth={1.5}
              />
            </g>
          )}

          {/* Interactive Crosshair Overlay */}
          {probe && (
            <g pointerEvents="none">
              <line
                x1={probe.svgX}
                y1={LANE_TOP}
                x2={probe.svgX}
                y2={LANE_BOTTOM}
                stroke="#0F172A"
                strokeWidth={0.75}
                strokeDasharray="2 2"
                opacity={0.5}
              />
              <line
                x1={FOUL_X}
                y1={probe.svgY}
                x2={PINDECK_X}
                y2={probe.svgY}
                stroke="#0F172A"
                strokeWidth={0.75}
                strokeDasharray="2 2"
                opacity={0.5}
              />
              <circle
                cx={probe.svgX}
                cy={probe.svgY}
                r={3.5}
                fill="#2563EB"
                stroke="#FFFFFF"
                strokeWidth={1.2}
              />
            </g>
          )}
        </svg>
      </div>

      {/* Composite Cross-Sectional Oil Profile (Boards 1–39) */}
      <div className="px-5 py-4 border-t border-slate-200 bg-slate-50/40">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <h3 className="font-display text-xs font-semibold text-slate-800">
              Cross-Sectional Oil Topography (Boards 1–39)
            </h3>
            <span className="text-xs text-slate-400" aria-hidden="true">
              ·
            </span>
            <span className="text-xs text-slate-500">
              Ratio {pattern.ratioLabel} ({pattern.profileShape.replace("-", " ")})
            </span>
          </div>
          <div className="font-mono tabular-nums text-xs text-slate-600">
            {hoveredCrossBoard !== null ? (
              <span>
                Board {hoveredCrossBoard} ·{" "}
                {crossSection39[hoveredCrossBoard - 1]?.oil ?? 0} oil units
              </span>
            ) : (
              <span className="text-slate-400">
                Amber bar: Breakpoint ({plan.breakpointBoard}) · Dark bar: Target (
                {plan.targetArrowsBoard})
              </span>
            )}
          </div>
        </div>

        <div className="h-24 flex items-end gap-[2px] pt-2 pb-1 px-1 bg-white border border-slate-200/90 rounded-sm">
          {crossSection39.map((item) => {
            const isBp = Math.round(plan.breakpointBoard) === item.board;
            const isTgt = Math.round(plan.targetArrowsBoard) === item.board;
            const heightPct = Math.max(4, item.oil);
            const barColor = isBp
              ? "bg-amber-500"
              : isTgt
                ? "bg-slate-900"
                : item.oil >= 75
                  ? "bg-blue-600"
                  : item.oil >= 45
                    ? "bg-blue-400"
                    : "bg-blue-200";
            return (
              <div
                key={item.board}
                onMouseEnter={() => setHoveredCrossBoard(item.board)}
                onMouseLeave={() => setHoveredCrossBoard(null)}
                className="flex-1 h-full flex items-end cursor-pointer group relative"
                title={`Board ${item.board}: ${item.oil} oil units`}
              >
                <div
                  className={`w-full rounded-t-[1px] transition-opacity ${barColor} group-hover:opacity-80`}
                  style={{ height: `${heightPct}%` }}
                />
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between mt-1.5 text-[10px] font-mono tabular-nums text-slate-400 px-1">
          <span>1 ({profile.handedness === "right" ? "Right" : "Left"} Gutter)</span>
          <span>10</span>
          <span>20 (Center)</span>
          <span>30</span>
          <span>39 (Opp Gutter)</span>
        </div>
      </div>
    </div>
  );
};
