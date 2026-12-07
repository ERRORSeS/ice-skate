# Scoring overhaul · engine 2.0.0

## Root causes fixed

- The SOV array includes BASE at index 5. Looking up `grade + 5` for GOE 0 returned base value a second time. Zero GOE now explicitly returns 0.00. Point lookups still use each element's own official table, including reduced jump calls and fixed choreographic GOE steps.
- Spin features were counted, then a separate random “lost feature” lowered the level without updating the feature explanation. Every attempted feature now has a credited/rejected result and reason; level derives from credited features and the division cap. Position, revolutions and execution quality are checked separately.
- Program-only competition tier changed all underlying stats, including PCS. Its profile is now constant across tiers. Tiers change rival distribution, pressure and modeled judging-panel size; divisions determine technical rules and factors.
- Competition cutoff was fixed at 24, every field was at most 24, and exact ties were assigned separate positions. Fields now support up to 60, configurable qualification, shared places for unresolved ties, reverse-SP FS starting order with seeded draws for ties, and withdrawal without replacement.
- Results only existed in the current UI state. New competition snapshots are stored locally with the scoring engine, season and division, and reopened without recalculation.

## Regulations

Women's singles presets: Basic Novice, Intermediate Novice, Advanced Novice, Junior, Senior, and separately labeled Custom Women. Junior FS duration is corrected to 3:30. Basic/Intermediate are FS-only; Advanced has a 2:20 SP and 3:00 FS.

Sources checked against the downloaded official documents:

- [ISU Sports Rules, effective 12 June 2026](https://isu-d8g8b4b7ece7aphs.a03.azurefd.net/isudamcontainer/CMS/Corporate-Site/Governance/Isu-Regulations/2026-FS---Pair-Sports-Rules-FINAL-20260513-1778685370-9916.pdf), especially Rules 353, 502, 513, 611 and 612.
- [Communication 2770, revised 11 May 2026](https://isu-d8g8b4b7ece7aphs.a03.azurefd.net/isudamcontainer/CMS/Corporate-Site/Governance/Transparency/ISU-Communications/2770-SP-Novice-Guidelines-2026-27-upd-May11-1778513322-3881.pdf): novice segments, age ranges, element restrictions, levels, PCS, deductions and bonuses.
- [Communication 2786, revised 2 June 2026](https://isu-d8g8b4b7ece7aphs.a03.azurefd.net/isudamcontainer/CMS/Corporate-Site/Governance/Transparency/ISU-Communications/2786-SinglesPairs-SOV-Update-260602-1780481099-6311.pdf): exact SOV/GOE rows and factors.
- [Communication 2788, revised 19 May 2026](https://isu-d8g8b4b7ece7aphs.a03.azurefd.net/isudamcontainer/CMS/Corporate-Site/Governance/Transparency/ISU-Communications/2788-SP-Levels-and-GOE-2026-Updated-MAY-19-1779351385-9626.pdf): levels, GOE and component restrictions.
- July 2026 Technical Panel Handbook, 2026/27 Referees/Judges Handbook, and October 2026 Q&A; URLs remain in `src/rules/season.js`.

Novice presets have no second-half multiplier. Basic/Intermediate level caps are 2, with Basic's one-position spin at B; Advanced cap is 3. Women's PCS factors: Basic 1.67 FS, Intermediate 1.70 FS, Advanced 1.07 SP / 2.13 FS. Novice falls in elements have zero separate deduction; outside-element falls cost 0.50. Advanced eligible 2A/triple bonuses and all-novice six-family variety bonuses are separate from BV and GOE.

## Main files

- `src/data/elements.js`: zero-GOE correction and division templates.
- `src/rules/divisions.js`, `season.js`, `validate.js`, `noviceValidate.js`: season presets, custom overrides and planned/performed validation.
- `src/simulation/scoring.js`, `judgingPanel.js`, `simulate.js`: explicit scoring fields, trimmed modeled judging panels, bonuses and itemized deductions.
- `src/data/spinFeatures.js`, `simulation/spinOutcome.js`: planned features, mastery, per-foot limits, position/revolution checks and credited/rejected explanations.
- `src/simulation/pcsCalculation.js`, `jumpOutcome.js`: independent component marks, per-component factor rounding, shared form and optional readiness attributes.
- `src/simulation/competitionSimulation.js`: qualification, starting order, ties, withdrawals, stable NPCs and recorded histories.
- `src/data/programCode.js`: legacy ICE1/ICE2 import retained; ICE3 carries new divisions, feature plans and custom rules.
- `src/app.js`, `style.css`: preserved visual theme, regulation editor, protocol details, qualification controls and saved competition viewer.

## Verification

`npm test` covers exact GOE arithmetic, combination reference, zero-value elements, call-specific SOV values, bonus separation, novice legality/factors/deductions/bonuses, feature-derived spin levels, repetitions, factored PCS, TES/segment/competition totals, 20-of-30 qualification, ties, starting order, withdrawals, legacy save imports, deterministic seeds and difficulty distributions.

`npm run test:browser` checks existing builder/simulation/save/multi-entry flows, desktop/tablet/mobile width, novice FS-only competition, custom rules and history reopen without score regeneration.

`scripts/overhaul-distributions.js` audits 1,000 FS simulations for each of 16 ability/division combinations (16,000 skates) and 300 full 30-entry competitions. It reports score/PCS distributions, clean/fall rates, spin/step call distributions and winners. A separate 12,000-jump-per-preset check confirmed Casual has fewer errors and Strict ISU has more technical calls than Realistic.

For the same senior FS layout: ability 25 averaged about 42 points; ability 97 about 146. Strong skaters had about 95% clean individual jump outcomes and about 0.17 falls per program; poor outcomes remained possible. These are game-calibration observations, not empirical predictions for real athletes.

## Save preservation

Existing local skater/program records are not cleared. ICE1 and ICE2 codes remain importable. New codes use ICE3 only when new metadata requires it; ordinary legacy-shaped saves remain compact ICE2. New competition history is append-only until browser quota is exhausted; a storage failure preserves earlier history and is reported. Old snapshots lacking a version are labeled original/legacy and are never silently recalculated.

There were no career, academy, training or injury-management systems in this standalone application to migrate.

## Remaining limits

- Women's singles only; men's, pairs and ice dance regulations are not implemented.
- Technical feature plans model choreography rather than analyze video. They cover eligibility, per-foot/variation/reuse limits and execution metrics, but not every named position variation or technical-panel judgment in the handbooks. Step variety is a modeled feature, not an individually entered sequence of every turn.
- Musicality, choreography and skating quality are modeled from independent attributes rather than music or motion analysis. Probability and panel variability are gameplay models, not measured real-athlete data.
- Age eligibility relies on the entered age on July 1, not verified birth dates. Duration checks use entered time; there is no per-element clock, costume/prop system or interruption simulation. Rule 502 no-marks treatment for programs at least 30 seconds below the permitted range is implemented. Post-time-limit element exclusion still requires per-element timestamps and is not implemented.
- Custom presets can be contradictory (for example, fewer spin slots than mandatory spin types); validation blocks unusable layouts. The custom NPC template adapter handles ordinary reductions in rotations/counts/levels, but arbitrary configurations may require user-supplied legal program sets instead of generated NPCs.
- Withdrawal before competition is exposed in the entry list. Withdrawal after SP is supported by the engine and regression tests; the UI currently runs the full event in one action.
- NPC development is a small seeded change based on completed local appearances, not a full career system. History is browser-local, not cloud-synced. Existing old app versions did not persist competitions, so results that were never saved cannot be recovered.
