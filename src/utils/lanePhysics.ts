import type {
  BallRecommendation,
  BowlerProfile,
  BowlerStyleArchetype,
  LanePlayPlan,
  MatchRatioClass,
  OilPattern,
  TransitionPhase,
} from "../types/bowling";

export const STYLE_PRESETS: Record<
  BowlerStyleArchetype,
  {
    label: string;
    speedMph: number;
    revRate: number;
    axisRotation: number;
    axisTilt: number;
    summary: string;
  }
> = {
  stroker: {
    label: "Stroker",
    speedMph: 16.5,
    revRate: 240,
    axisRotation: 30,
    axisTilt: 16,
    summary: "Lower revs, straighter angles, precision down-and-in control.",
  },
  tweener: {
    label: "Tweener",
    speedMph: 16.8,
    revRate: 335,
    axisRotation: 45,
    axisTilt: 14,
    summary: "Balanced speed-to-rev ratio, adaptable across track and mid-inside.",
  },
  cranker: {
    label: "Cranker",
    speedMph: 17.4,
    revRate: 440,
    axisRotation: 58,
    axisTilt: 11,
    summary: "High rev rate & power, opens angles and creates strong entry angle.",
  },
  "two-hander": {
    label: "Two-Hander",
    speedMph: 16.4,
    revRate: 490,
    axisRotation: 55,
    axisTilt: 9,
    summary: "Very high revs & low tilt, early traction, deep inside comfort.",
  },
};

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

/**
 * Evaluates normalized oil depth (0..100) at a given board (1..39) and distance (0..60 ft)
 * accounting for forward/reverse taper and transition phase (fresh, transition, burn).
 */
export function sampleOilAt(
  pattern: OilPattern,
  board1to39: number,
  footDistance: number,
  transition: TransitionPhase = "fresh"
): number {
  const effectiveLength =
    transition === "fresh"
      ? pattern.lengthFeet
      : transition === "transition"
        ? pattern.lengthFeet + 1.2
        : pattern.lengthFeet + 2.2;

  if (footDistance > effectiveLength + 2.5) return 0;

  // Symmetric distance from nearest gutter: board 1 -> idx 0, board 20 -> idx 19, board 39 -> idx 0
  const distFromEdge = Math.min(board1to39, 40 - board1to39);
  const idx = clamp(Math.round(distFromEdge) - 1, 0, 19);
  const baseLateral = pattern.crossSection20[idx] ?? 50;

  // Longitudinal taper: heavier in the heads (0-18 ft), gradually tapering toward pattern end
  const normDist = footDistance / Math.max(effectiveLength, 1);
  let longitudinalFactor = 1.0;

  if (normDist <= 0.35) {
    longitudinalFactor = 1.0;
  } else if (normDist <= 0.88) {
    const t = (normDist - 0.35) / 0.53;
    const reverseHold = (pattern.reversePercent - 35) / 100;
    longitudinalFactor = 1.0 - t * (0.48 - reverseHold * 0.35);
  } else if (normDist <= 1.0) {
    const t = (normDist - 0.88) / 0.12;
    longitudinalFactor = 0.52 * (1 - t * 0.72);
  } else {
    // Feathering / carrydown past nominal length
    const over = (footDistance - effectiveLength) / 2.5;
    longitudinalFactor = 0.14 * Math.max(0, 1 - over);
  }

  // Transition effect: track boards (7-13) deplete in heads/midlane and carry down near pattern end
  let transitionMod = 1.0;
  if (transition !== "fresh") {
    const inTrack = Math.exp(-Math.pow((distFromEdge - 10) / 3.8, 2));
    if (footDistance < pattern.lengthFeet * 0.65) {
      const burnDepth = transition === "burn" ? 0.42 : 0.22;
      transitionMod = 1 - inTrack * burnDepth;
    } else if (footDistance >= pattern.lengthFeet * 0.8) {
      const carryBoost = transition === "burn" ? 0.32 : 0.18;
      transitionMod = 1 + inTrack * carryBoost;
    }
  }

  // Volume scaling relative to 26 mL reference
  const volumeScale = clamp(pattern.volumeMl / 26, 0.72, 1.32);

  return clamp(
    Math.round(baseLateral * longitudinalFactor * transitionMod * volumeScale),
    0,
    100
  );
}

/**
 * Classifies bowler Speed vs Rev Rate match ratio.
 * Reference balanced baseline: ~325 RPM at 16.5 mph (~20 RPM per mph).
 */
export function computeMatchRatio(profile: BowlerProfile): {
  matchClass: MatchRatioClass;
  matchScore: number;
} {
  // Expected matched rev rate for given speed (higher speed needs higher revs to stay matched)
  const expectedMatchedRevs = 320 + (profile.speedMph - 16.5) * 32;
  const revDelta = profile.revRate - expectedMatchedRevs;
  const normalized = clamp(revDelta / 160, -1, 1);

  let matchClass: MatchRatioClass = "Balanced / Matched";
  if (normalized <= -0.24) {
    matchClass = "Speed-Dominant";
  } else if (normalized >= 0.24) {
    matchClass = "Rev-Dominant";
  }

  return { matchClass, matchScore: round1(normalized) };
}

/**
 * Computes complete customized Lane Play Blueprint and Ball Motion Recommendations
 */
export function computeLanePlayPlan(
  pattern: OilPattern,
  profile: BowlerProfile,
  transition: TransitionPhase
): LanePlayPlan {
  const { matchClass, matchScore } = computeMatchRatio(profile);

  // 1. Length & Volume classifications
  const lengthClass: LanePlayPlan["lengthClass"] =
    pattern.lengthFeet <= 36
      ? "Short"
      : pattern.lengthFeet <= 38
        ? "Medium-Short"
        : pattern.lengthFeet <= 41
          ? "Medium"
          : pattern.lengthFeet <= 43
            ? "Medium-Long"
            : "Long";

  const volumeClass: LanePlayPlan["volumeClass"] =
    pattern.volumeMl < 21
      ? "Low"
      : pattern.volumeMl < 25.5
        ? "Moderate"
        : pattern.volumeMl < 30.5
          ? "Medium-Heavy"
          : "Heavy";

  // 2. Rule of 31 baseline
  const ruleOf31Board = clamp(pattern.lengthFeet - 31, 3, 18);

  // 3. Customized Breakpoint Board (counted from bowler's gutter: right gutter for RH, left gutter for LH)
  let bpBoard = ruleOf31Board;

  // House shots (ratio >= 8) allow playing slightly closer to the dry wall (boards 7-10)
  if (pattern.ratio >= 8) {
    bpBoard = clamp(ruleOf31Board - 1.2 + matchScore * 1.4, 6, 11.5);
  } else {
    // Sport / Challenge: adhere tightly to Rule of 31, minor adjustment for speed/rev dominance
    bpBoard = clamp(ruleOf31Board + matchScore * 1.1, 3.5, 16);
  }

  // Axis rotation & surface adjustments
  if (profile.laneSurface === "wood") {
    bpBoard = clamp(bpBoard + 1.5, 4, 17);
  }
  if (transition === "transition") {
    bpBoard = clamp(bpBoard + (pattern.ratio >= 6 ? 0.5 : 1.0), 4, 17);
  } else if (transition === "burn") {
    bpBoard = clamp(bpBoard + (pattern.ratio >= 6 ? 1.2 : 2.2), 5, 18);
  }

  const breakpointBoard = round1(bpBoard);
  const breakpointDistanceFt = clamp(
    Math.round(
      pattern.lengthFeet +
        (transition === "burn" ? 1 : 0) -
        (profile.laneSurface === "wood" ? 1 : 0)
    ),
    33,
    49
  );

  // 4. Target at Arrows (15 ft) based on launch angle needed for bowler's style & pattern ratio
  // Higher rev-dominance + higher axis rotation + higher ratio + burn = deeper target inside
  let insideOffsetAtArrows = 2.8; // Base slight swing for balanced tweener

  if (pattern.lengthFeet <= 36) {
    insideOffsetAtArrows = 1.6 + Math.max(0, matchScore) * 3.0;
  } else if (pattern.lengthFeet >= 44) {
    insideOffsetAtArrows = 1.8 + Math.max(0, matchScore) * 2.4;
  } else {
    insideOffsetAtArrows = 2.8 + matchScore * 3.4;
  }

  // House/Challenge walls reward opening up angles slightly more for rev-dominant players
  if (pattern.ratio >= 8) {
    insideOffsetAtArrows += 1.6 + Math.max(0, matchScore) * 2.2;
  } else if (pattern.ratio <= 2.2) {
    // Flat patterns penalize wide angles — keep arrows tighter to breakpoint
    insideOffsetAtArrows *= 0.68;
  }

  // Axis rotation widens target angle slightly; high axis tilt straightens it
  insideOffsetAtArrows += ((profile.axisRotation - 45) / 30) * 1.3;
  insideOffsetAtArrows -= ((profile.axisTilt - 14) / 12) * 0.7;

  // Transition migration inside (classic 2-and-1 / 4-and-2 move)
  if (transition === "transition") {
    insideOffsetAtArrows += 2.2;
  } else if (transition === "burn") {
    insideOffsetAtArrows += 5.0;
  }

  if (profile.laneSurface === "wood") {
    insideOffsetAtArrows += 1.6;
  }

  const targetArrowsBoard = round1(
    clamp(breakpointBoard + Math.max(0.5, insideOffsetAtArrows), 4.5, 27)
  );

  // 5. Laydown board at foul line (0 ft) extrapolated back from breakpoint -> arrows
  // Geometric projection from breakpoint (breakpointDistanceFt) through arrows (15 ft) to foul line (0 ft)
  const slopePerFt =
    (targetArrowsBoard - breakpointBoard) / Math.max(breakpointDistanceFt - 15, 10);
  const laydownBoard = round1(
    clamp(targetArrowsBoard + slopePerFt * 15, 6, 33)
  );

  // 6. Slide Foot / Stand Board (standard 5.5 - 6.5 board shoulder-to-slide offset for adult bowler)
  const shoulderOffset = profile.style === "two-hander" ? 5.0 : 6.0;
  const standBoard = round1(clamp(laydownBoard + shoulderOffset, 10, 38));

  // 7. Skid / Hook / Roll Phase distances (60 ft lane)
  const skidEndFt = Math.round(
    clamp(
      breakpointDistanceFt *
        (0.64 - matchScore * 0.05 + (pattern.volumeMl - 26) * 0.006),
      21,
      36
    )
  );
  const hookEndFt = Math.round(
    clamp(breakpointDistanceFt + 7 + (profile.speedMph - 16.5) * 0.8, skidEndFt + 8, 56)
  );

  // 8. Entry Angle at Pocket (17.5 board at 60 ft)
  // Standard optimal strike entry angle is 4.0 to 6.5 degrees
  const pocketBoard = 17.5;
  const dxBoards = Math.abs(pocketBoard - breakpointBoard);
  const dyFeet = Math.max(60 - breakpointDistanceFt, 10);
  // 1 board ≈ 1.06 inches ≈ 0.0883 ft
  const rawAngleRad = Math.atan((dxBoards * 0.0883 * 1.45) / dyFeet);
  const entryAngleDeg = round1(
    clamp((rawAngleRad * 180) / Math.PI + matchScore * 0.75 + 1.2, 2.8, 7.2)
  );

  // 9. Expected Miss Room (boards at arrows)
  const missRoomBoards = round1(
    pattern.ratio >= 8
      ? clamp(4.8 - (transition === "burn" ? 0.6 : 0), 3.0, 5.5)
      : pattern.ratio >= 4.5
        ? clamp(2.6 + (pattern.ratio - 4.5) * 0.3, 2.0, 3.6)
        : clamp(0.8 + (pattern.ratio - 1) * 0.45, 0.7, 2.1)
  );

  // 10. Ball motion shape label
  const shapeLabel =
    pattern.lengthFeet <= 36 || pattern.ratio <= 2.0
      ? "Early, Smooth & Controllable Arc"
      : pattern.lengthFeet >= 44 || pattern.volumeMl >= 31
        ? "Early Midlane Traction with Continuous Roll"
        : matchClass === "Rev-Dominant"
          ? "Clean Skid with Controlled Backend Shape"
          : matchClass === "Speed-Dominant"
            ? "Early-Rolling Strong Midlane Grip"
            : "Balanced Benchmark Arc-to-Backend";

  // 11. Build 3 tailored ball motion recommendations
  const ballRecommendations = buildBallRecommendations(
    pattern,
    profile,
    transition,
    matchClass
  );

  // 12. In-game adjustment triggers
  const sideDir = profile.handedness === "right" ? "left" : "right";
  const oppDir = profile.handedness === "right" ? "right" : "left";

  const adjustmentTriggers = {
    highFlushOrBrooklyn: `Move your slide foot 2 boards ${sideDir} and target 1 board ${sideDir} at the arrows to keep the ball in the higher-oil zone longer.`,
    lightOrFlatTen: `Either move 1 board ${oppDir} toward friction, reduce launch speed by 0.5 mph, or ball up to a stronger duller coverstock so the ball finishes through the pins.`,
    transitionMove:
      pattern.lengthFeet <= 37
        ? `When the outer boards hook early or urethane carrydown builds, jump 3–4 boards ${sideDir} with a cleaner symmetric pearl rather than creeping 1 board at a time.`
        : `Follow the oil line ${sideDir} in 2-and-1 increments; once you cross board ${Math.round(targetArrowsBoard + 4)}, switch to your Transition Step-Down ball to clear the burned heads.`,
  };

  return {
    matchClass,
    matchScore,
    ruleOf31Board,
    standBoard,
    laydownBoard,
    targetArrowsBoard,
    breakpointBoard,
    breakpointDistanceFt,
    skidEndFt,
    hookEndFt,
    entryAngleDeg,
    missRoomBoards,
    shapeLabel,
    lengthClass,
    volumeClass,
    adjustmentTriggers,
    ballRecommendations,
  };
}

function buildBallRecommendations(
  pattern: OilPattern,
  profile: BowlerProfile,
  transition: TransitionPhase,
  matchClass: MatchRatioClass
): BallRecommendation[] {
  const isShort = pattern.lengthFeet <= 37;
  const isLong = pattern.lengthFeet >= 43;
  const isHeavy = pattern.volumeMl >= 29.5;
  const isFlat = pattern.ratio <= 2.5;
  const isHouse = pattern.ratio >= 7.5;
  const isBurn = transition === "burn";
  const isTransition = transition === "transition";

  // PRIMARY STARTING BALL
  let primary: BallRecommendation;

  if (isShort && isFlat && !isBurn) {
    if (matchClass === "Rev-Dominant" || profile.style === "two-hander") {
      primary = {
        slot: "Primary Starting Ball",
        coverstock: "Urethane (Solid)",
        coreType: "Low-Diff Symmetric (or Mild Asym)",
        rgDiffSpec: "RG 2.50–2.54 · Diff 0.025–0.038",
        surfaceFinish: "1000–1500 Abralon (Dull)",
        motionShape: "Very Early, Straight-Reading Control Arc",
        layoutHint: "Short Pin / 4.5–5\" Pin-to-PAP · Low flare control",
        rationale:
          "Your high rev rate on a short, flat pattern will cause reactive resin to jump off the 25 ft dry backend. Urethane reads the front oil evenly and blends out the harsh breakpoint.",
      };
    } else if (matchClass === "Speed-Dominant") {
      primary = {
        slot: "Primary Starting Ball",
        coverstock: "Benchmark Solid Reactive",
        coreType: "Symmetric",
        rgDiffSpec: "RG 2.48–2.51 · Diff 0.042–0.050",
        surfaceFinish: "2000 Abralon",
        motionShape: "Smooth, Continuous Midlane Arc",
        layoutHint: "50 × 4.25\" × 35 · Controlled early rev-up",
        rationale:
          "Because your ball speed outpaces your rev rate, urethane may deflect on fresh. A dull symmetric solid grips the early friction smoothly without jumping through the nose.",
      };
    } else {
      primary = {
        slot: "Primary Starting Ball",
        coverstock: "Urethane or Weak Solid Reactive",
        coreType: "Symmetric",
        rgDiffSpec: "RG 2.50–2.54 · Diff 0.030–0.040",
        surfaceFinish: "1500–2000 Abralon",
        motionShape: "Early, Predictable Rounded Arc",
        layoutHint: "55 × 4.5\" × 40 · Balanced smooth roll",
        rationale:
          "Short sport oil requires controlling the dry backend. A dull urethane or lower-diff solid prevents over-under jumps off board 4–6.",
      };
    }
  } else if ((isLong || isHeavy) && !isBurn) {
    if (matchClass === "Speed-Dominant") {
      primary = {
        slot: "Primary Starting Ball",
        coverstock: "Strong Solid Reactive (Heavy Oil)",
        coreType: "Low-RG Asymmetric",
        rgDiffSpec: "RG 2.46–2.49 · Diff 0.050–0.056 · Int 0.015+",
        surfaceFinish: "500 / 1000 Abralon (Heavy Teeth)",
        motionShape: "Early Midlane Traction with Strong Roll",
        layoutHint: "45 × 4.0\" × 35 · Early flare to dig through oil",
        rationale:
          "High volume and long oil will make a speed-dominant shot hydroplane past the breakpoint. Maximum surface teeth plus a low-RG asymmetric core forces the ball to read the midlane.",
      };
    } else if (matchClass === "Rev-Dominant") {
      primary = {
        slot: "Primary Starting Ball",
        coverstock: "Strong Solid or Hybrid Reactive",
        coreType: "Symmetric (or Smooth Asymmetric)",
        rgDiffSpec: "RG 2.48–2.51 · Diff 0.045–0.052",
        surfaceFinish: "2000 Abralon",
        motionShape: "Heavy Midlane Read with Continuous Continuation",
        layoutHint: "55 × 4.75\" × 45 · Clears heads without burning up",
        rationale:
          "You generate enough revs to bite into heavy oil without needing 500-grit sandpaper. A 2000-grit solid/hybrid keeps energy stored for the 15 ft backend while still tractioning in the oil.",
      };
    } else {
      primary = {
        slot: "Primary Starting Ball",
        coverstock: "Strong Solid Reactive",
        coreType: "Asymmetric",
        rgDiffSpec: "RG 2.47–2.50 · Diff 0.048–0.054",
        surfaceFinish: "1500 Abralon",
        motionShape: "Early, Smooth Hook-to-Roll",
        layoutHint: "50 × 4.5\" × 40 · Strong benchmark heavy-oil roll",
        rationale:
          "Long, heavy volume leaves limited dry lane at the back. A sanded asymmetric solid starts transitioning inside the oil pattern so it still drives cleanly through the pocket.",
      };
    }
  } else if (isBurn) {
    if (matchClass === "Rev-Dominant") {
      primary = {
        slot: "Primary Starting Ball",
        coverstock: "Clean Pearl Reactive (Weak-Medium)",
        coreType: "High-RG Symmetric",
        rgDiffSpec: "RG 2.54–2.58 · Diff 0.028–0.038",
        surfaceFinish: "4000 Abralon or Factory Polish",
        motionShape: "Easy Front Skid with Controlled Backend",
        layoutHint: "60 × 5.25\" × 50 · Maximum length & energy retention",
        rationale:
          "With burned heads and a high rev rate, strong covers will hook at your feet and roll out flat. A high-RG clean pearl glides effortlessly through the front friction.",
      };
    } else {
      primary = {
        slot: "Primary Starting Ball",
        coverstock: "Medium-Strength Pearl Reactive",
        coreType: "Symmetric",
        rgDiffSpec: "RG 2.51–2.55 · Diff 0.038–0.046",
        surfaceFinish: "3000–4000 Abralon / Light Polish",
        motionShape: "Clean Skid with Responsive Backend",
        layoutHint: "55 × 4.75\" × 40 · Clears heads and turns the corner",
        rationale:
          "On burned lanes, you need clean front-lane glide to preserve energy for downlane recovery while moving inside the track.",
      };
    }
  } else if (isHouse && !isTransition) {
    if (matchClass === "Rev-Dominant") {
      primary = {
        slot: "Primary Starting Ball",
        coverstock: "Medium Hybrid or Pearl Reactive",
        coreType: "Symmetric",
        rgDiffSpec: "RG 2.52–2.56 · Diff 0.036–0.046",
        surfaceFinish: "3000–4000 Abralon (or Light Polish)",
        motionShape: "Clean Length with Smooth Angular Recovery",
        layoutHint: "55 × 5.0\" × 45 · Prevents early friction burn",
        rationale:
          "High-ratio house walls already offer abundant outside dry friction. A cleaner symmetric hybrid/pearl lets you play inside the cliff and still bounce cleanly back to the pocket.",
      };
    } else if (matchClass === "Speed-Dominant") {
      primary = {
        slot: "Primary Starting Ball",
        coverstock: "Medium-Strong Solid Reactive",
        coreType: "Low-RG Symmetric or Mild Asymmetric",
        rgDiffSpec: "RG 2.48–2.51 · Diff 0.045–0.052",
        surfaceFinish: "2000 Abralon",
        motionShape: "Steady Midlane Traction & Forgiving Arc",
        layoutHint: "45 × 4.25\" × 35 · Helps ball rev up early",
        rationale:
          "A touch of dull surface and a lower-RG core helps your faster ball speed catch the edge of the house oil wall reliably without skidding past the breakpoint.",
      };
    } else {
      primary = {
        slot: "Primary Starting Ball",
        coverstock: "Benchmark Symmetric Solid / Hybrid",
        coreType: "Symmetric",
        rgDiffSpec: "RG 2.49–2.53 · Diff 0.042–0.048",
        surfaceFinish: "2000–3000 Abralon",
        motionShape: "Smooth, Predictable Benchmark Motion",
        layoutHint: "50 × 4.5\" × 40 · All-purpose house control",
        rationale:
          "Your matched rev-to-speed ratio pairs seamlessly with a benchmark symmetric solid/hybrid that reads the 10-board oil wall cleanly and carries corners.",
      };
    }
  } else {
    // Medium Sport / Challenge / Transition general
    primary = {
      slot: "Primary Starting Ball",
      coverstock:
        matchClass === "Rev-Dominant"
          ? "Medium Hybrid Reactive"
          : "Benchmark Solid Reactive",
      coreType: "Symmetric",
      rgDiffSpec:
        matchClass === "Rev-Dominant"
          ? "RG 2.51–2.55 · Diff 0.038–0.046"
          : "RG 2.48–2.52 · Diff 0.044–0.050",
      surfaceFinish:
        matchClass === "Speed-Dominant"
          ? "1500–2000 Abralon"
          : matchClass === "Rev-Dominant"
            ? "3000 Abralon"
            : "2000–3000 Abralon",
      motionShape: "Continuous, Balanced Midlane-to-Backend Arc",
      layoutHint:
        matchClass === "Rev-Dominant"
          ? "55 × 4.75\" × 45 · Controlled flare"
          : "50 × 4.5\" × 40 · Reliable benchmark read",
      rationale:
        "Medium-length challenge and sport ratios punish extreme skid-flip shapes. A symmetric benchmark piece gives you a readable midlane transition and predictable breakpoint.",
    };
  }

  // TRANSITION STEP-DOWN BALL
  const stepDown: BallRecommendation = {
    slot: "Transition Step-Down",
    coverstock:
      matchClass === "Rev-Dominant"
        ? "Weak-Medium Pearl Reactive"
        : "Medium Hybrid / Pearl Reactive",
    coreType: isLong ? "Asymmetric Pearl" : "Symmetric",
    rgDiffSpec:
      matchClass === "Rev-Dominant"
        ? "RG 2.54–2.58 · Diff 0.030–0.040"
        : "RG 2.51–2.55 · Diff 0.040–0.048",
    surfaceFinish: isLong ? "3000 Abralon (Light Sheen)" : "4000 Abralon / Compound",
    motionShape: "Clean Front Skid with Sharp Downlane Recovery",
    layoutHint: "55 × 5.0\" × 40 · Saves axis energy for Games 2–4",
    rationale: isLong
      ? "Once the heads open up on this long pattern, stepping into a cleaner asymmetric pearl lets you move deeper inside and still recover from board 14–16."
      : "When the track burns out and your primary ball hooks early or leaves flat 10-pins, this cleaner cover clears the front friction and retains energy through the pins.",
  };

  // CONTROL / ALTERNATE LOOK
  const alternate: BallRecommendation = isShort
    ? {
        slot: "Control / Alternate",
        coverstock: "Clean Low-Flare Pearl Reactive",
        coreType: "High-RG Symmetric",
        rgDiffSpec: "RG 2.55–2.59 · Diff 0.020–0.032",
        surfaceFinish: "4000 Abralon or Polished",
        motionShape: "Long Skid with Gentle, Controllable Arc",
        layoutHint: "65 × 5.25\" × 50 · Late roll for heavy burn",
        rationale:
          "If the outside 1–5 boards completely burn up or carry down from urethane traffic, jump inside with a high-RG, low-diff pearl to get past the front mess without jumping sideways.",
      }
    : {
        slot: "Control / Alternate",
        coverstock: isFlat ? "Urethane (Short-Pin)" : "Strong Asymmetric Hybrid",
        coreType: isFlat ? "Low-Diff Symmetric" : "Asymmetric",
        rgDiffSpec: isFlat
          ? "RG 2.50–2.54 · Diff 0.025–0.036"
          : "RG 2.48–2.51 · Diff 0.050–0.055",
        surfaceFinish: isFlat ? "1000 Abralon" : "2000–3000 Abralon",
        motionShape: isFlat
          ? "Ultra-Smooth Wet/Dry Blocker"
          : "Angular Skid-Flip Shape",
        layoutHint: isFlat
          ? "Short Pin 2.5–3\" · Minimal backend jump"
          : "50 × 4.5\" × 30 · Opens up deep inside angles",
        rationale: isFlat
          ? "On flat sport ratios where wet/dry cliff reactions cause splits, dropping to urethane trades backend angle for total pocket control."
          : "When you need to open up the lane from deep inside boards 22–28 on transition, an asymmetric hybrid provides the recovery strength needed to kick out corner pins.",
      };

  return [primary, stepDown, alternate];
}
