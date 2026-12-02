import React from 'react';
import type { CurriculumTopic } from '../../types/game';
import type { TelemetryReadout } from './labParameterSpecs';
import { LAB_PARAMETER_SPECS } from './labParameterSpecs';

interface SchematicLabBenchProps {
  topic: CurriculumTopic;
  params: Record<string, number>;
  telemetry: TelemetryReadout[];
  webglFallbackReason?: boolean;
}

function wavelengthColor(nm: number): string {
  if (nm < 450) return '#6366f1';
  if (nm < 495) return '#3b82f6';
  if (nm < 565) return '#22c55e';
  if (nm < 595) return '#eab308';
  if (nm < 630) return '#f97316';
  return '#ef4444';
}

export const SchematicLabBench: React.FC<SchematicLabBenchProps> = ({
  topic,
  params,
  telemetry,
  webglFallbackReason = false,
}) => {
  const specs = LAB_PARAMETER_SPECS[topic.labArchetype];

  return (
    <div
      data-testid="schematic-lab-bench"
      className="flex h-full w-full flex-col justify-between gap-3 bg-slate-950 p-4 text-slate-100"
    >
      {webglFallbackReason && (
        <div
          role="status"
          className="rounded-lg border border-cyan-400/40 bg-cyan-950/50 px-3 py-2 text-xs text-cyan-100"
        >
          <strong className="text-cyan-300">Classroom 2D Schematic Bench Active:</strong> 3D WebGL
          rendering is unavailable on this browser, so interactive 2D apparatus schematics and live
          IGCSE telemetry are active with full practical credit.
        </div>
      )}

      {topic.labArchetype === 'greenhouse-eco' ? (
        <GreenhouseSchematic params={params} telemetry={telemetry} />
      ) : topic.labArchetype === 'atomic-bonding' ? (
        <StoichiometrySchematic params={params} />
      ) : (
        <GenericApparatusSchematic topic={topic} params={params} specs={specs} />
      )}
    </div>
  );
};

const GreenhouseSchematic: React.FC<{
  params: Record<string, number>;
  telemetry: TelemetryReadout[];
}> = ({ params, telemetry }) => {
  const dist = params.lampDistance ?? 75;
  const wl = params.wavelengthNm ?? 540;
  const co2 = params.co2Conc ?? 0.03;
  const beamHex = wavelengthColor(wl);
  const bubbleReadout = telemetry.find((t) => t.label === 'O2 Evolution Rate')?.value ?? '0 bubbles/min';

  // Normalize lamp top offset (10cm = close to plant, 100cm = high up)
  const lampTopPct = Math.max(6, Math.min(52, ((100 - dist) / 90) * 46 + 6));

  return (
    <div className="relative flex flex-1 flex-col items-center justify-between rounded-xl border border-white/10 bg-slate-900/80 p-4">
      <div className="flex w-full items-center justify-between text-xs text-slate-300">
        <span>2D Photobioreactor Bench</span>
        <span className="font-mono font-bold text-emerald-300">{bubbleReadout}</span>
      </div>

      <svg
        viewBox="0 0 360 170"
        className="my-2 h-40 w-full max-w-md"
        role="img"
        aria-label={`Hydroponic photobioreactor schematic: lamp at ${dist} cm emitting ${wl} nm light with ${co2}% CO2, producing ${bubbleReadout}`}
      >
        {/* Grow-Lamp Bar */}
        <rect
          x="75"
          y={lampTopPct}
          width="130"
          height="12"
          rx="4"
          fill={beamHex}
        />
        {/* Light Cone */}
        <polygon
          points={`85,${lampTopPct + 12} 195,${lampTopPct + 12} 225,145 55,145`}
          fill={beamHex}
          fillOpacity="0.18"
        />
        {/* Hydroponic Canopy Leaves */}
        <rect x="70" y="142" width="140" height="16" rx="4" fill="#334155" />
        <ellipse cx="115" cy="126" rx="22" ry="9" fill="#22c55e" />
        <ellipse cx="145" cy="118" rx="24" ry="10" fill="#16a34a" />
        <ellipse cx="170" cy="128" rx="20" ry="8" fill="#22c55e" />

        {/* O2 Bubble Column */}
        <rect x="255" y="28" width="68" height="128" rx="8" fill="#0f172a" stroke="#38bdf8" strokeOpacity="0.4" />
        <circle cx="289" cy="125" r="5" fill="#bae6fd" />
        <circle cx="280" cy="98" r="4" fill="#bae6fd" />
        {co2 >= 0.1 && (
          <>
            <circle cx="298" cy="74" r="5" fill="#34d399" />
            <circle cx="285" cy="50" r="6" fill="#34d399" />
          </>
        )}
        <text x="289" y="20" textAnchor="middle" fill="#94a3b8" fontSize="10">
          CO2: {co2}%
        </text>
      </svg>

      <div className="flex flex-wrap gap-3 text-[11px] text-slate-300">
        <span>Distance: <strong>{dist} cm</strong></span>
        <span>Wavelength: <strong>{wl} nm</strong></span>
        <span>CO2 Enrichment: <strong>{co2}%</strong></span>
      </div>
    </div>
  );
};

const StoichiometrySchematic: React.FC<{ params: Record<string, number> }> = ({ params }) => {
  const mode = Math.round(params.bondMode ?? 0);
  const z = Math.round(params.atomicNumber ?? 6);
  const crackTemp = params.crackingTemp ?? 25;

  if (mode === 2) {
    const validCarbonOxygen = z >= 6 && z <= 8;
    return (
      <div className="flex flex-1 flex-col justify-between rounded-xl border border-white/10 bg-slate-900/80 p-4">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-amber-300">
            Mode 2: Avogadro Molar Gas Chambers (r.t.p. = 24 dm³/mol)
          </span>
          <span className="font-mono text-cyan-300">Selector Z = {z}</span>
        </div>

        <div className="my-3 grid grid-cols-3 gap-2.5 text-center">
          <div className="rounded-lg border border-sky-400/40 bg-sky-950/40 p-3">
            <div className="font-mono text-xs font-bold text-sky-300">1 mol CH4(g)</div>
            <div className="mt-1 text-base font-extrabold text-white">24 dm³</div>
            <div className="mt-0.5 text-[10px] text-slate-400"> Limiting Fuel</div>
          </div>
          <div className="rounded-lg border border-rose-400/40 bg-rose-950/40 p-3">
            <div className="font-mono text-xs font-bold text-rose-300">2 mol O2(g)</div>
            <div className="mt-1 text-base font-extrabold text-white">48 dm³</div>
            <div className="mt-0.5 text-[10px] text-slate-400">2 × 24 dm³ Required</div>
          </div>
          <div className="rounded-lg border border-emerald-400/40 bg-emerald-950/40 p-3">
            <div className="font-mono text-xs font-bold text-emerald-300">1 mol CO2(g)</div>
            <div className="mt-1 text-base font-extrabold text-white">24 dm³</div>
            <div className="mt-0.5 text-[10px] text-slate-400">+ 2 mol H2O(l)</div>
          </div>
        </div>

        <p className="text-center text-xs text-slate-300">
          {validCarbonOxygen
            ? 'Complete combustion ratio active: 1 volume CH4 : 2 volumes O2 → 1 volume CO2 at r.t.p.'
            : 'Adjust Atomic / Chain Number Z between 6 and 8 to load the Carbon/Oxygen stoichiometric trial.'}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-white/10 bg-slate-900/80 p-4 text-center">
      <div className="text-sm font-bold text-cyan-300">
        {mode === 0
          ? `Mode 0 Preview: Bohr Atomic Shell Structure (Z = ${z})`
          : mode === 1
          ? `Mode 1: Giant Ionic Crystal Lattice (Z = ${z})`
          : `Mode 3: Catalytic Hydrocarbon Cracking (${crackTemp} °C)`}
      </div>
      <p className="mt-2 max-w-md text-xs text-slate-300">
        {topicHintText(mode)}
      </p>
    </div>
  );
};

function topicHintText(mode: number): string {
  if (mode === 0) {
    return 'Currently in Atomic Shell Preview. For C3 Stoichiometry practical verification, switch Mode to 2 (Gas Moles) to measure molar gas volumes at r.t.p.';
  }
  if (mode === 1) {
    return 'Alternating cations and anions arranged in a regular 3D electrostatic lattice.';
  }
  return 'Heating long-chain decane over Al2O3 catalyst (>= 550 °C) yields octane + unsaturated ethene.';
}

const GenericApparatusSchematic: React.FC<{
  topic: CurriculumTopic;
  params: Record<string, number>;
  specs: (typeof LAB_PARAMETER_SPECS)[CurriculumTopic['labArchetype']];
}> = ({ topic, params, specs }) => {
  return (
    <div className="flex flex-1 flex-col justify-between rounded-xl border border-white/10 bg-slate-900/80 p-4">
      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-cyan-300">
          {topic.labTitle} (2D Schematic View)
        </div>
        <p className="mt-1 text-xs text-slate-300">{topic.animationSummary}</p>
      </div>

      <div className="my-3 grid grid-cols-2 gap-2">
        {specs.map((sp) => {
          const val = params[sp.key] ?? sp.defaultValue;
          const pct = Math.max(0, Math.min(100, ((val - sp.min) / (sp.max - sp.min || 1)) * 100));
          return (
            <div key={sp.key} className="rounded-lg border border-white/10 bg-slate-950 p-2.5">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-300">{sp.label}</span>
                <span className="font-mono text-cyan-300">
                  {val} {sp.unit}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div className="h-full bg-cyan-400 transition-all" style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
