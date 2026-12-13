# LaneSpec — Bowling Oil Pattern Scanner & Ball Motion Advisor

LaneSpec is a full-stack web application for competitive league and tournament bowlers. Upload or photograph any Kegel, PBA, USBC, or local center oil pattern sheet to extract its specifications, visualize the oil topography across a 60-foot lane, and generate custom stand, target, breakpoint, and ball motion recommendations calibrated to your bowling style.

---

## Core Features

### 1. Oil Pattern Sheet Scanner
- Upload screenshots or take a photo of any Kegel, USBC, PBA, or league oil pattern graph.
- Extracts pattern length (ft), total oil volume (mL), center-to-outside oil ratio, forward/reverse percentages, cross-sectional oil profile (boards 1–39), key characteristics, transition behavior, and tailored coverstock advice via a server-side vision API (`/api/analyze-pattern`).
- Includes a built-in **Sample Kegel Sheet Generator** so you can test live image scanning immediately without a physical printout.
- Scanned sheets are saved locally in your browser for quick reference at the bowling center.

### 2. Full-Width Pattern Overview
- Automatically expands and scrolls to the top whenever a pattern is selected or scanned.
- Displays pattern length, total volume, oil ratio, forward/reverse split, Rule of 31 baseline, oil shape characteristics, expected transition profile, and scanned coaching notes.

### 3. Interactive 60-Foot Lane Schematic
- Precision SVG lane diagram with approach dots, foul line, 15-foot targeting arrows, 34–43 ft range finders, oil cutoff line, and 10-pin rack.
- Automatically mirrors board orientation for **Right-Handed** (Board 1 bottom) and **Left-Handed** (Board 1 top) bowlers.
- Hover anywhere across the lane to inspect exact foot distance, board number, oil density units, and lane zone (Heads / Midlane / Backend).
- Toggleable overlays for **Oil Map**, **Ball Path** (color-coded across Skid, Hook, and Roll phases), **Phase Brackets**, and **Miss Room Envelope**.
- Paired with a live **Cross-Sectional Oil Topography** bar graph (boards 1–39) marking your target and breakpoint boards against the oil cliff.

### 4. Bowler Style Calibration & Custom Ball Motion Advisor
- Quick presets for **Stroker**, **Tweener**, **Cranker**, and **Two-Hander**, plus fine-grained sliders for **Launch Speed (mph)**, **Rev Rate (rpm)**, **Axis Rotation (°)**, **Axis Tilt (°)**, **Lane Surface (Synthetic / Wood)**, and **Transition State (Fresh / Transition / Burn)**.
- Calculates your **Speed-to-Rev Match Index** (`Speed-Dominant`, `Balanced / Matched`, or `Rev-Dominant`) and adapts Stand, Laydown, Target at Arrows, Expected Breakpoint, and Pocket Entry Angle in real time.
- Recommends a 3-ball tactical lineup (**Primary Starting Ball**, **Transition Step-Down**, and **Control / Alternate**) specifying coverstock chemistry, core symmetry, RG/Differential range, surface grit, motion shape, and drilling layout hint.

### 5. Live Shot Troubleshooter ("What Did My Ball Do?")
- Interactive 8-leave diagnostic panel (hand-aware for 10-pin vs. 7-pin, 4-pin vs. 6-pin, and 2-8 vs. 3-9 leaves).
- Outputs exact next-shot Stand and Target board moves, physical delivery adjustments, and ball/surface changes tailored to the active pattern and transition phase.
- Includes a one-click **Log Move** shortcut into the Center & Pair Notebook.

### 6. Center & Pair Notebook
- Accessible inline beneath the Analyzer for the active pattern and in the dedicated **Notebook** tab.
- Save bowling center name, pair/lane numbers, date, starting ball & surface, Stand/Target/Breakpoint boards, optional series scores, and lane topography quirks or game-by-game moves.
- Supports full create, edit, delete, search, and pattern filtering stored locally in `localStorage`.

### 7. Researched Oil Pattern Library & Play Guide
- Preloaded with 10 real-world oil patterns: Typical House Shot (40'), PBA Cheetah (35'), PBA Viper (37'), PBA Chameleon (39'), PBA Scorpion (42'), PBA Shark (45'), USBC Open Championships (41'), Kegel Bourbon Street (40'), Kegel Winding Road (39'), and Kegel Red Square Flat 1:1 (40').
- Includes an editorial **Play Guide** summarizing pattern anatomy, the Rule of 31 reference table, and coverstock/core matching principles.

---

## Architecture & Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React
- **Backend**: Node.js + Express (`server.ts`) hosting `/api/analyze-pattern` and `/api/health`, serving Vite middleware in development and static `dist/` assets in production
- **Vision Analysis**: `@google/genai` SDK (server-side only; API key never exposed to the client)
- **Persistence**: Browser `localStorage` for bowler calibration profile, scanned oil pattern sheets, and Center & Pair Notebook entries

### Project Structure

```text
server.ts                           # Express server & /api/analyze-pattern endpoint
src/
  App.tsx                           # Main navigation shell, state & localStorage persistence
  types/bowling.ts                  # Shared TypeScript interfaces
  data/oilPatterns.ts               # 10 researched Kegel, PBA, USBC & House Shot patterns
  utils/
    lanePhysics.ts                  # Oil sampling, Rule of 31 adapter & ball motion advisor
    shotTroubleshooter.ts           # Context-aware pin leave & ball reaction diagnostics
    sampleSheetGenerator.ts         # Offscreen canvas Kegel-style sample sheet generator
  components/
    PatternOverviewBanner.tsx       # Full-width top pattern overview & telemetry header
    BowlerControlsPanel.tsx         # Left console: pattern switcher, transition & style sliders
    LaneVisualizer.tsx              # Interactive 60-ft SVG lane schematic & oil cross-section
    AnalysisBreakdown.tsx           # Alignment blueprint & 3-slot ball motion recommendations
    ShotTroubleshooter.tsx          # Interactive "What Did My Ball Do?" diagnostic panel
    PairNotebookView.tsx            # Center & Pair Notebook modal, inline panel & full tab view
    PatternScannerModal.tsx         # Drag-and-drop / camera sheet upload & AI extraction flow
    PatternLibraryView.tsx          # Searchable & filterable library and Saved Scans views
    LanePlayGuideView.tsx           # Oil pattern research & Rule of 31 reference guide
```

---

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and set your API key:
   ```bash
   cp .env.example .env
   ```
   Set `GEMINI_API_KEY` inside `.env`.
3. Start the full-stack dev server (runs on `http://localhost:3000`):
   ```bash
   npm run dev
   ```
4. Build and type-check for production:
   ```bash
   npm run lint
   npm run build
   ```

---

## Roadmap Ideas

- **My Bag (Personal Arsenal Matcher)**: Register the specific balls in your bag and match recommendations directly to your owned equipment.
- **Spare System Overlay**: Visualize straight-line and 3-6-9 spare trajectories on the 60-foot lane schematic.
- **Side-by-Side Pattern Comparison**: Overlay two oil patterns' heatmaps and cross-sectional graphs to compare cliffs, volume, and length.
