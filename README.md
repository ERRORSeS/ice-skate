# ICE · Figure skating program simulator

Standalone, browser-based figure skating sandbox. The existing light-blue/white design, skaters, program builder, Program only mode, save codes and multi-entry competitions are preserved.

## Run and verify

```sh
npm ci
npm run dev
npm test
npm run test:browser
npm run build
```

Development serves port 3000; production is the static `dist/` directory. Browser tests use `/usr/bin/chromium` (override with `CHROMIUM_PATH`).

## Scoring engine 2.0.0

Zero GOE is exactly zero points. Protocols separately show planned/called/adjusted base values, modeled judge grades, GOE points, bonuses, features, deductions and totals.

Official 2026/27 women's presets include Basic, Intermediate and Advanced Novice, Junior and Senior. A separate Custom preset exposes editable regulations. Division controls rules; competition tier controls the rival field and pressure. Program-only ability and PCS attributes stay consistent when the tier changes.

Spins have editable attempted feature plans, individual mastery, per-foot limits, credited/rejected features, position/revolution checks and independent GOE. All NPCs use the same engine and selected regulations. Competition fields support 6–60 entries, configurable qualification, tied places, withdrawals, saved protocols and starting orders.

## Save and import

Save Program produces a copyable code. ICE1 and ICE2 remain importable. New divisions, feature plans and custom metadata use compressed ICE3 codes. Programs are optional local saves; no career is required.

New competition snapshots are stored in local browser history with their engine version. Opening them does not rerun scores. Clearing browser storage removes local history, so retain your program codes separately.

## Documentation

[Scoring overhaul report](SCORING-OVERHAUL.md) covers root causes, changed files, official sources, test coverage, migrations and implementation limits. [Distribution audit](reports/scoring-2.0.0-distributions.json) records the 16,000-skate / 300-competition audit; reproduce it with `node scripts/overhaul-distributions.js`.

## Architecture

- `src/data/`: element catalog, exact SOV rows, skater profiles, spin feature definitions, probability calibration and portable save codes.
- `src/rules/`: versioned season/division presets, safe custom overrides and planned/performed validation.
- `src/simulation/`: RNG, jump/spin outcomes, judging panels, scoring arithmetic, PCS and competitions.
- `src/app.js`, `src/style.css`: existing responsive UI and new settings/protocol details.

This is an ISU-inspired game model, not certified officiating software or an empirical predictor of a real athlete. See the report for the specific modeling limits.
