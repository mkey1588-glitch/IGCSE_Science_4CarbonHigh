import type { DistrictId, DistrictQuest, FieldHotspot } from '../../types/game';

export const DISTRICT_QUESTS: DistrictQuest[] = [
  {
    id: 'quest-harbour',
    districtId: 'harbour',
    title: 'Operation Salt & Steam',
    crisisHeadline: 'Storm-surge brine has salinated the municipal water intake and accelerated cargo hull rust!',
    npcName: 'Chief Engineer Mara Sato',
    npcRole: 'Harbour Master & Desalination Lead',
    npcAvatarColor: '#06b6d4',
    worldPosition: [-22, 1.8, 24],
    accentColor: '#22d3ee',
    summary:
      'Bridge Thermal Physics, Separation Chemistry, Cellular Osmosis, and Electrochemistry to restore fresh drinking water to Veridian Bay and halt seawater corrosion on the cargo fleet.',
    stages: [
      {
        id: 'harbour-s1',
        stageNumber: 1,
        title: 'Solar-Thermal Desalination Condenser',
        discipline: 'chemistry',
        topicId: 'C12',
        narrativeBrief:
          'Storm waves pushed 3.5% NaCl seawater into Tank 1. Boil the brine cleanly at 100°C and maximize Liebig condenser efficiency so pure distilled water collects without salt carryover.',
        realWorldProblem: 'Separating pure H2O solvent from dissolved ionic salts using boiling-point differences and latent heat.',
        labInstruction: 'Set Chamber Temperature to 98-105°C and Condenser/Insulation Efficiency >= 75%.',
        completionInsight:
          'Pure distillate verified! High-melting ionic Na+Cl- remains in the boiler while condensed H2O tests neutral and boils sharply at 100.0°C.',
      },
      {
        id: 'harbour-s2',
        stageNumber: 2,
        title: 'Coastal Crop & Cellular Osmosis Rescue',
        discipline: 'biology',
        topicId: 'B3',
        narrativeBrief:
          'Salt spray caused seaside market greens to wilt via plasmolysis. Irrigate the plant tissue chamber with your purified hypotonic freshwater and restore ATP-powered mineral uptake.',
        realWorldProblem: 'Understanding why hypertonic seawater dehydrates cells while pure water restores turgor pressure.',
        labInstruction: 'Lower External Solute Concentration <= 0.12 mol/dm³ and raise ATP Level >= 70%.',
        completionInsight:
          'Vacuoles swell by osmosis down the water potential gradient, pressing cytoplasm firmly against cellulose cell walls to restore crisp turgor!',
      },
      {
        id: 'harbour-s3',
        stageNumber: 3,
        title: 'Sacrificial Hull Protection',
        discipline: 'chemistry',
        topicId: 'C9',
        narrativeBrief:
          'The desalination intake pipes and steel ferry hulls sit in oxygenated seawater. Bolt a more reactive sacrificial metal onto the steel hull so iron never loses electrons!',
        realWorldProblem: 'Preventing rusting (hydrated iron(III) oxide) in conductive salt water without relying solely on paint.',
        labInstruction: 'Select Zinc (2) or Magnesium (3) on the Attached Hull Metal slider in the Corrosion Tank.',
        completionInsight:
          'Zinc oxidises preferentially (Zn -> Zn2+ + 2e-), pumping electrons into the steel hull and stopping rust even where paint is scratched!',
      },
    ],
    synapseChallenge: {
      prompt: 'Weave the 3-step cross-science causal chain that turns salty ocean water into crisp, turgid coastal crops:',
      realLifeContext: 'From solar boiler heat transfer -> pure solvent separation -> cellular water potential turgor.',
      correctChain: ['P5', 'C12', 'B3'],
      distractorTopicIds: ['P12', 'B17', 'C11'],
      synthesisExplanation:
        'Thermal energy transfer & latent heat (P5) vaporises water in simple distillation leaving NaCl behind (C12), creating high-water-potential freshwater that enters plant vacuoles by osmosis to restore turgor (B3)!',
    },
    xpReward: 350,
  },
  {
    id: 'quest-bakery',
    districtId: 'bakery',
    title: 'The Perfect Rise',
    crisisHeadline: 'Overheated proofing cabinets killed the morning sourdough starter and scone batches taste bitter & soapy!',
    npcName: 'Master Baker Matteo Conti',
    npcRole: 'Artisan Fermenter & Culinary Chemist',
    npcAvatarColor: '#f59e0b',
    worldPosition: [-10, 2.4, 4],
    accentColor: '#fbbf24',
    summary:
      'Unite Enzyme Kinetics, Anaerobic Yeast Respiration, Acid-Base Stoichiometric Titration, and Oven Heat Transfer to save Veridian Bays harvest festival bake.',
    stages: [
      {
        id: 'bakery-s1',
        stageNumber: 1,
        title: 'Rescue the Denatured Proofing Cabinet',
        discipline: 'biology',
        topicId: 'B5',
        narrativeBrief:
          'An apprentice cranked the proofing cabinet to 56°C, denaturing yeast amylase and zymase active sites! Recalibrate a fresh dough batch to optimal catalytic warmth and neutral pH.',
        realWorldProblem: 'Balancing kinetic molecular collision frequency against irreversible thermal protein denaturation.',
        labInstruction: 'Set Temperature to 35-40°C and pH Buffer to 6.5-7.5.',
        completionInsight:
          'Complementary enzyme active sites stay folded while high molecular kinetic energy maximizes starch-to-maltose catalysis!',
      },
      {
        id: 'bakery-s2',
        stageNumber: 2,
        title: 'Anaerobic Dough CO2 Proofing',
        discipline: 'biology',
        topicId: 'B12',
        narrativeBrief:
          'Now seal the dough tank from oxygen so yeast switches cleanly to anaerobic fermentation, generating steady micro-bubbles of CO2 gas that expand the elastic gluten network.',
        realWorldProblem: 'Controlling anaerobic fermentation (glucose -> ethanol + carbon dioxide) in breadmaking.',
        labInstruction: 'Drop Oxygen Level to 0-10% while holding Temperature between 34°C and 40°C.',
        completionInsight:
          'Steady CO2 gas evolution puffs up the sourdough crumb—and the tiny trace of ethanol will evaporate harmlessly during baking!',
      },
      {
        id: 'bakery-s3',
        stageNumber: 3,
        title: 'Neutralising Alkaline Baking Soda Residue',
        discipline: 'chemistry',
        topicId: 'C7',
        narrativeBrief:
          'Thermal decomposition of NaHCO3 left alkaline sodium carbonate in the scones, giving a bitter soapy taste. Titrate culinary tartaric acid to find the exact neutralisation volume!',
        realWorldProblem: 'Using acid + carbonate/alkali neutralisation (H+ + OH- -> H2O) to balance food pH and release extra CO2.',
        labInstruction: 'Deliver 24.5-25.5 cm³ of acid titrant from the 3D burette in Mode 0 to hit neutral pH 7.0.',
        completionInsight:
          'Exact stoichiometric neutralisation achieved! Bitter carbonate is neutralised while releasing light, fluffy CO2 gas.',
      },
    ],
    synapseChallenge: {
      prompt: 'Connect the cross-discipline chain behind baking a light, golden artisan loaf:',
      realLifeContext: 'Conduction/IR warmth -> enzyme-substrate collision optimum -> anaerobic CO2 gas expansion.',
      correctChain: ['P5', 'B5', 'B12'],
      distractorTopicIds: ['P11', 'B15', 'C9'],
      synthesisExplanation:
        'Controlled thermal conduction & convection (P5) warms dough to 37°C so folded yeast enzymes maximize collision rate without denaturing (B5), driving anaerobic fermentation of glucose into CO2 gas bubbles (B12)!',
    },
    xpReward: 350,
  },
  {
    id: 'quest-clinic',
    districtId: 'clinic',
    title: 'Pulse, Sight & Half-Life',
    crisisHeadline: 'Collapsed coastal marathoners, a short-sighted ferry captain, and an urgent nuclear organ scan fill St. Jude Clinic!',
    npcName: 'Dr. Amara Okafor',
    npcRole: 'Chief Physician & Medical Physicist',
    npcAvatarColor: '#f43f5e',
    worldPosition: [16, 2.8, 12],
    accentColor: '#fb7185',
    summary:
      'Combine Cardiopulmonary Physiology, Refractive Lens Optics, Neuro-Sensory Accommodation, and Nuclear Radioactivity to diagnose and treat three real-world patients.',
    stages: [
      {
        id: 'clinic-s1',
        stageNumber: 1,
        title: 'Sprint Cardiac Output & Oxygen Debt',
        discipline: 'biology',
        topicId: 'B9',
        narrativeBrief:
          'A marathoner crossed the finish line with heavy lactic acid buildup. Simulate peak exercise cardiac output and sympathetic adrenaline drive to transport lactic acid to the liver for aerobic clearance!',
        realWorldProblem: 'Coordinating heart rate, stroke volume, and ventilation to repay post-exercise oxygen debt.',
        labInstruction: 'In Heart Mode (Sub-Model 0), set Exercise Load to 75-95% and Hormone Signal to 65-95%.',
        completionInsight:
          'Elevated cardiac output and deep alveolar ventilation rapidly deliver O2 to oxidise lactic acid in the liver!',
      },
      {
        id: 'clinic-s2',
        stageNumber: 2,
        title: 'Ferry Captain Myopia Lens Prescription',
        discipline: 'physics',
        topicId: 'P7',
        narrativeBrief:
          'Captain Alvarez sees cockpit charts clearly, but distant harbour channel buoys focus IN FRONT of her retina. Prescribe a concave diverging lens on the 3D Optical Bench!',
        realWorldProblem: 'Correcting short-sightedness (myopia) by diverging parallel rays before corneal/lens refraction.',
        labInstruction: 'Adjust Corrective Lens Power between -4.5 D and -2.0 D until the focal point lands squarely on the retina.',
        completionInsight:
          'Pin-sharp retinal image! Diverging spectacles compensate for an eyeball that is slightly too long or a cornea too curved.',
      },
      {
        id: 'clinic-s3',
        stageNumber: 3,
        title: 'Safe Gamma Medical Tracer Selection',
        discipline: 'physics',
        topicId: 'P12',
        narrativeBrief:
          'We must image kidney perfusion externally without trapping highly ionising α or β particles inside the patient. Verify Gamma tracer penetration through soft tissue!',
        realWorldProblem: 'Matching radiation penetrating & ionising properties + short half-life to non-invasive medical diagnostics.',
        labInstruction: 'Select Gamma Emitter (Source 2) with Tissue/Paper (1) or Aluminium (2) shield to verify external camera detection.',
        completionInsight:
          'Technetium-99m gamma photons exit the body cleanly to the gamma camera with minimal internal cell ionisation and decay away within 24 hours!',
      },
    ],
    synapseChallenge: {
      prompt: 'Link the Physics-to-Biology pathway allowing the ferry captain to spot a distant buoy and steer away:',
      realLifeContext: 'Spectacle + eye lens refraction -> retinal cone receptor transducing light -> synaptic impulse to motor effectors.',
      correctChain: ['P7', 'B14', 'B9'],
      distractorTopicIds: ['C11', 'P14', 'B20'],
      synthesisExplanation:
        'Diverging + crystalline lenses refract light rays onto fovea cones (P7), triggering chemical synapse neurotransmitter impulses along the reflex/motor pathway (B14) to contracting muscles supplied by oxygenated blood (B9)!',
    },
    xpReward: 400,
  },
  {
    id: 'quest-greenhouse',
    districtId: 'greenhouse',
    title: 'Sunlight to Harvest',
    crisisHeadline: 'Cloudy skies stalled hydroponic crops while leached farm nitrates triggered a deadly algal bloom in Veridian Pond!',
    npcName: 'Agronomist Priya Nair',
    npcRole: 'Agro-Ecologist & Bioprocess Engineer',
    npcAvatarColor: '#10b981',
    worldPosition: [-18, 3.6, -18],
    accentColor: '#34d399',
    summary:
      'Connect Electromagnetic Light Wavelengths, Limiting-Factor Photosynthesis, Industrial Haber Ammonia Equilibrium, and Ecosystem Eutrophication Recovery.',
    stages: [
      {
        id: 'greenhouse-s1',
        stageNumber: 1,
        title: 'Chlorophyll Wavelength, Inverse-Square & CO2 Tuning',
        discipline: 'biology',
        topicId: 'B6',
        narrativeBrief:
          'Greenhouse LEDs were left on 540 nm green light hung 75 cm away at 0.03% CO2 (only 2 bubbles/min)! Position the rig at 15–30 cm, switch to 640–680 nm red absorption, and enrich CO2 to 0.10–0.20% to hit 120 bubbles/min.',
        realWorldProblem: 'Overcoming light-intensity, wavelength, and CO2 limiting-factor bottlenecks in commercial glasshouse horticulture.',
        labInstruction: 'Set Grow-Lamp Distance to 15–30 cm, Photon Wavelength to 640–680 nm, and Greenhouse CO2 Level to 0.10–0.20%.',
        completionInsight:
          'Sustained 120 bubbles/min O2 evolution! Red 640–680 nm photons, close 15–30 cm irradiance, and >= 0.10% CO2 enrichment remove all three limiting-factor bottlenecks.',
      },
      {
        id: 'greenhouse-s2',
        stageNumber: 2,
        title: 'Haber Process Nitrogen Fixation',
        discipline: 'chemistry',
        topicId: 'C6',
        narrativeBrief:
          'Synthesize ammonia cleanly for controlled hydroponic nutrient dosing by dialing in the classic industrial compromise of temperature, high pressure, and iron catalyst.',
        realWorldProblem: 'Balancing exothermic reversible equilibrium shift against collision rate in N2 + 3H2 <-> 2NH3.',
        labInstruction: 'Set Reactor Temp to 400-480°C and Pressure to 180-230 atm (with Catalyst >= 8).',
        completionInsight:
          'High pressure favours fewer gas molecules (2 NH3 vs 4 reactant moles), while 450°C + Fe catalyst ensures fast economic yield!',
      },
      {
        id: 'greenhouse-s3',
        stageNumber: 3,
        title: 'Reverse Veridian Pond Eutrophication',
        discipline: 'biology',
        topicId: 'B20',
        narrativeBrief:
          'Excess open-field nitrate runoff (92 mg/dm³) covered the trout pond in algae, starving submerged weeds of light and causing bacterial hypoxia. Curb nitrate leaching now!',
        realWorldProblem: 'Breaking the eutrophication chain so dissolved oxygen recovers for aquatic food webs.',
        labInstruction: 'Lower Nitrate Fertilizer Runoff to 15-45 mg/dm³ with Lamp Distance <= 45 cm.',
        completionInsight:
          'Algal bloom subsides! Light penetrates to submerged plants, aerobic decomposer demand drops, and dissolved O2 rebounds.',
      },
    ],
    synapseChallenge: {
      prompt: 'Trace how synthetic chemistry and light physics ripple through an aquatic ecosystem:',
      realLifeContext: 'Haber nitrogen synthesis -> leached NPK water pollution -> eutrophication dissolved-O2 crash.',
      correctChain: ['C6', 'C10', 'B20'],
      distractorTopicIds: ['P12', 'B14', 'P2'],
      synthesisExplanation:
        'High-pressure Haber catalysis fixes nitrogen into soluble NH3/NO3- fertilisers (C6); heavy rain leaches excess NPK nitrates into waterways (C10), triggering algal blooms, light blockage, and bacterial O2 depletion (B20)!',
    },
    xpReward: 400,
  },
  {
    id: 'quest-microgrid',
    districtId: 'microgrid',
    title: 'Currents of Change',
    crisisHeadline: 'Transmission cable heating is causing sunset brownouts, harbour lamps fail at dusk, and nighttime clean storage is offline!',
    npcName: 'Director Henrik Lindqvist',
    npcRole: 'Island Microgrid & Electrochemistry Lead',
    npcAvatarColor: '#8b5cf6',
    worldPosition: [22, 3.2, -14],
    accentColor: '#a78bfa',
    summary:
      'Integrate LDR Potential-Divider Sensing, High-Voltage Transformer Grid Physics, and Green Hydrogen Electrolysis / Fuel Cells to make Veridian Bay 100% fossil-free.',
    stages: [
      {
        id: 'microgrid-s1',
        stageNumber: 1,
        title: 'Automatic Dusk LDR Streetlamp Divider',
        discipline: 'physics',
        topicId: 'P10',
        narrativeBrief:
          'Harbour pier lamps aren’t turning on automatically when sunset arrives. Calibrate the LDR Potential Divider circuit under dusk illumination (< 25% lux) so rising LDR resistance triggers the lamp relay!',
        realWorldProblem: 'Using light-dependent resistors in potential dividers for autonomous smart-grid lighting.',
        labInstruction: 'Switch Circuit Mode to 1 (Sensor Divider) and drop Sensor Lux slider to 0-25%.',
        completionInsight:
          'Darkness drives R_LDR way up, capturing most of the 12 V supply p.d. across the switching transistor and lighting the pier!',
      },
      {
        id: 'microgrid-s2',
        stageNumber: 2,
        title: 'Step-Up Transformer I²R Loss Elimination',
        discipline: 'physics',
        topicId: 'P11',
        narrativeBrief:
          'Low-voltage transmission from the tidal turbines is wasting 40% of generated power as cable heat (P = I²R). Step up secondary voltage using the laminated iron-core transformer!',
        realWorldProblem: 'Explaining why national grids transmit AC at high voltage and low current.',
        labInstruction: 'Switch Circuit Mode to 2 (Grid Transformer) and raise Turns Ratio (Ns/Np) to 6.0-10.0.',
        completionInsight:
          'Stepping voltage up 8x slashes current I by 8x—reducing wasteful P = I²R heating in island cables by 64x!',
      },
      {
        id: 'microgrid-s3',
        stageNumber: 3,
        title: 'Green Hydrogen Electrolyser & Fuel Cell Buffer',
        discipline: 'chemistry',
        topicId: 'C4',
        narrativeBrief:
          'Store midday tidal surplus by electrolysing water into H2 and O2 gas so fuel cells can power the clinic overnight with pure H2O as the only exhaust.',
        realWorldProblem: 'Coupling renewable electricity to electrochemical bond storage without greenhouse CO2 emissions.',
        labInstruction: 'In Electrolyte Mode 3 (Green H2 / Fuel Cell), raise Cell Voltage to 4.5-10.0 V.',
        completionInsight:
          'Clean 2:1 H2 and O2 gas streams fill storage tanks—eliminating diesel SO2 acid rain and CO2 emissions!',
      },
    ],
    synapseChallenge: {
      prompt: 'Build the clean-energy causal chain from ocean tides to zero-emission nighttime power:',
      realLifeContext: 'Tidal kinetic energy -> electromagnetic induction & high-V transmission -> electrolytic H2 fuel cell.',
      correctChain: ['P3', 'P11', 'C4'],
      distractorTopicIds: ['B7', 'C11', 'B16'],
      synthesisExplanation:
        'Gravitational tidal kinetic energy spins turbine rotors (P3), cutting magnetic flux to induce AC stepped up by transformers for low-loss transmission (P11), which electrolyses water into H2 fuel for clean fuel cells (C4)!',
    },
    xpReward: 425,
  },
  {
    id: 'quest-observatory',
    districtId: 'observatory',
    title: 'Velocity to Cosmos',
    crisisHeadline: 'Wet mountain rails doubled tram stopping distances while Observatory Ridge tracks a vital weather satellite & deep-space supernova!',
    npcName: 'Dr. Leo Vance',
    npcRole: 'Transit Dynamics & Astrophysics Director',
    npcAvatarColor: '#ec4899',
    worldPosition: [2, 6.8, -28],
    accentColor: '#f472b6',
    summary:
      'Span Kinematics, Impulse Crumple Zones, Catalytic Hydrocarbon Cracking into Lightweight Polymers, Orbital Mechanics, and Galactic Stellar Nucleosynthesis.',
    stages: [
      {
        id: 'observatory-s1',
        stageNumber: 1,
        title: 'Honeycomb Crumple-Zone Impulse Engineering',
        discipline: 'physics',
        topicId: 'P3',
        narrativeBrief:
          'Before reopening the steep Observatory Tramline in rain, upgrade the emergency nosecone buffer to stretch collision deceleration time Δt above 180 ms and protect passengers!',
        realWorldProblem: 'Applying Ft = Δ(mv) to minimize peak deceleration force during emergency stops.',
        labInstruction: 'Set Crumple-Zone Duration to 180-300 ms with Vehicle Mass between 600 and 1200 kg.',
        completionInsight:
          'Peak impact force drops dramatically as momentum change is spread over a longer deformation interval!',
      },
      {
        id: 'observatory-s2',
        stageNumber: 2,
        title: 'Catalytic Cracking for Lightweight Tram Polymers',
        discipline: 'chemistry',
        topicId: 'C11',
        narrativeBrief:
          'Crack heavy C10H22 alkane feedstock over heated Al2O3 catalyst to produce C2H4 ethene monomers for moulding lightweight, rust-proof composite tram body panels.',
        realWorldProblem: 'Converting low-demand long-chain alkanes into reactive unsaturated alkenes for polymer manufacturing.',
        labInstruction: 'In Bond Mode 3 (Hydrocarbon Cracking), heat the Al2O3 reactor to 550-650°C.',
        completionInsight:
          'Thermal-catalytic cracking yields ethene monomers—cutting tram body mass m and lowering kinetic braking energy ½mv²!',
      },
      {
        id: 'observatory-s3',
        stageNumber: 3,
        title: 'Supernova Nucleosynthesis & Hubble Redshift',
        discipline: 'physics',
        topicId: 'P14',
        narrativeBrief:
          'Turn the Ridge Telescope toward a 15-solar-mass Red Supergiant in a receding galaxy to observe how supernovae forge every heavy element in our Periodic Table and bodies!',
        realWorldProblem: 'Connecting stellar mass to supernova heavy-element synthesis and galactic redshift to Big Bang expansion.',
        labInstruction: 'In Cosmic Mode (Source Type 3), raise Stellar Mass to 12.0-20.0 M☉.',
        completionInsight:
          'Supernova nucleosynthesis confirmed—forging the very Iron in our blood haemoglobin (B9) and Zinc on our harbour hulls (C9)!',
      },
    ],
    synapseChallenge: {
      prompt: 'Connect Cosmic Astrophysics to Chemistry and Human Biology across billions of years:',
      realLifeContext: 'Massive star supernova fusion -> Periodic Table iron/carbon elements -> haemoglobin O2 transport in human blood.',
      correctChain: ['P14', 'C8', 'B9'],
      distractorTopicIds: ['P10', 'C7', 'B15'],
      synthesisExplanation:
        'Massive stars fuse lighter nuclei and explode as supernovae (P14), seeding space with transition metals like Iron in the Periodic Table (C8), which forms the oxygen-binding core of haemoglobin in red blood cells (B9)!',
    },
    xpReward: 450,
  },
];

export const DISTRICT_QUEST_MAP = new Map<DistrictId, DistrictQuest>(
  DISTRICT_QUESTS.map((q) => [q.districtId, q])
);

export const FIELD_HOTSPOTS: FieldHotspot[] = [
  {
    id: 'hs-ocean-breeze',
    label: 'Coastal Sea Breeze',
    position: [-8, 1.5, 28],
    discipline: 'physics',
    topicId: 'P5',
    everydayObservation: 'Cool onshore breeze blowing from the bay toward warm town flagstones at midday.',
    sciencePrinciple: 'Water has a 4x higher specific heat capacity than rock; warm air over land expands, becomes less dense, and rises by convection!',
  },
  {
    id: 'hs-rust-chain',
    label: 'Galvanised Mooring Chain',
    position: [-26, 1.8, 18],
    discipline: 'chemistry',
    topicId: 'C9',
    everydayObservation: 'Zinc-coated pier chains stay shiny despite salty ocean spray.',
    sciencePrinciple: 'Zinc acts as both a barrier and a sacrificial anode—losing electrons preferentially so iron cannot oxidise to Fe2O3·xH2O.',
  },
  {
    id: 'hs-kelp-rockpool',
    label: 'Tidal Kelp & Crabs',
    position: [-15, 1.2, 31],
    discipline: 'biology',
    topicId: 'B1',
    everydayObservation: 'Shore crabs (crustaceans) sheltering beneath photosynthetic brown kelp fronds.',
    sciencePrinciple: 'Crustaceans have chalky exoskeletons, >4 pairs of jointed legs, and 2 pairs of antennae.',
  },
  {
    id: 'hs-bakery-chimney',
    label: 'Sourdough Bakery Flue',
    position: [-12, 5.5, 2],
    discipline: 'biology',
    topicId: 'B12',
    everydayObservation: 'Warm crusty bread aroma & water/CO2 vapour rising from the brick oven.',
    sciencePrinciple: 'Anaerobic yeast fermentation (C6H12O6 -> 2C2H5OH + 2CO2) inflates dough; baking evaporates the ethanol!',
  },
  {
    id: 'hs-copper-kettle',
    label: 'Earthed Espresso Boiler',
    position: [-6, 2.8, 7],
    discipline: 'physics',
    topicId: 'P10',
    everydayObservation: 'Metal café espresso machine wired with a green/yellow earth conductor and 13 A live-wire fuse.',
    sciencePrinciple: 'If a live wire touches the metal case, low-resistance earth current blows the fuse instantly, preventing electrocution.',
  },
  {
    id: 'hs-ambulance-siren',
    label: 'Clinic Ultrasound & Siren Bay',
    position: [13, 2.8, 16],
    discipline: 'physics',
    topicId: 'P6',
    everydayObservation: 'Paramedics carry portable >20 kHz ultrasound probes for rapid internal triage.',
    sciencePrinciple: 'Longitudinal ultrasound waves partially reflect at soft-tissue density boundaries without ionising DNA.',
  },
  {
    id: 'hs-eyedrop-buffer',
    label: 'Isotonic Saline Drip Rack',
    position: [19, 3.2, 9],
    discipline: 'biology',
    topicId: 'B3',
    everydayObservation: 'IV drips use 0.9% NaCl saline rather than pure distilled water.',
    sciencePrinciple: 'Pure water has too high a water potential and would enter red blood cells by osmosis until they burst (haemolysis)!',
  },
  {
    id: 'hs-magenta-leds',
    label: 'Magenta Grow-Light Canopy',
    position: [-21, 4.8, -14],
    discipline: 'biology',
    topicId: 'B6',
    everydayObservation: 'Eden Greenhouse glows pinkish-purple instead of white at dusk.',
    sciencePrinciple: 'Chlorophyll absorbs red (660 nm) and blue (450 nm) wavelengths maximally while reflecting green light.',
  },
  {
    id: 'hs-trout-pond',
    label: 'Aerated Farm Pond',
    position: [-12, 3.0, -21],
    discipline: 'biology',
    topicId: 'B20',
    everydayObservation: 'Reed buffer strips intercept nitrate fertiliser before rainwater reaches the pond.',
    sciencePrinciple: 'Preventing nitrate runoff stops eutrophication algal blooms and protects dissolved O2 for aerobic fish.',
  },
  {
    id: 'hs-transformer-hum',
    label: 'Substation Oil-Cooled Transformer',
    position: [25, 4.2, -10],
    discipline: 'physics',
    topicId: 'P11',
    everydayObservation: 'Soft 50 Hz hum from laminated soft-iron transformer cores stepping up tidal AC.',
    sciencePrinciple: 'Stepping up voltage (Vs/Vp = Ns/Np) lowers transmission current I, slashing cable heat loss P = I²R.',
  },
  {
    id: 'hs-h2-tanks',
    label: 'Pressurised Green H2 Cylinders',
    position: [19, 3.8, -18],
    discipline: 'chemistry',
    topicId: 'C4',
    everydayObservation: 'White composite tanks storing electrolytic hydrogen for nighttime fuel-cell power.',
    sciencePrinciple: 'H2-O2 fuel cells generate electricity electrochemically with pure water as the sole chemical product.',
  },
  {
    id: 'hs-tram-viaduct',
    label: 'Composite Ridge Tram',
    position: [-2, 6.2, -24],
    discipline: 'chemistry',
    topicId: 'C11',
    everydayObservation: 'Sleek polymer-bodied electric tram climbing the 12° Observatory grade.',
    sciencePrinciple: 'Addition & condensation polymers cracked from petroleum fractions reduce vehicle mass and prevent corrosion.',
  },
  {
    id: 'hs-telescope-dome',
    label: 'Spectroscopy Dome',
    position: [5, 9.2, -30],
    discipline: 'physics',
    topicId: 'P14',
    everydayObservation: 'Diffraction grating spectrometer measuring shifted hydrogen absorption lines from distant galaxies.',
    sciencePrinciple: 'Galactic redshift increases with distance (v = H0 d), confirming an expanding Universe originating ~14 billion years ago.',
  },
];
