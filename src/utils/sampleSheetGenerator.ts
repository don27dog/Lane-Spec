import type { OilPattern } from "../types/bowling";

/**
 * Generates an authentic Kegel/USBC-style composite oil pattern sheet PNG data URL
 * on an offscreen HTML canvas so users can test the real Gemini Vision scanner
 * even without a physical printout nearby.
 */
export function generateSamplePatternSheetDataUrl(pattern: OilPattern): string {
  const canvas = document.createElement("canvas");
  canvas.width = 920;
  canvas.height = 640;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  // Clean paper background
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Outer technical border
  ctx.strokeStyle = "#1E293B";
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);

  // Header band
  ctx.fillStyle = "#0F172A";
  ctx.fillRect(18, 18, canvas.width - 36, 72);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 24px sans-serif";
  ctx.fillText(pattern.name.toUpperCase(), 38, 52);

  ctx.fillStyle = "#CBD5E1";
  ctx.font = "14px monospace";
  ctx.fillText(
    `${pattern.organization}  |  OFFICIAL LANE CONDITIONING SPECIFICATION`,
    38,
    74
  );

  // Spec grid below header
  const specs = [
    { label: "PATTERN DISTANCE", value: `${pattern.lengthFeet} FEET` },
    { label: "TOTAL OIL VOLUME", value: `${pattern.volumeMl.toFixed(1)} mL` },
    { label: "OIL RATIO (C:O)", value: pattern.ratioLabel },
    {
      label: "FWD / REV SPLIT",
      value: `${pattern.forwardPercent}% / ${pattern.reversePercent}%`,
    },
    { label: "CLASSIFICATION", value: pattern.category.toUpperCase() },
  ];

  const colW = (canvas.width - 72) / specs.length;
  specs.forEach((s, i) => {
    const x = 36 + i * colW;
    ctx.fillStyle = "#F8FAFC";
    ctx.fillRect(x, 106, colW - 8, 62);
    ctx.strokeStyle = "#CBD5E1";
    ctx.lineWidth = 1;
    ctx.strokeRect(x, 106, colW - 8, 62);

    ctx.fillStyle = "#64748B";
    ctx.font = "bold 10px monospace";
    ctx.fillText(s.label, x + 10, 126);

    ctx.fillStyle = "#0F172A";
    ctx.font = "bold 17px monospace";
    ctx.fillText(s.value, x + 10, 152);
  });

  // Left section: Overhead 2D Lane Oil Heatmap (0 to 60 ft)
  const laneX = 36;
  const laneY = 194;
  const laneW = 480;
  const laneH = 220;

  ctx.fillStyle = "#0F172A";
  ctx.font = "bold 12px monospace";
  ctx.fillText("OVERHEAD OIL APPLICATION MAP (0 FT FOUL LINE -> 60 FT PINS)", laneX, laneY - 8);

  // Lane maple surface
  ctx.fillStyle = "#FEF3C7";
  ctx.fillRect(laneX, laneY, laneW, laneH);
  ctx.strokeStyle = "#475569";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(laneX, laneY, laneW, laneH);

  // Paint oil density grid
  const feetSteps = 60;
  const boardSteps = 39;
  const cellW = laneW / feetSteps;
  const cellH = laneH / boardSteps;

  for (let f = 0; f < feetSteps; f++) {
    if (f > pattern.lengthFeet) continue;
    const normDist = f / pattern.lengthFeet;
    const longFactor =
      normDist < 0.35 ? 1 : normDist < 0.88 ? 1 - (normDist - 0.35) * 0.8 : 0.35;

    for (let b = 1; b <= boardSteps; b++) {
      const edge = Math.min(b, 40 - b);
      const val = (pattern.crossSection20[edge - 1] ?? 50) * longFactor;
      const alpha = Math.min(0.88, (val / 100) * 0.85);
      ctx.fillStyle = `rgba(37, 99, 235, ${alpha.toFixed(2)})`;
      ctx.fillRect(laneX + f * cellW, laneY + (b - 1) * cellH, cellW + 0.4, cellH + 0.4);
    }
  }

  // Distance tick markers
  [0, 15, 30, pattern.lengthFeet, 60].forEach((ft) => {
    const x = laneX + (ft / 60) * laneW;
    ctx.strokeStyle = ft === pattern.lengthFeet ? "#DC2626" : "rgba(15,23,42,0.35)";
    ctx.lineWidth = ft === pattern.lengthFeet ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(x, laneY);
    ctx.lineTo(x, laneY + laneH);
    ctx.stroke();

    ctx.fillStyle = ft === pattern.lengthFeet ? "#DC2626" : "#334155";
    ctx.font = "bold 11px monospace";
    ctx.fillText(`${ft}'`, x - 8, laneY + laneH + 16);
  });

  // Right section: Composite Cross-Section Bar Graph (Boards 1..39)
  const chartX = 548;
  const chartY = 194;
  const chartW = 336;
  const chartH = 220;

  ctx.fillStyle = "#0F172A";
  ctx.font = "bold 12px monospace";
  ctx.fillText("COMPOSITE OIL PROFILE (BOARDS 1 - 39)", chartX, chartY - 8);

  ctx.fillStyle = "#F8FAFC";
  ctx.fillRect(chartX, chartY, chartW, chartH);
  ctx.strokeStyle = "#CBD5E1";
  ctx.strokeRect(chartX, chartY, chartW, chartH);

  // Horizontal grid lines
  for (let g = 1; g <= 4; g++) {
    const gy = chartY + (chartH / 5) * g;
    ctx.strokeStyle = "#E2E8F0";
    ctx.beginPath();
    ctx.moveTo(chartX, gy);
    ctx.lineTo(chartX + chartW, gy);
    ctx.stroke();
  }

  const barW = (chartW - 20) / 39;
  for (let b = 1; b <= 39; b++) {
    const edge = Math.min(b, 40 - b);
    const val = pattern.crossSection20[edge - 1] ?? 50;
    const barH = (val / 100) * (chartH - 26);
    ctx.fillStyle = b >= 10 && b <= 30 ? "#1D4ED8" : "#60A5FA";
    ctx.fillRect(
      chartX + 10 + (b - 1) * barW,
      chartY + chartH - barH - 4,
      Math.max(2, barW - 1.5),
      barH
    );
  }

  ctx.fillStyle = "#475569";
  ctx.font = "10px monospace";
  ctx.fillText("1R", chartX + 8, chartY + chartH + 14);
  ctx.fillText("10", chartX + 10 + 9 * barW - 4, chartY + chartH + 14);
  ctx.fillText("20 (CTR)", chartX + 10 + 19 * barW - 22, chartY + chartH + 14);
  ctx.fillText("10", chartX + 10 + 29 * barW - 4, chartY + chartH + 14);
  ctx.fillText("1L", chartX + chartW - 20, chartY + chartH + 14);

  // Bottom technical load table
  const tblY = 456;
  ctx.fillStyle = "#0F172A";
  ctx.font = "bold 12px monospace";
  ctx.fillText("CONDITIONING SUMMARY & LOAD CHARACTERISTICS", 36, tblY);

  ctx.fillStyle = "#F8FAFC";
  ctx.fillRect(36, tblY + 10, canvas.width - 72, 134);
  ctx.strokeStyle = "#CBD5E1";
  ctx.strokeRect(36, tblY + 10, canvas.width - 72, 134);

  ctx.fillStyle = "#1E293B";
  ctx.font = "13px monospace";
  ctx.fillText(
    `Shape: ${pattern.profileShape.toUpperCase()}    Outside Friction: ${pattern.outsideFriction.toUpperCase()}    Rule of 31 Baseline: Board ${pattern.lengthFeet - 31}`,
    52,
    tblY + 36
  );
  ctx.fillText(
    `Forward Oil: ${(pattern.volumeMl * (pattern.forwardPercent / 100)).toFixed(1)} mL (${pattern.forwardPercent}%)    Reverse Oil: ${(pattern.volumeMl * (pattern.reversePercent / 100)).toFixed(1)} mL (${pattern.reversePercent}%)`,
    52,
    tblY + 62
  );
  ctx.fillText(
    `Boards 1-5 Avg Density: ${Math.round(pattern.crossSection20.slice(0, 5).reduce((a, b) => a + b, 0) / 5)} units    Boards 15-20 Avg Density: ${Math.round(pattern.crossSection20.slice(14, 20).reduce((a, b) => a + b, 0) / 6)} units`,
    52,
    tblY + 88
  );
  ctx.fillStyle = "#475569";
  ctx.font = "12px sans-serif";
  ctx.fillText(
    pattern.characteristicsSummary.slice(0, 125) +
      (pattern.characteristicsSummary.length > 125 ? "..." : ""),
    52,
    tblY + 120
  );

  return canvas.toDataURL("image/png");
}
