# ICE · Program Simulator

A standalone figure skating program sandbox for Junior Women and Senior Women. Light blue and white UI, with no career, training calendar, economy or progression.

## Run

```sh
npm ci
npm run dev
```

Open the service on port 3000. `npm run build` creates a static `dist/` deployment.

```sh
npm test
npm run test:browser
```

Browser tests use `/usr/bin/chromium`; set `CHROMIUM_PATH` for another installed executable. No backend is required. Save Program stores the skater and both layouts locally in the browser; Load Saved Program is under Create Skater. A save is optional.

## What is implemented

- All 13 ability stats and 12 advanced jump-specific stats; editable profiles.
- Dynamic jump combinations and Axel sequences, Euler connections, individual jumps, spins, steps and choreographic elements; reorder and second-half toggles.
- Season-isolated validation, live per-element reasons and blocked illegal competition entries. Separate practice mode scores invalid elements/jumps as zero.
- Seeded per-jump execution with specific skill, consistency, rotation, takeoff, landing, fatigue, pressure, day form and mild momentum. Edge and rotation calls can coexist with landing errors. Subsequent jumps after falls/step-outs remain called but receive no value.
- Variable spin/step levels, simulated feature achievement and execution errors.
- Call-specific Scale of Values, GOE linked to execution, three independent components and fall deductions. Instant or live reveals, reruns and full protocols.
- NPCs use hidden differentiated profiles, legal generated programs and the same simulator. SP, FS and combined standings with inspectable protocols.

## Season and sources

The active season is **2026/27**. Source links are in `src/rules/season.js` and in the app’s Rules & Sources disclosure:

- ISU Sports Rules, effective 12 June 2026, Rules 353, 610, 611 and 612.
- ISU Communication 2786, Scale of Values, updated 2 June 2026.
- ISU Communication 2788, levels, GOE and PCS, updated 19 May 2026.
- Singles Technical Panel Handbook, 15 July 2026.
- Referees and Judges Handbook, 2026/27.
- Singles Q&A 3, 8 October 2026 (calls and GOE after interrupted combinations).

Important season changes: six FS jump boxes; two combinations/sequences total; one may contain three listed jumps; only one sequence; Euler restrictions; max three attempts per jump family regardless of revolutions; choreographic spin; no junior FS StSq; REP is 80%. SP junior solo jump is Lutz and flying spin is camel. ChSp1 and ChSq1 are 3.50, with their distinct 0.50-per-GOE steps. PCS factors are 1.33 and 2.67.

### Model boundaries

This is an ISU-inspired simulation, not officiating software or an empirical prediction of a real skater. Probability calibration is game design and is kept separate from the official scoring tables. The interface supports single through quadruple jumps except 4A, as requested; quint jumps are outside the builder. Combination links assume the same rotational direction (T/Lo direct, S/F through Euler, Axel via direct-step sequence).

A complete planned layout is required to enter this game’s competition. ISU maximum element counts can also permit incomplete actual skates; execution does not invent missing-element deductions. Minimum revolutions, position quality, musical interpretation and feature success are abstracted into ability-based outcomes, rather than measured from motion. Levels are simulated feature totals, not a full feature-choreography planner. The GOE is one modeled execution grade, not a nine-judge panel. PCS respects serious-error caps. Age is descriptive; birthdate eligibility, timing, costumes and interruptions are not simulated. Fall deductions are implemented explicitly.

All fields are 6–24 skaters, including the player, so a top-24 cutoff qualifies the entire selected field. Competition tiers are gameplay field-strength presets, not sanctioning rules for a named event. Exact segment ties use SP TES / FS PCS; combined ties use FS total. Remaining exact ties retain starting order.

## Architecture

- `src/data/elements.js` — element catalog and layouts.
- `src/data/scaleOfValues.json` — 346 exact SOV rows, including rotation/edge calls, levels, V values and GOE tables.
- `src/data/skaters.js` — skater presets and NPC profile generation.
- `src/data/probabilities.js` — model calibration and realism presets.
- `src/rules/season.js` — official season requirements, factors, deductions, sources.
- `src/rules/validate.js` — planning and performed-element validation.
- `src/simulation/` — deterministic RNG, jump/spin outcomes, PCS, segment scoring and competitions.
- `src/app.js`, `src/style.css` — responsive UI.

To update the season, replace the season and scoring data, check the validator against changed rules and rerun the rule fixtures and distribution checks. No scoring constants are in the UI.
