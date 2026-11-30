# SYNAPSE: Chronicles of Veridian Bay

**Interactive 3D Cambridge IGCSE Science RPG & Virtual Laboratory**
*Covering Biology (0610), Chemistry (0620), and Physics (0625) / Co-ordinated Sciences (0654) — Core & Supplement*

## Quick Start

```bash
npm install
npm run dev
```

Open **http://localhost:5188/** in your browser.

## Core Features

1. **Complete 47-Unit IGCSE Curriculum (`B1–B21`, `C1–C12`, `P1–P14`)**:
   - Every syllabus unit includes Core + Supplement learning objectives, rendered KaTeX equations, practical Veridian Bay everyday scenarios, interactive 3D animations, hands-on virtual lab goals, and applied mastery checks.
2. **Living 3D Coastal Island (`Veridian Bay`)**:
   - Custom GLSL ocean wave & shoreline foam shader, dynamic 24-hour solar sky & automatic dusk LDR streetlamps, third-person / first-person (`V`) exploration, fast-travel districts, and the **Tri-Lens Field Scanner (`1–4`)**.
3. **6 Multi-Discipline Real-Life District Quests & Synapse Weaver**:
   - **Harbour & Desalination Works** (*Operation Salt & Steam*): Thermal Physics (`P5`) + Simple Distillation (`C12`) + Cellular Osmosis (`B3`) + Sacrificial Hull Protection (`C9`).
   - **Artisan Bakery & Street Kitchen** (*The Perfect Rise*): Oven Heat Transfer (`P5`) + Enzyme Denaturation (`B5`) + Anaerobic Fermentation (`B12`) + Acid-Base Titration (`C7`).
   - **St. Jude Coastal Clinic** (*Pulse, Sight & Half-Life*): Cardiac Output & Oxygen Debt (`B9/B12`) + Diverging Lens Myopia Optics (`P7/B14`) + Gamma Medical Tracers (`P12`).
   - **Eden Terraces Greenhouse** (*Sunlight to Harvest*): Chlorophyll Red/Blue Wavelengths (`B6/P8`) + Haber Equilibrium (`C6`) + Pond Eutrophication Recovery (`B20/C10`).
   - **Helios Tidal & Solar Microgrid** (*Currents of Change*): LDR Potential Divider (`P10`) + Step-Up Grid Transformer $I^2R$ Savings (`P11`) + Green Hydrogen Fuel Cell (`C4`).
   - **Apex Transit & Observatory Ridge** (*Velocity to Cosmos*): Crumple-Zone Impulse (`P3`) + Hydrocarbon Cracking Polymers (`C11`) + Stellar Supernova Nucleosynthesis & Hubble Redshift (`P14/C8`).
4. **12 Hands-On Virtual Lab Benches (3D + 2D Classroom Schematic Fallback) & Concept Constellation (`M`)**:
   - Orbit, zoom, and manipulate apparatus parameters in real time while tracking live physical, chemical, and physiological telemetry, with automatic 2D schematic fallback when WebGL is unavailable.

## Persistence & Mixed-Build Notes

- Learner progress is stored under `localStorage["synapse-veridian-bay-save-v1"]` using an idempotent `rewardLedger` (`exp:<id>`, `quiz:<id>`, `stage:<id>`, `district:<id>`, `synapse:<id>`) merged on every write and synchronized across same-origin tabs via `storage` events.
- Pre-Round-1 `v1` saves (which lacked `rewardLedger`) are automatically normalized on read, preserving existing completion flags, `soundMuted` preference, and earned XP without double-counting.
- **Mixed-build tabs**: If an unpatched pre-Round-1 tab remains open alongside a Round 1 tab, refresh the older tab so all open tabs participate in read-before-write merging (a Round 1 tab will still normalize and merge any legacy `v1` payload it reads before writing).
