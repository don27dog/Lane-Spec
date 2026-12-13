import type {
  BowlerProfile,
  Handedness,
  LanePlayPlan,
  OilPattern,
  ShotDiagnosis,
  ShotSymptomId,
  TransitionPhase,
} from "../types/bowling";

export interface ShotSymptomOption {
  id: ShotSymptomId;
  label: string;
  sublabel: string;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

export function getShotSymptomOptions(handedness: Handedness): ShotSymptomOption[] {
  const cornerPin = handedness === "right" ? "10-Pin" : "7-Pin";
  const highPin = handedness === "right" ? "4-Pin" : "6-Pin";
  const bucketLeave = handedness === "right" ? "2-8 / Bucket" : "3-9 / Bucket";

  return [
    {
      id: "flat-corner",
      label: `Flat ${cornerPin}`,
      sublabel: "Weak deflection off pocket",
    },
    {
      id: "ringing-corner",
      label: `Ringing ${cornerPin}`,
      sublabel: "6/4 wraps around corner",
    },
    {
      id: "high-flush",
      label: `High Flush / ${highPin}`,
      sublabel: "Slightly heavy in pocket",
    },
    {
      id: "brooklyn",
      label: "Brooklyn / Nose",
      sublabel: "Crossing over headpin",
    },
    {
      id: "early-rollout",
      label: "Early Roll-Out",
      sublabel: "Hooks early, dies at pins",
    },
    {
      id: "skid-washout",
      label: "Skids / Washout",
      sublabel: "Hydroplanes past breakpoint",
    },
    {
      id: "over-under",
      label: "Over-Under Cliff",
      sublabel: "Wet inside, snappy outside",
    },
    {
      id: "light-bucket",
      label: bucketLeave,
      sublabel: "Light hit behind headpin",
    },
  ];
}

export function diagnoseShotReaction(
  symptomId: ShotSymptomId,
  pattern: OilPattern,
  profile: BowlerProfile,
  plan: LanePlayPlan,
  transition: TransitionPhase
): ShotDiagnosis {
  const isRH = profile.handedness === "right";
  const insideDir = isRH ? "left" : "right";
  const outsideDir = isRH ? "right" : "left";
  const cornerPin = isRH ? "10-pin" : "7-pin";
  const wrapPin = isRH ? "6-pin" : "4-pin";
  const highPin = isRH ? "4-pin" : "6-pin";
  const bucket = isRH ? "2-8 / bucket" : "3-9 / bucket";

  const isHeavyOrLong = pattern.lengthFeet >= 43 || pattern.volumeMl >= 30;
  const isShortOrFlat = pattern.lengthFeet <= 37 || pattern.ratio <= 2.3;

  switch (symptomId) {
    case "flat-corner": {
      // Weak 10/7: ball burned energy early OR entered with too little angle
      const moveIn = transition !== "fresh" || plan.matchClass === "Rev-Dominant";
      const nextStand = round1(
        clamp(plan.standBoard + (moveIn ? 2.0 : -1.5), 8, 38)
      );
      const nextTarget = round1(
        clamp(plan.targetArrowsBoard + (moveIn ? 1.0 : -1.0), 4, 28)
      );

      return {
        id: symptomId,
        label: `Flat ${cornerPin}`,
        shortTag: "Deflection / Early Energy Loss",
        physicsCause: moveIn
          ? `On ${pattern.name} (${transition}), your ball is reading friction too early in the heads and rolling out before the ${plan.breakpointDistanceFt}' breakpoint, causing it to deflect weakly off the headpin.`
          : `At ${profile.speedMph.toFixed(1)} mph on ${pattern.volumeMl.toFixed(1)} mL of oil, the ball is arriving at the pocket with a shallow entry angle and deflecting off the pocket.`,
        alignmentMove: moveIn
          ? `Move slide foot 2 boards ${insideDir} (to bd ${nextStand}) and target 1 board ${insideDir} (to bd ${nextTarget}) to find fresher front oil.`
          : `Move 1.5 boards ${outsideDir} with your feet (to bd ${nextStand}) and 1 board ${outsideDir} at the arrows (to bd ${nextTarget}) to get closer to friction.`,
        nextStandBoard: nextStand,
        nextTargetBoard: nextTarget,
        physicalTweak: moveIn
          ? "Keep wrist firm through release and add 0.3–0.5 mph of launch speed or slight loft past the foul line."
          : "Soften launch speed by 0.5 mph and stay behind the ball longer to build stronger midlane roll.",
        equipmentTweak: moveIn
          ? `Ball down to your Transition Step-Down (${plan.ballRecommendations[1]?.coverstock ?? "cleaner pearl"}) so the ball retains energy for the pins.`
          : `Add surface teeth (2000 → 1000 Abralon) or ball up to a stronger asymmetric solid to dig through the ${pattern.lengthFeet}' oil.`,
        quickNoteTemplate: `Left flat ${cornerPin} on ${transition} oil. Moved to stand ${nextStand} / target ${nextTarget} and adjusted coverstock for better continuation.`,
      };
    }

    case "ringing-corner": {
      // Ringing 10/7: very close! Just slightly too sharp/late or half-board deep
      const nextStand = round1(clamp(plan.standBoard + 1.0, 8, 38));
      const nextTarget = round1(clamp(plan.targetArrowsBoard + 0.5, 4, 28));

      return {
        id: symptomId,
        label: `Ringing ${cornerPin}`,
        shortTag: "Late Entry / Steep Angle",
        physicsCause: `The ball drove strongly into the pocket, sending the ${wrapPin} around the ${cornerPin}. You are less than half a board from a flush strike—the ball simply finished slightly late off the ${plan.breakpointDistanceFt}' breakpoint.`,
        alignmentMove: `Micro-move: step 6 inches forward or back on the approach, OR shift feet 1 board ${insideDir} (to bd ${nextStand}) and target 0.5 board ${insideDir} (to bd ${nextTarget}) to blend the entry angle.`,
        nextStandBoard: nextStand,
        nextTargetBoard: nextTarget,
        physicalTweak:
          "Do not make a huge adjustment. Slightly reduce axis rotation by 5° or move 4–6 inches back on the approach to let the ball finish a fraction earlier.",
        equipmentTweak:
          "Stay with the same ball—this reaction is dialed in. Only change if you leave two ringing corners in a row on the same lane.",
        quickNoteTemplate: `Ringing ${cornerPin}s on ${pattern.name} (${transition}). Made micro 1-and-0.5 ${insideDir} move to stand ${nextStand} / target ${nextTarget}.`,
      };
    }

    case "high-flush": {
      const nextStand = round1(clamp(plan.standBoard + 2.0, 8, 38));
      const nextTarget = round1(clamp(plan.targetArrowsBoard + 1.0, 4, 28));

      return {
        id: symptomId,
        label: `High Flush / ${highPin}`,
        shortTag: "Slightly Early Traction",
        physicsCause: `The ball caught the dry friction just before board ${plan.breakpointBoard} and drove high through the headpin, leaving the ${highPin} (or light 4-9). Fronts are beginning to open up on ${pattern.name}.`,
        alignmentMove: `Classic 2-and-1 move: shift feet 2 boards ${insideDir} (to bd ${nextStand}) and eyes 1 board ${insideDir} (to bd ${nextTarget}) while keeping the same downlane breakpoint.`,
        nextStandBoard: nextStand,
        nextTargetBoard: nextTarget,
        physicalTweak:
          "Keep tempo smooth and avoid slowing down at the line—project the ball firmly through the arrows into the heavier center oil.",
        equipmentTweak:
          transition === "fresh"
            ? "Stay with your starting ball and chase the oil line inside first."
            : `If another 2-and-1 move still goes high, step down to your ${plan.ballRecommendations[1]?.coverstock ?? "cleaner pearl"} to clear the burned fronts.`,
        quickNoteTemplate: `Going high / leaving ${highPin}. Made 2-and-1 ${insideDir} move to stand ${nextStand} / target ${nextTarget}.`,
      };
    }

    case "brooklyn": {
      const moveAmt = isShortOrFlat ? 3.5 : 3.0;
      const nextStand = round1(clamp(plan.standBoard + moveAmt, 8, 38));
      const nextTarget = round1(clamp(plan.targetArrowsBoard + 2.0, 4, 28));

      return {
        id: symptomId,
        label: "Brooklyn / Through the Nose",
        shortTag: "Excessive Early Hook",
        physicsCause: `Too much friction for your current ball/surface on ${pattern.name} (${pattern.ratioLabel} ratio). Either the outer track has completely burned up or your coverstock is grabbing well before ${plan.skidEndFt} feet.`,
        alignmentMove: `Jump decisively: move feet ${moveAmt} boards ${insideDir} (to bd ${nextStand}) and target 2 boards ${insideDir} (to bd ${nextTarget}) into the center oil pool.`,
        nextStandBoard: nextStand,
        nextTargetBoard: nextTarget,
        physicalTweak:
          "Increase ball speed by 0.5–1.0 mph and lower hand rotation slightly so the ball clears the heads cleanly.",
        equipmentTweak: `Immediate ball-down signal: switch to a higher-RG, cleaner coverstock (${plan.ballRecommendations[1]?.coverstock ?? "Pearl Reactive"}) or drop surface aggression.`,
        quickNoteTemplate: `Hooked Brooklyn / nose. Jumped ${moveAmt} boards ${insideDir} (stand ${nextStand} / target ${nextTarget}) and balled down.`,
      };
    }

    case "early-rollout": {
      const nextStand = round1(clamp(plan.standBoard + 3.0, 8, 38));
      const nextTarget = round1(clamp(plan.targetArrowsBoard + 1.5, 4, 28));

      return {
        id: symptomId,
        label: "Early Roll-Out",
        shortTag: "Heads Burned / Too Much Surface",
        physicsCause: `The ball is transitioning from skid to roll before the ${pattern.lengthFeet}' cutoff—often looks like the ball "stops hooking" downlane because it already spent all its axis energy in the fronts.`,
        alignmentMove: `Move feet 3 boards ${insideDir} (to bd ${nextStand}) and eyes 1.5 boards ${insideDir} (to bd ${nextTarget}) to get the ball back into fresh front-lane oil.`,
        nextStandBoard: nextStand,
        nextTargetBoard: nextTarget,
        physicalTweak:
          "Add gentle loft 1–2 feet past the foul line to clear the scorched heads and preserve axis tilt.",
        equipmentTweak: `Do NOT ball up! Ball DOWN to a cleaner, higher-RG shiny cover (${plan.ballRecommendations[1]?.coverstock ?? "Clean Pearl"}) so the ball saves its hook for the backend.`,
        quickNoteTemplate: `Ball rolling out early in heads. Moved ${insideDir} to stand ${nextStand} / target ${nextTarget} and switched to cleaner higher-RG cover.`,
      };
    }

    case "skid-washout": {
      const nextStand = round1(clamp(plan.standBoard - 2.0, 8, 38));
      const nextTarget = round1(clamp(plan.targetArrowsBoard - 1.5, 4, 28));

      return {
        id: symptomId,
        label: "Skidding Past Breakpoint / Washout",
        shortTag: "Insufficient Midlane Traction",
        physicsCause: isHeavyOrLong
          ? `${pattern.name} carries ${pattern.volumeMl.toFixed(1)} mL of oil to ${pattern.lengthFeet} feet. Your ball is hydroplaning past board ${plan.breakpointBoard} without enough time to recover before the pins.`
          : `Oil carrydown into the ${plan.breakpointDistanceFt}–46 ft zone is causing your polished or weaker coverstock to slide past the breakpoint.`,
        alignmentMove: `Move feet 2 boards ${outsideDir} (to bd ${nextStand}) and target 1.5 boards ${outsideDir} (to bd ${nextTarget}) to tighten your launch angle and keep the ball closer to the friction edge.`,
        nextStandBoard: nextStand,
        nextTargetBoard: nextTarget,
        physicalTweak:
          "Reduce launch speed by 0.5–1.0 mph and reduce axis rotation (come more up the back of the ball) so the core revs up earlier.",
        equipmentTweak: `Ball up to a duller, stronger solid coverstock (${plan.ballRecommendations[0]?.coverstock ?? "Strong Solid Reactive"}) at 1000–2000 Abralon.`,
        quickNoteTemplate: `Ball skidding past breakpoint / washouts. Tightened angle ${outsideDir} to stand ${nextStand} / target ${nextTarget} with stronger dull surface.`,
      };
    }

    case "over-under": {
      const nextStand = round1(clamp(plan.standBoard - 1.0, 8, 38));
      const nextTarget = round1(clamp(plan.targetArrowsBoard - 0.5, 4, 28));

      return {
        id: symptomId,
        label: "Over-Under (Wet / Dry Cliff)",
        shortTag: "Sharp Ratio Cliff Reaction",
        physicsCause: `The lane has developed a sharp oil cliff around board ${Math.round(plan.breakpointBoard + 1)}: shots missed 1 board inside hydroplane in the puddle, while shots missed 1 board outside snap violently off dry friction.`,
        alignmentMove: `Close down your launch angle by moving feet 1 board ${outsideDir} (to bd ${nextStand}) and target 0.5 board ${outsideDir} (to bd ${nextTarget})—swinging less width reduces the wet/dry penalty.`,
        nextStandBoard: nextStand,
        nextTargetBoard: nextTarget,
        physicalTweak:
          "Play straighter through the front part of the lane and keep your hand behind the ball (less side rotation) to calm down the backend jump.",
        equipmentTweak: `Switch to a smoother, duller benchmark piece or Control option (${plan.ballRecommendations[2]?.coverstock ?? "Dull Symmetric Solid / Urethane"})—dull surface blends the wet/dry boundary.`,
        quickNoteTemplate: `Severe wet/dry cliff around bd ${Math.round(plan.breakpointBoard + 1)}. Closed angles (stand ${nextStand} / target ${nextTarget}) and switched to duller smooth ball.`,
      };
    }

    case "light-bucket":
    default: {
      const nextStand = round1(clamp(plan.standBoard - 1.5, 8, 38));
      const nextTarget = round1(clamp(plan.targetArrowsBoard - 1.0, 4, 28));

      return {
        id: symptomId,
        label: `Light Pocket (${bucket})`,
        shortTag: "Slightly Late / Weak Entry",
        physicsCause: `Your ball crossed the ${plan.breakpointDistanceFt}' breakpoint a board outside or carried slightly too much speed through the ${pattern.volumeMl.toFixed(1)} mL midlane puddle, hitting behind the headpin.`,
        alignmentMove: `Move feet 1.5 boards ${outsideDir} (to bd ${nextStand}) and eyes 1 board ${outsideDir} (to bd ${nextTarget}) to let the ball catch friction earlier.`,
        nextStandBoard: nextStand,
        nextTargetBoard: nextTarget,
        physicalTweak:
          "Drop launch speed by 0.5 mph and ensure a clean, unhurried follow-through without pulling the ball inside.",
        equipmentTweak:
          "If moving outside runs into carrydown, knock the sheen off your ball with a 2000 Abralon pad or step up to a stronger solid cover.",
        quickNoteTemplate: `Light hits / ${bucket}. Shifted ${outsideDir} to stand ${nextStand} / target ${nextTarget} and slowed launch speed slightly.`,
      };
    }
  }
}
