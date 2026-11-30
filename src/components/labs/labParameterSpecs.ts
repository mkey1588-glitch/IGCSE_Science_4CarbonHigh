import type { LabArchetype, LabParameterSpec } from '../../types/game';

export const LAB_PARAMETER_SPECS: Record<LabArchetype, LabParameterSpec[]> = {
  'cell-osmosis': [
    { key: 'soluteConc', label: 'External Solute Conc.', unit: 'mol/dm³', min: 0.0, max: 1.0, step: 0.02, defaultValue: 0.2 },
    { key: 'atpLevel', label: 'Cellular ATP Supply', unit: '%', min: 0, max: 100, step: 5, defaultValue: 60 },
    { key: 'reagentMode', label: 'Bench Mode (0:Osmosis 1:Food 2:Microbe)', unit: 'mode', min: 0, max: 2, step: 1, defaultValue: 0 },
    { key: 'magnification', label: 'Microscope Magnification', unit: '×', min: 100, max: 1000, step: 50, defaultValue: 400 },
  ],
  'enzyme-respiration': [
    { key: 'temperature', label: 'Incubation Temperature', unit: '°C', min: 5, max: 70, step: 1, defaultValue: 37 },
    { key: 'ph', label: 'Buffer pH', unit: 'pH', min: 1.0, max: 12.0, step: 0.5, defaultValue: 7.0 },
    { key: 'substrateConc', label: 'Substrate / Glucose Feed', unit: '%', min: 10, max: 100, step: 5, defaultValue: 60 },
    { key: 'oxygenLevel', label: 'Dissolved Oxygen (O2)', unit: '%', min: 0, max: 100, step: 5, defaultValue: 50 },
  ],
  'greenhouse-eco': [
    { key: 'lampDistance', label: 'Grow-Lamp Distance', unit: 'cm', min: 10, max: 100, step: 5, defaultValue: 45 },
    { key: 'wavelengthNm', label: 'Photon Wavelength', unit: 'nm', min: 400, max: 700, step: 10, defaultValue: 650 },
    { key: 'co2Conc', label: 'Greenhouse CO2 Level', unit: '%', min: 0.01, max: 0.2, step: 0.01, defaultValue: 0.04 },
    { key: 'nitrateRunoff', label: 'Nitrate Fertiliser / Runoff', unit: 'mg/dm³', min: 0, max: 100, step: 5, defaultValue: 35 },
  ],
  'human-physiology': [
    { key: 'subModel', label: 'Organ System (0:Heart 1:Kidney 2:Synapse 3:DNA)', unit: 'sys', min: 0, max: 3, step: 1, defaultValue: 0 },
    { key: 'exerciseLoad', label: 'Metabolic / Selection Load', unit: '%', min: 0, max: 100, step: 5, defaultValue: 30 },
    { key: 'hormoneSignal', label: 'Endocrine / Expression Drive', unit: '%', min: 0, max: 100, step: 5, defaultValue: 40 },
    { key: 'ambientStimulus', label: 'External Light / Stimulus', unit: '%', min: 0, max: 100, step: 5, defaultValue: 40 },
  ],
  'kinetic-states': [
    { key: 'thermalTemp', label: 'Chamber Temperature', unit: '°C', min: -40, max: 140, step: 2, defaultValue: 25 },
    { key: 'pistonVolume', label: 'Cylinder Gas Volume', unit: 'cm³', min: 20, max: 100, step: 5, defaultValue: 70 },
    { key: 'heaterPower', label: 'Immersion Heater Power', unit: 'W', min: 0, max: 500, step: 25, defaultValue: 150 },
    { key: 'insulation', label: 'Insulation / Condenser Eff.', unit: '%', min: 0, max: 100, step: 5, defaultValue: 60 },
  ],
  'atomic-bonding': [
    { key: 'bondMode', label: 'Mode (0:Atom 1:Lattice 2:Moles 3:Cracking)', unit: 'mode', min: 0, max: 3, step: 1, defaultValue: 0 },
    { key: 'atomicNumber', label: 'Atomic / Chain Number (Z)', unit: 'Z', min: 1, max: 20, step: 1, defaultValue: 6 },
    { key: 'neutronOffset', label: 'Isotope Neutron Offset', unit: 'ΔN', min: -1, max: 3, step: 1, defaultValue: 0 },
    { key: 'crackingTemp', label: 'Catalytic Reactor Temp', unit: '°C', min: 20, max: 650, step: 15, defaultValue: 180 },
  ],
  'reaction-kinetics': [
    { key: 'reactTemp', label: 'Reactor Temperature', unit: '°C', min: 20, max: 550, step: 10, defaultValue: 150 },
    { key: 'pressureAtm', label: 'System Gas Pressure', unit: 'atm', min: 1, max: 250, step: 5, defaultValue: 20 },
    { key: 'surfaceSubdivision', label: 'Surface Area & Catalyst', unit: 'lvl', min: 1, max: 10, step: 1, defaultValue: 4 },
    { key: 'anodeReactivity', label: 'Hull Metal (0:Fe 1:Cu 2:Zn 3:Mg)', unit: 'metal', min: 0, max: 3, step: 1, defaultValue: 0 },
  ],
  'titration-electro': [
    { key: 'electrolyteType', label: 'Station (0:Titration 1:Brine 2:CuSO4 3:H2-Cell)', unit: 'stn', min: 0, max: 3, step: 1, defaultValue: 0 },
    { key: 'titrantAdded', label: 'Burette Titrant Added', unit: 'cm³', min: 0.0, max: 50.0, step: 0.5, defaultValue: 12.0 },
    { key: 'cellVoltage', label: 'DC Electrolysis Potential', unit: 'V', min: 0.0, max: 12.0, step: 0.5, defaultValue: 2.0 },
    { key: 'flameIon', label: 'Flame Test (0:Off 1:Li 2:Na 3:K 4:Ca 5:Cu)', unit: 'ion', min: 0, max: 5, step: 1, defaultValue: 0 },
  ],
  'mechanics-energy': [
    { key: 'vehicleMass', label: 'Vehicle / Pod Mass', unit: 'kg', min: 200, max: 2000, step: 50, defaultValue: 1000 },
    { key: 'initialSpeed', label: 'Approach Velocity', unit: 'm/s', min: 2, max: 35, step: 1, defaultValue: 20 },
    { key: 'frictionCoeff', label: 'Track Grip Friction (μ)', unit: 'μ', min: 0.1, max: 0.9, step: 0.05, defaultValue: 0.5 },
    { key: 'crumpleTimeMs', label: 'Crumple Impact Duration', unit: 'ms', min: 20, max: 300, step: 10, defaultValue: 60 },
  ],
  'optics-wave': [
    { key: 'incidentAngle', label: 'Incident Ray Angle (i)', unit: '°', min: 0, max: 80, step: 2, defaultValue: 25 },
    { key: 'refractiveIndex', label: 'Medium Refractive Index (n)', unit: 'n', min: 1.0, max: 2.4, step: 0.02, defaultValue: 1.5 },
    { key: 'lensPowerDioptre', label: 'Spectacle Lens Power', unit: 'D', min: -6.0, max: 6.0, step: 0.5, defaultValue: 0.0 },
    { key: 'waveFreqHz', label: 'Wave / EM Frequency Band', unit: 'band', min: 1, max: 100, step: 1, defaultValue: 40 },
  ],
  'electromagnetism-circuit': [
    { key: 'circuitMode', label: 'Rig (0:Ohms 1:LDR Divider 2:Transformer)', unit: 'rig', min: 0, max: 2, step: 1, defaultValue: 0 },
    { key: 'supplyVoltage', label: 'Source EMF Voltage', unit: 'V', min: 1, max: 24, step: 1, defaultValue: 12 },
    { key: 'turnsRatio', label: 'Transformer Ratio (Ns/Np)', unit: '×', min: 0.2, max: 10.0, step: 0.2, defaultValue: 1.0 },
    { key: 'sensorLuxTemp', label: 'Sensor Ambient Light / Temp', unit: '%', min: 0, max: 100, step: 5, defaultValue: 50 },
  ],
  'nuclear-space': [
    { key: 'sourceType', label: 'Mode (0:α 1:β⁻ 2:γ-Tracer 3:Cosmos)', unit: 'src', min: 0, max: 3, step: 1, defaultValue: 0 },
    { key: 'shieldMaterial', label: 'Absorber (0:None 1:Paper 2:Al 3:Lead)', unit: 'shld', min: 0, max: 3, step: 1, defaultValue: 0 },
    { key: 'orbitalRadiusAU', label: 'Orbital Radius (r)', unit: 'AU', min: 0.4, max: 8.0, step: 0.1, defaultValue: 1.0 },
    { key: 'stellarMassSolar', label: 'Stellar Mass', unit: 'M☉', min: 0.5, max: 20.0, step: 0.5, defaultValue: 1.0 },
  ],
};

export interface TelemetryReadout {
  label: string;
  value: string;
  status?: 'optimal' | 'warning' | 'neutral';
}

export function computeLiveTelemetry(archetype: LabArchetype, p: Record<string, number>): TelemetryReadout[] {
  switch (archetype) {
    case 'cell-osmosis': {
      const c = p.soluteConc ?? 0.2;
      const state =
        c < 0.15 ? 'Turgid (Plant) / Lysis Risk (RBC)' : c > 0.3 ? 'Plasmolysed / Crenated' : 'Isotonic Equilibrium';
      const actualUm = (3500 / (p.magnification || 400)).toFixed(1);
      return [
        { label: 'Osmotic State', value: state, status: c <= 0.25 ? 'optimal' : 'warning' },
        { label: 'Net H2O Flux', value: `${((0.2 - c) * 42).toFixed(1)} pL/s` },
        { label: 'Active Carrier Flux', value: `${((p.atpLevel ?? 50) * 0.85).toFixed(0)} ions/ms` },
        { label: 'Specimen Scale (3.5mm img)', value: `${actualUm} μm` },
      ];
    }
    case 'enzyme-respiration': {
      const T = p.temperature ?? 37;
      const ph = p.ph ?? 7;
      const tempFactor = T <= 40 ? Math.exp(-((T - 37.5) ** 2) / 280) : Math.max(0, 1 - (T - 40) / 11);
      const phFactor = Math.max(0.08, Math.exp(-((ph - 7) ** 2) / 14) + (ph < 3 ? 0.55 : 0));
      const rate = (tempFactor * phFactor * ((p.substrateConc ?? 50) / 100) * 100).toFixed(1);
      const pathway = (p.oxygenLevel ?? 50) <= 12 ? 'Anaerobic (Ethanol/Lactic + CO2)' : 'Aerobic (38 ATP eq)';
      return [
        { label: 'Catalytic Turnover', value: `${rate} μmol/min`, status: T > 45 ? 'warning' : 'optimal' },
        { label: 'Active Site Folding', value: T > 45 ? 'DENATURED (>45°C)' : 'Intact Complementary', status: T > 45 ? 'warning' : 'optimal' },
        { label: 'Respiration Pathway', value: pathway },
      ];
    }
    case 'greenhouse-eco': {
      const d = p.lampDistance ?? 45;
      const wl = p.wavelengthNm ?? 650;
      const co2 = p.co2Conc ?? 0.04;
      const invSq = 10000 / (d * d);
      // Chlorophyll absorbs strongly near 450nm and 660nm, reflects near 540nm
      const absEff = 1 - 0.72 * Math.exp(-((wl - 540) ** 2) / 1800);
      const co2Eff = Math.min(1, co2 / 0.1);
      const bubbles = Math.round(Math.min(120, invSq * absEff * co2Eff * 12));
      const no3 = p.nitrateRunoff ?? 35;
      const pondO2 = no3 > 70 ? '2.1 mg/L (HYPOXIC BLOOM!)' : '8.8 mg/L (Healthy)';
      const isSaturatedOptimal = bubbles >= 120 && co2 + 1e-6 >= 0.1;
      return [
        { label: 'Irradiance (∝ 1/d²)', value: `${invSq.toFixed(1)} klux` },
        { label: 'Chlorophyll Absorption', value: `${Math.round(absEff * 100)}% (${wl} nm)` },
        {
          label: 'O2 Evolution Rate',
          value: `${bubbles} bubbles/min`,
          status: isSaturatedOptimal ? 'optimal' : co2 + 1e-6 < 0.1 ? 'warning' : 'neutral',
        },
        { label: 'Pond Dissolved O2', value: pondO2, status: no3 > 70 ? 'warning' : 'optimal' },
      ];
    }
    case 'human-physiology': {
      const load = p.exerciseLoad ?? 30;
      const bpm = Math.round(62 + load * 1.25 + (p.hormoneSignal ?? 40) * 0.2);
      const sv = Math.round(70 + load * 0.55);
      const co = ((bpm * sv) / 1000).toFixed(1);
      return [
        { label: 'Heart Rate', value: `${bpm} bpm` },
        { label: 'Cardiac Output', value: `${co} dm³/min`, status: 'optimal' },
        { label: 'Alveolar Ventilation', value: `${(6 + load * 0.95).toFixed(1)} dm³/min` },
      ];
    }
    case 'kinetic-states': {
      const T = p.thermalTemp ?? 25;
      const phase = T < 0 ? 'Solid Lattice' : T < 100 ? 'Liquid Cluster' : 'Superheated Gas';
      const kelvin = T + 273;
      const vol = p.pistonVolume ?? 70;
      const pressureKpa = ((101.3 * (kelvin / 298) * 70) / vol).toFixed(1);
      return [
        { label: 'State of Matter', value: `${phase} (${kelvin} K)` },
        { label: 'Cylinder Pressure', value: `${pressureKpa} kPa` },
        { label: 'Thermal Retention', value: `${p.insulation ?? 60}% (Losses minimized)` },
      ];
    }
    case 'atomic-bonding': {
      const mode = Math.round(p.bondMode ?? 0);
      const z = Math.round(p.atomicNumber ?? 6);
      const shells: number[] = [];
      let rem = z;
      for (const cap of [2, 8, 8, 2]) {
        if (rem <= 0) break;
        const take = Math.min(rem, cap);
        shells.push(take);
        rem -= take;
      }
      const massNum = z * 2 + Math.round(p.neutronOffset ?? 0);
      const stoichReadout =
        mode === 2 && z >= 6 && z <= 8
          ? '24 dm³ CH4 : 48 dm³ O2 → 24 dm³ CO2'
          : mode === 2
          ? 'Set Z = 6–8 for C/O Combustion'
          : 'Switch to Mode 2 (Gas Moles)';
      return [
        { label: 'Electronic Config', value: shells.join(', ') },
        { label: 'Nucleon Number (A)', value: `${massNum} (Z=${z})` },
        {
          label: 'Molar Gas Ratio (r.t.p.)',
          value: stoichReadout,
          status: mode === 2 && z >= 6 && z <= 8 ? 'optimal' : 'neutral',
        },
        { label: 'Cracking Conversion', value: (p.crackingTemp ?? 180) >= 550 ? '92% Ethene + Octane' : 'Inactive (<500°C)' },
      ];
    }
    case 'reaction-kinetics': {
      const T = p.reactTemp ?? 150;
      const P = p.pressureAtm ?? 20;
      const cat = p.surfaceSubdivision ?? 4;
      const eaKj = Math.round(130 - cat * 7.5);
      const nh3Yield = Math.min(94, Math.max(4, Math.round((P / 220) * 52 - (T - 200) * 0.05 + 18)));
      const metals = ['Bare Fe (RUSTING!)', 'Cu Coupled (FAST RUST!)', 'Zn Sacrificial (PROTECTED)', 'Mg Sacrificial (PROTECTED)'];
      return [
        { label: 'Effective Ea Barrier', value: `${eaKj} kJ/mol` },
        { label: 'Equilibrium NH3 Yield', value: `${nh3Yield}% at ${P} atm` },
        { label: 'Hull Steel Status', value: metals[Math.round(p.anodeReactivity ?? 0)] ?? metals[0] },
      ];
    }
    case 'titration-electro': {
      const v = p.titrantAdded ?? 12;
      // Sigmoid pH titration curve (alkali in flask pH 12.8 -> acid added -> endpoint at 25.0 cm3)
      const ph = Number((7.0 - 5.2 * Math.tanh((v - 25.0) * 0.9)).toFixed(2));
      const flames = ['No Sample', 'Crimson Red (Li+)', 'Yellow (Na+)', 'Lilac (K+)', 'Orange-Red (Ca2+)', 'Blue-Green (Cu2+)'];
      return [
        { label: 'Solution pH', value: `pH ${ph}`, status: Math.abs(ph - 7) < 0.8 ? 'optimal' : 'neutral' },
        { label: 'Flame Spectrum', value: flames[Math.round(p.flameIon ?? 0)] ?? 'None' },
        { label: 'Electrolytic Current', value: `${((p.cellVoltage ?? 2) * 0.65).toFixed(2)} A` },
      ];
    }
    case 'mechanics-energy': {
      const m = p.vehicleMass ?? 1000;
      const v = p.initialSpeed ?? 20;
      const mu = p.frictionCoeff ?? 0.5;
      const dtS = (p.crumpleTimeMs ?? 60) / 1000;
      const ekKj = ((0.5 * m * v * v) / 1000).toFixed(1);
      const brakeDist = ((v * v) / (2 * mu * 9.8)).toFixed(1);
      const peakForceKn = ((m * v) / dtS / 1000).toFixed(1);
      return [
        { label: 'Kinetic Energy (½mv²)', value: `${ekKj} kJ` },
        { label: 'Braking Distance', value: `${brakeDist} m` },
        { label: 'Peak Impact Force (Δp/Δt)', value: `${peakForceKn} kN`, status: Number(peakForceKn) < 140 ? 'optimal' : 'warning' },
      ];
    }
    case 'optics-wave': {
      const iDeg = p.incidentAngle ?? 25;
      const n = p.refractiveIndex ?? 1.5;
      const critDeg = n > 1 ? ((Math.asin(1 / n) * 180) / Math.PI).toFixed(1) : '90.0';
      const isTir = n > 1 && iDeg > Number(critDeg);
      const rDeg = isTir ? 'TIR (100% Reflected!)' : `${((Math.asin(Math.sin((iDeg * Math.PI) / 180) / n) * 180) / Math.PI).toFixed(1)}°`;
      const lensD = p.lensPowerDioptre ?? 0;
      const focusState = lensD >= -4.5 && lensD <= -2.0 ? 'Sharp on Retinal Fovea' : lensD > -1 ? 'In Front of Retina (Blurred)' : 'Behind Retina';
      return [
        { label: 'Critical Angle (c)', value: `${critDeg}°` },
        { label: 'Refracted / TIR Ray', value: rDeg, status: isTir ? 'optimal' : 'neutral' },
        { label: 'Myopic Eye Focus', value: focusState, status: focusState.startsWith('Sharp') ? 'optimal' : 'warning' },
      ];
    }
    case 'electromagnetism-circuit': {
      const vIn = p.supplyVoltage ?? 12;
      const ratio = p.turnsRatio ?? 1;
      const vOut = (vIn * ratio).toFixed(1);
      const gridLossPct = Math.min(95, 48 / (ratio * ratio)).toFixed(2);
      const lux = p.sensorLuxTemp ?? 50;
      return [
        { label: 'Secondary Voltage (Vs)', value: `${vOut} V` },
        { label: 'Cable Heat Loss (I²R)', value: `${gridLossPct}%`, status: Number(gridLossPct) < 2 ? 'optimal' : 'warning' },
        { label: 'LDR Streetlamp Relay', value: lux <= 25 ? 'ON (Dusk Triggered)' : 'OFF (Daylight)' },
      ];
    }
    case 'nuclear-space': {
      const src = Math.round(p.sourceType ?? 0);
      const shld = Math.round(p.shieldMaterial ?? 0);
      if (src === 3) {
        const r = p.orbitalRadiusAU ?? 1;
        const mStar = p.stellarMassSolar ?? 1;
        const periodYr = Math.sqrt((r ** 3) / mStar);
        const speedKms = ((2 * Math.PI * r * 1.496e8) / (periodYr * 3.154e7)).toFixed(1);
        const stage = mStar >= 12 ? 'Red Supergiant -> Supernova!' : mStar >= 4 ? 'Blue-White Giant' : 'Main Sequence (Stable)';
        return [
          { label: 'Orbital Speed (2πr/T)', value: `${speedKms} km/s (T=${periodYr.toFixed(2)} yr)` },
          { label: 'Stellar Evolution', value: stage, status: 'optimal' },
          { label: 'Hubble Age (1/H0)', value: '14.4 Billion Years' },
        ];
      }
      const trans =
        src === 0 ? (shld === 0 ? 100 : 0) : src === 1 ? (shld === 0 ? 100 : shld === 1 ? 85 : 0) : shld === 3 ? 12 : 96;
      return [
        { label: 'Detector Count Rate', value: `${Math.round(trans * 4.2 + 18)} counts/s (incl. bg)` },
        { label: 'Penetration Through Shield', value: `${trans}%`, status: src === 2 && trans > 80 ? 'optimal' : 'neutral' },
        { label: 'Tracer Half-Life', value: src === 2 ? '6.0 hours (Safe γ)' : 'Long / High Ionisation' },
      ];
    }
  }
}
