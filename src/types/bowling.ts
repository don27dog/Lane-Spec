export type Handedness = "right" | "left";

export type BowlerStyleArchetype =
  | "stroker"
  | "tweener"
  | "cranker"
  | "two-hander";

export type PatternCategory = "House" | "Challenge" | "Sport";

export type ProfileShape =
  | "wall"
  | "christmas-tree"
  | "flat"
  | "crowned"
  | "reverse-block"
  | "tapered";

export type TransitionPhase = "fresh" | "transition" | "burn";

export type MatchRatioClass =
  | "Speed-Dominant"
  | "Balanced / Matched"
  | "Rev-Dominant";

export interface BowlerProfile {
  handedness: Handedness;
  style: BowlerStyleArchetype;
  speedMph: number; // Launch speed off hand (12.0 - 20.5)
  revRate: number; // RPM (150 - 550)
  axisRotation: number; // Degrees (15 - 75)
  axisTilt: number; // Degrees (5 - 25)
  laneSurface: "synthetic" | "wood";
}

export interface OilPattern {
  id: string;
  name: string;
  organization: string;
  lengthFeet: number;
  volumeMl: number;
  ratio: number; // e.g., 2.5 means 2.5:1
  ratioLabel: string;
  category: PatternCategory;
  forwardPercent: number;
  reversePercent: number;
  profileShape: ProfileShape;
  outsideFriction: "High" | "Moderate" | "Low";
  /** 20 values (0..100 normalized oil units) from Board 1 (outer edge) to Board 20 (center) */
  crossSection20: number[];
  characteristicsSummary: string;
  keyCharacteristics: string[];
  transitionNotes: string;
  /** Optional fields populated when scanned via Gemini Vision */
  isScanned?: boolean;
  scannedAt?: string;
  aiCoachRecommendation?: string;
  recommendedCoverstock?: string;
  confidence?: number;
  thumbnailDataUrl?: string;
}

export interface BallRecommendation {
  slot: "Primary Starting Ball" | "Transition Step-Down" | "Control / Alternate";
  coverstock: string;
  coreType: string;
  rgDiffSpec: string;
  surfaceFinish: string;
  motionShape: string;
  layoutHint: string;
  rationale: string;
}

export interface LanePlayPlan {
  matchClass: MatchRatioClass;
  matchScore: number; // -1 (very speed-dominant) to +1 (very rev-dominant)
  ruleOf31Board: number;
  standBoard: number; // Slide foot board (counted from bowler's gutter)
  laydownBoard: number; // Ball laydown at foul line
  targetArrowsBoard: number; // Target board at 15 ft arrows
  breakpointBoard: number; // Exit board at breakpoint distance
  breakpointDistanceFt: number;
  skidEndFt: number;
  hookEndFt: number;
  entryAngleDeg: number;
  missRoomBoards: number;
  shapeLabel: string;
  lengthClass: "Short" | "Medium-Short" | "Medium" | "Medium-Long" | "Long";
  volumeClass: "Low" | "Moderate" | "Medium-Heavy" | "Heavy";
  adjustmentTriggers: {
    highFlushOrBrooklyn: string;
    lightOrFlatTen: string;
    transitionMove: string;
  };
  ballRecommendations: BallRecommendation[];
}

export type ShotSymptomId =
  | "flat-corner"
  | "ringing-corner"
  | "high-flush"
  | "brooklyn"
  | "early-rollout"
  | "skid-washout"
  | "over-under"
  | "light-bucket";

export interface ShotDiagnosis {
  id: ShotSymptomId;
  label: string;
  shortTag: string;
  physicsCause: string;
  alignmentMove: string;
  nextStandBoard: number;
  nextTargetBoard: number;
  physicalTweak: string;
  equipmentTweak: string;
  quickNoteTemplate: string;
}

export interface PairNote {
  id: string;
  patternId: string;
  patternName: string;
  centerName: string;
  pairNumber: string;
  dateIso: string;
  ballUsed: string;
  standBoard: string;
  targetBoard: string;
  breakpointBoard: string;
  blockScore?: string;
  topographyAndMoves: string;
  createdAt: number;
}

