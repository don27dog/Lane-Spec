import React from "react";

const RULE_31_ROWS = [
  { length: 35, bp: 4, tier: "Short", example: "PBA Cheetah", typicalBall: "Urethane or Weak Solid (1000–1500 grit)" },
  { length: 37, bp: 6, tier: "Short-Medium", example: "PBA Viper", typicalBall: "Benchmark Solid or Mild Urethane" },
  { length: 39, bp: 8, tier: "Medium", example: "PBA Chameleon / Winding Road", typicalBall: "Benchmark Symmetric Solid / Hybrid (2000 grit)" },
  { length: 40, bp: 9, tier: "Medium", example: "Bourbon Street / Red Square", typicalBall: "Symmetric Solid (fresh) -> Pearl (transition)" },
  { length: 41, bp: 10, tier: "Medium", example: "USBC Open Team", typicalBall: "Controllable Dull Symmetric Solid" },
  { length: 42, bp: 11, tier: "Medium-Long", example: "PBA Scorpion", typicalBall: "Strong Sanded Solid / Asymmetric (1500 grit)" },
  { length: 45, bp: 14, tier: "Long", example: "PBA Shark", typicalBall: "Heavy-Oil Low-RG Asymmetric Solid (500–1000 grit)" },
];

export const LanePlayGuideView: React.FC = () => {
  return (
    <div className="max-w-5xl space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">
          Oil Pattern Research & Lane Play Reference
        </h1>
        <p className="text-sm text-slate-500 mt-1.5 max-w-2xl leading-relaxed">
          Core Kegel, USBC, and PBA conditioning principles used to translate any oil pattern graph into a repeatable stand, target, breakpoint, and ball motion plan.
        </p>
      </div>

      {/* Section 1: Reading a Pattern Sheet */}
      <section className="bg-white border border-slate-200 rounded-md p-6">
        <h2 className="font-display text-base font-semibold text-slate-900 mb-4">
          01. Anatomy of an Oil Pattern Sheet
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-slate-600 leading-relaxed">
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900 mb-1">
              Pattern Length (Feet)
            </h3>
            <p className="text-xs leading-relaxed">
              The distance oil extends down the 60-foot lane. Short patterns (32–36 ft) leave 24+ feet of uncovered backend friction and demand playing near the gutter; long patterns (44–48 ft) leave only 12–16 feet of dry lane, pushing bowlers deep inside with strong surface prep.
            </p>
          </div>
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900 mb-1">
              Total Oil Volume (mL)
            </h3>
            <p className="text-xs leading-relaxed">
              Measured in milliliters per lane. League house shots typically apply 18–24 mL, whereas modern PBA and USBC sport patterns regularly apply 26–34 mL. Higher volume resists friction, requiring lower surface grits (500–2000 Abralon) or slower ball speeds to initiate midlane roll.
            </p>
          </div>
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900 mb-1">
              Center-to-Outside Oil Ratio
            </h3>
            <p className="text-xs leading-relaxed">
              Compares oil units in the center track against the outside boards. House shots (8:1 to 12:1+) build a dry outside bumper that funnels errant shots back to the pocket. Challenge patterns run 4:1–7:1, while Sport/PBA patterns stay below 3:1—reducing miss room to roughly 1–1.5 boards.
            </p>
          </div>
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900 mb-1">
              Forward vs. Reverse Oil Split
            </h3>
            <p className="text-xs leading-relaxed">
              Lane machines lay oil while traveling toward the pins (Forward) and returning to the foul line (Reverse). Higher forward percentages (60%+) push heavier oil into the heads; higher reverse percentages (40–48%) smooth out the taper and preserve midlane hold longer into a tournament block.
            </p>
          </div>
        </div>
      </section>

      {/* Section 2: Rule of 31 Table */}
      <section className="bg-white border border-slate-200 rounded-md overflow-hidden">
        <div className="p-6 border-b border-slate-200">
          <h2 className="font-display text-base font-semibold text-slate-900">
            02. The Rule of 31 & Breakpoint Targeting
          </h2>
          <p className="text-xs text-slate-600 mt-1.5 max-w-3xl leading-relaxed">
            Subtract 31 from the oil pattern distance in feet to find the optimal exit board where your ball should leave the oil and begin hooking toward the pocket. On high-ratio house shots, play the edge of the oil wall rather than strict Rule of 31; on Challenge and Sport patterns, Rule of 31 is your primary anchor.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-mono uppercase">
                <th className="py-2.5 px-5 font-medium">Length</th>
                <th className="py-2.5 px-5 font-medium">Rule of 31 Breakpoint</th>
                <th className="py-2.5 px-5 font-medium">Class</th>
                <th className="py-2.5 px-5 font-medium">Reference Pattern</th>
                <th className="py-2.5 px-5 font-medium">Typical Fresh Motion</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {RULE_31_ROWS.map((row) => (
                <tr key={row.length} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-5 font-mono tabular-nums font-semibold text-slate-900">
                    {row.length} ft
                  </td>
                  <td className="py-2.5 px-5 font-mono tabular-nums font-semibold text-amber-700">
                    Board {row.bp}
                  </td>
                  <td className="py-2.5 px-5 text-slate-700">{row.tier}</td>
                  <td className="py-2.5 px-5 text-slate-700 font-medium">{row.example}</td>
                  <td className="py-2.5 px-5 text-slate-600">{row.typicalBall}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 3: Matching Ball Motion to Bowling Style */}
      <section className="bg-white border border-slate-200 rounded-md p-6">
        <h2 className="font-display text-base font-semibold text-slate-900 mb-4">
          03. Matching Coverstock, Core & Surface to Your Style
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
          <div className="space-y-2">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Speed-Dominant Bowlers
            </h3>
            <p className="text-slate-600 leading-relaxed">
              Ball velocity outpaces rev rate, causing longer skid and potential deflection off the pocket. Prioritize <strong className="text-slate-900">lower-RG cores (2.46–2.50)</strong>, stronger solid reactive coverstocks, and duller surface prep (1000–2000 Abralon) so the ball reads the midlane early.
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Balanced / Matched Bowlers
            </h3>
            <p className="text-slate-600 leading-relaxed">
              Rev rate matches launch speed cleanly (roughly 315–355 rpm at 16.5 mph). Start with <strong className="text-slate-900">benchmark symmetric solids or hybrids</strong> at 2000–3000 grit to read lane transition accurately, then ball down to pearls once the track dries.
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Rev-Dominant & Two-Handers
            </h3>
            <p className="text-slate-600 leading-relaxed">
              High revs create early traction and can burn up energy in the fronts. Favor <strong className="text-slate-900">higher-RG cores (2.52–2.58)</strong>, cleaner hybrid or pearl covers on medium-to-burn lanes, and smooth low-diff urethane on short flat patterns to prevent violent over-hook.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
