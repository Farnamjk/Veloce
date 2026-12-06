// Exact catalog data from SPEC §2 — used as the offline fallback when the
// API is unreachable, and as the single source of configurator/story copy.

export interface Finish {
  name: string;
  color: string;
  delta: number;
  key?: string;
}

export interface SpecStat {
  value: string;
  unit: string;
  label: string;
}

export interface ProductSummary {
  id: string;
  slug: string;
  sku: string;
  name: string;
  short: string;
  category: string;
  categoryLabel: string;
  system: string;
  price: number;
  unit: string;
  material: string;
  materialLabel: string;
  weightKg: number;
  stock: number;
  desc: string;
  finishes: Finish[];
  specStat: SpecStat;
}

export interface ProductDetail extends ProductSummary {
  overview: string;
  compareAgainst: string;
  vehicles: string[];
}

export type ModelType = 'brake' | 'wheel' | 'exhaust' | 'turbo' | 'wing' | 'seat'
  | 'coilover' | 'steering-wheel' | 'intercooler' | 'manifold' | 'differential' | 'headlight';

export const MODEL_TYPE: Record<string, ModelType> = {
  'ccb-x': 'brake',
  'vf-1': 'wheel',
  'ti-race': 'exhaust',
  't-works': 'turbo',
  'aero-gt': 'wing',
  'cs-1': 'seat',
  'coil-x': 'coilover',
  'sw-1': 'steering-wheel',
  'ic-1': 'intercooler',
  'im-1': 'manifold',
  'lsd-1': 'differential',
  'led-1': 'headlight',
};

export const CATEGORIES = [
  { slug: 'braking', name: 'Braking' },
  { slug: 'chassis', name: 'Chassis' },
  { slug: 'powertrain', name: 'Powertrain' },
  { slug: 'aero', name: 'Aero' },
  { slug: 'cockpit', name: 'Cockpit' },
  { slug: 'lighting', name: 'Lighting' },
];

export const VEHICLES = [
  { slug: 'gt', name: 'GT Coupé' },
  { slug: 'roadster', name: 'Roadster' },
  { slug: 'suv', name: 'Sport SUV' },
  { slug: 'track', name: 'Track Special' },
];

export const TRACKING_STEPS = [
  'Order placed',
  'In production',
  'Quality check',
  'Shipped',
  'Delivered',
];

const ALL_VEHICLES = ['gt', 'roadster', 'suv', 'track'];

export const PRODUCTS: ProductDetail[] = [
  {
    id: 'ccb-x', slug: 'ccb-x', sku: 'VLC—BRK—410X', name: 'CCB—X Carbon Ceramic Brake System',
    short: 'CCB—X Brake System', category: 'braking', categoryLabel: 'Braking', system: 'SYS.01',
    price: 8490, unit: 'Axle set', material: 'Carbon ceramic', materialLabel: 'Carbon ceramic',
    weightKg: 4.45, stock: 12,
    finishes: [
      { name: 'Rosso Veloce', color: '#D92323', delta: 0 },
      { name: 'Giallo Modena', color: '#FFC400', delta: 0 },
      { name: 'Blu Notte', color: '#2456C8', delta: 150 },
      { name: 'Nero Opaco', color: '#232326', delta: 0 },
      { name: 'Argento Grezzo', color: '#D8D9DE', delta: 250 },
    ],
    specStat: { value: '1,150', unit: '°C', label: 'Thermal ceiling' },
    desc: '410 mm C/SiC rotors, 6-piston monobloc calipers, pads and braided lines for one axle.',
    overview:
      'The CCB—X is built around a long-fibre carbon-ceramic (C/SiC) rotor that is cast, machined and balanced as one piece, then paired with a caliper milled from a single aluminium billet. Forty consecutive stops from 300 km/h at Nardò produced no measurable fade and 0.3 mm of total pad wear.',
    compareAgainst: 'Cast-iron system',
    vehicles: ALL_VEHICLES,
  },
  {
    id: 'vf-1', slug: 'vf-1', sku: 'VLC—CHS—VF1', name: 'VF—1 Forged Wheel',
    short: 'VF—1 Forged Wheel', category: 'chassis', categoryLabel: 'Chassis', system: 'SYS.02',
    price: 1890, unit: 'Per corner', material: 'Forged aluminium', materialLabel: 'Forged aluminium',
    weightKg: 8.9, stock: 24,
    finishes: [
      { name: 'Nero Opaco', color: '#232326', delta: 0 },
      { name: 'Argento Grezzo', color: '#D8D9DE', delta: 0 },
      { name: 'Bronzo Satinato', color: '#8C6A3F', delta: 180 },
      { name: 'Rosso Veloce', color: '#D92323', delta: 220 },
    ],
    specStat: { value: '−38', unit: '%', label: 'Unsprung mass vs. cast' },
    desc: 'One-piece forged 6061—T6 wheel with flow-formed barrel. 19, 20 and 21-inch fitments.',
    overview:
      'Each VF—1 starts as a 6061—T6 billet, forged under 8,000 tonnes, then flow-formed so the barrel\u2019s grain follows the load path. The spoke faces are machined last — that is why they catch light the way they do — and every wheel is X-rayed before it is boxed.',
    compareAgainst: 'Cast alloy wheel',
    vehicles: ALL_VEHICLES,
  },
  {
    id: 'ti-race', slug: 'ti-race', sku: 'VLC—PWR—TIR', name: 'Ti—Race Titanium Exhaust',
    short: 'Ti—Race Exhaust', category: 'powertrain', categoryLabel: 'Powertrain', system: 'SYS.04',
    price: 4290, unit: 'Full system', material: 'Grade-5 titanium', materialLabel: 'Grade-5 titanium',
    weightKg: 11.4, stock: 8,
    finishes: [
      { name: 'Natural Titanium', color: '#D8D9DB', delta: 0 },
      { name: 'Burnt Blue Tint', color: '#3D5A99', delta: 240 },
      { name: 'Nero Ceramic Coat', color: '#232326', delta: 390 },
    ],
    specStat: { value: '214', unit: '', label: 'Hand TIG welds' },
    desc: 'Full grade-5 titanium system with active valve. Hand-welded, 214 joints, no filler shortcuts.',
    overview:
      'Two hundred and fourteen welds, one pair of hands, zero filler rod shortcuts. The Ti—Race is TIG-welded under argon from 1.0 mm grade-5 sheet, so the whole system weighs less than the stock muffler it replaces — and the valve gives you quiet mornings and honest noise on demand.',
    compareAgainst: 'Stainless steel system',
    vehicles: ALL_VEHICLES,
  },
  {
    id: 't-works', slug: 't-works', sku: 'VLC—PWR—TW2', name: 'T—Works Turbocharger',
    short: 'T—Works Turbocharger', category: 'powertrain', categoryLabel: 'Powertrain', system: 'SYS.04',
    price: 5620, unit: 'Unit', material: 'Billet aluminium / Inconel', materialLabel: 'Billet aluminium / Inconel',
    weightKg: 13.6, stock: 6,
    finishes: [
      { name: 'Polished Housing', color: '#C9C9CE', delta: 0 },
      { name: 'Nero Coat', color: '#232326', delta: 160 },
      { name: 'Rosso Housing', color: '#D92323', delta: 210 },
    ],
    specStat: { value: '+18', unit: '%', label: 'Low-end torque' },
    desc: 'Twin-scroll turbo with billet compressor wheel and ceramic ball bearings. Spool from 2,100 rpm.',
    overview:
      'A twin-scroll turbine housing keeps exhaust pulses divided all the way to the Inconel wheel, so boost builds from 2,100 rpm instead of 3,400. The billet compressor wheel is cut to a 0.02 mm tolerance and the ceramic ball-bearing core cuts spool friction by 40%.',
    compareAgainst: 'Journal-bearing turbo',
    vehicles: ALL_VEHICLES,
  },
  {
    id: 'aero-gt', slug: 'aero-gt', sku: 'VLC—AER—GT1', name: 'Aero GT Rear Wing',
    short: 'Aero GT Wing', category: 'aero', categoryLabel: 'Aero', system: 'SYS.03',
    price: 3150, unit: 'Assembly', material: 'Dry carbon', materialLabel: 'Dry carbon',
    weightKg: 3.9, stock: 10,
    finishes: [
      { name: 'Gloss Carbon', color: '#2A2A2E', delta: 0 },
      { name: 'Matte Carbon', color: '#17171A', delta: 0 },
      { name: 'Rosso Accent Stripe', color: '#D92323', delta: 140 },
    ],
    specStat: { value: '0.021', unit: '', label: 'ΔCd drag penalty' },
    desc: 'Dry-carbon swan-neck wing, three-position adjustable. 412 kg of downforce at 250 km/h.',
    overview:
      'Shaped over 214 wind-tunnel hours and refined in CFD until the wake stopped arguing. The swan-neck mounts keep the wing\u2019s working underside clean, and three indexed positions — Road, Track, Attack — change with two bolts in four minutes.',
    compareAgainst: 'Wet-lay carbon wing',
    vehicles: ALL_VEHICLES,
  },
  {
    id: 'cs-1', slug: 'cs-1', sku: 'VLC—COK—CS1', name: 'CS—1 Carbon Bucket Seat',
    short: 'CS—1 Bucket Seat', category: 'cockpit', categoryLabel: 'Cockpit', system: 'SYS.05',
    price: 2740, unit: 'Per seat', material: 'Carbon monocoque', materialLabel: 'Carbon monocoque',
    weightKg: 5.8, stock: 14,
    finishes: [
      { name: 'Nero Alcantara', color: '#232326', delta: 0 },
      { name: 'Rosso Stitching', color: '#D92323', delta: 120 },
      { name: 'Cognac Leather Zones', color: '#9A5B33', delta: 480 },
    ],
    specStat: { value: '−11', unit: 'kg', label: 'Versus the OEM seat' },
    desc: 'One-piece carbon shell with Alcantara contact zones and harness pass-throughs. FIA 8855.',
    overview:
      'You read the road through your hips long before the steering wheel speaks. The CS—1 shell is moulded to hold you exactly where the information arrives — firm at the ribs, open at the shoulders — and it stays silent over a six-hour drive.',
    compareAgainst: 'Steel-frame sport seat',
    vehicles: ALL_VEHICLES,
  },
  {
    id: 'coil-x', slug: 'coil-x', sku: 'VLC—CHS—CLX', name: 'COIL—X Coilover Suspension',
    short: 'COIL—X Coilover Suspension', category: 'chassis', categoryLabel: 'Chassis', system: 'SYS.02',
    price: 3480, unit: 'Axle set', material: 'Anodised aluminium / Steel', materialLabel: 'Anodised aluminium / Steel',
    weightKg: 18.2, stock: 9,
    finishes: [
      { name: 'Racing Green Anodise', color: '#0C2E26', delta: 0 },
      { name: 'Brass Anodise', color: '#B08D57', delta: 180 },
      { name: 'Nero Opaco', color: '#232326', delta: 0 },
      { name: 'Molten Orange', color: '#E4572E', delta: 220 },
    ],
    specStat: { value: '24', unit: '', label: 'Damping clicks' },
    desc: 'Two-way adjustable coilovers with remote reservoirs and 24 clicks of damping.',
    overview:
      'Thirty millimetres of ride-height range, twenty-four clicks of damping, and a remote reservoir that keeps the oil cool when the road gets serious. The COIL—X is valved for the street first and the track second — firm when you ask, never punishing when you don\u2019t.',
    compareAgainst: 'Fixed-rate suspension',
    vehicles: ALL_VEHICLES,
  },
  {
    id: 'sw-1', slug: 'sw-1', sku: 'VLC—COK—SW1', name: 'SW—1 Carbon Steering Wheel',
    short: 'SW—1 Steering Wheel', category: 'cockpit', categoryLabel: 'Cockpit', system: 'SYS.05',
    price: 1640, unit: 'Unit', material: 'Carbon / Alcantara', materialLabel: 'Carbon / Alcantara',
    weightKg: 1.9, stock: 16,
    finishes: [
      { name: 'Nero Alcantara', color: '#232326', delta: 0 },
      { name: 'Rosso Stitching', color: '#D92323', delta: 120 },
      { name: 'Cognac Leather', color: '#9A5B33', delta: 380 },
    ],
    specStat: { value: '350', unit: 'mm', label: 'Wheel diameter' },
    desc: 'Carbon wheel with Alcantara grips, shift lights and a flat bottom. 350 mm.',
    overview:
      'Three hundred and fifty millimetres of carbon, Alcantara where your hands actually live, and a shift-light strip you read in your peripheral vision. The flat bottom is not a styling cue — it is how you know where straight ahead is without looking down.',
    compareAgainst: 'OEM leather wheel',
    vehicles: ALL_VEHICLES,
  },
  {
    id: 'ic-1', slug: 'ic-1', sku: 'VLC—PWR—IC1', name: 'IC—1 Front-Mount Intercooler',
    short: 'IC—1 Intercooler', category: 'powertrain', categoryLabel: 'Powertrain', system: 'SYS.04',
    price: 1980, unit: 'Unit', material: 'Bar-and-plate aluminium', materialLabel: 'Bar-and-plate aluminium',
    weightKg: 7.6, stock: 11,
    finishes: [
      { name: 'Natural Aluminium', color: '#D8D9DE', delta: 0 },
      { name: 'Nero Coat', color: '#232326', delta: 140 },
      { name: 'Brass End Tanks', color: '#B08D57', delta: 260 },
    ],
    specStat: { value: '8', unit: '°C', label: 'Above ambient at full boost' },
    desc: 'Bar-and-plate front-mount intercooler, 620 mm core, cast end tanks.',
    overview:
      'A 620 mm bar-and-plate core with cast end tanks, built to hold intake temperatures within eight degrees of ambient on a full-throttle pull. The core is pressure-tested to 4 bar before it leaves the bench — boost leaks are someone else\u2019s problem.',
    compareAgainst: 'Tube-and-fin intercooler',
    vehicles: ALL_VEHICLES,
  },
  {
    id: 'im-1', slug: 'im-1', sku: 'VLC—PWR—IM1', name: 'IM—1 Intake Manifold',
    short: 'IM—1 Intake Manifold', category: 'powertrain', categoryLabel: 'Powertrain', system: 'SYS.04',
    price: 2260, unit: 'Unit', material: 'Cast aluminium', materialLabel: 'Cast aluminium',
    weightKg: 6.4, stock: 7,
    finishes: [
      { name: 'Natural Cast', color: '#C9C9CE', delta: 0 },
      { name: 'Nero Ceramic', color: '#232326', delta: 160 },
      { name: 'Molten Orange', color: '#E4572E', delta: 200 },
    ],
    specStat: { value: '+12', unit: '%', label: 'Mid-range airflow' },
    desc: 'Cast plenum manifold with velocity stacks and equal-length runners.',
    overview:
      'Equal-length runners, a cast plenum shaped by flow-bench hours, and velocity stacks inside the plenum where nobody sees them — because the air does not care about appearances, only about the path. Throttle response you feel in the first ten metres.',
    compareAgainst: 'Stamped-steel manifold',
    vehicles: ALL_VEHICLES,
  },
  {
    id: 'lsd-1', slug: 'lsd-1', sku: 'VLC—PWR—LSD', name: 'LSD—1 Limited-Slip Differential',
    short: 'LSD—1 Differential', category: 'powertrain', categoryLabel: 'Powertrain', system: 'SYS.04',
    price: 2890, unit: 'Unit', material: 'Forged steel / Carbon clutch', materialLabel: 'Forged steel / Carbon clutch',
    weightKg: 14.8, stock: 8,
    finishes: [
      { name: 'Natural Steel', color: '#C9C9CE', delta: 0 },
      { name: 'Nero Coat', color: '#232326', delta: 120 },
      { name: 'Brass Plates', color: '#B08D57', delta: 240 },
    ],
    specStat: { value: '40', unit: '%', label: 'Lockup under power' },
    desc: 'Clutch-type limited-slip differential with carbon plates and 40% lockup.',
    overview:
      'Carbon clutch plates, a 40% lockup under power, and a ramp angle tuned so the car rotates on corner entry instead of pushing wide. The LSD—1 does not shout about itself — you notice it the first time you get back on the power early and the car simply goes.',
    compareAgainst: 'Open differential',
    vehicles: ALL_VEHICLES,
  },
  {
    id: 'led-1', slug: 'led-1', sku: 'VLC—LGT—LED', name: 'LED—1 Matrix Headlight',
    short: 'LED—1 Matrix Headlight', category: 'lighting', categoryLabel: 'Lighting', system: 'SYS.06',
    price: 3190, unit: 'Pair', material: 'Polycarbonate / Aluminium', materialLabel: 'Polycarbonate / Aluminium',
    weightKg: 4.2, stock: 10,
    finishes: [
      { name: 'Clear Lens', color: '#D8D9DE', delta: 0 },
      { name: 'Smoked Lens', color: '#232326', delta: 180 },
      { name: 'Brass Accent', color: '#B08D57', delta: 240 },
    ],
    specStat: { value: '84', unit: '', label: 'LED segments per lamp' },
    desc: 'Matrix LED pair with adaptive beam, 84 segments per lamp, DRL signature.',
    overview:
      'Eighty-four individually addressed LED segments per lamp, an adaptive beam that carves around oncoming traffic, and a daytime signature you recognise from a hundred metres. Sealed, vented, and tested through a thousand thermal cycles before it earns the badge.',
    compareAgainst: 'Halogen headlight',
    vehicles: ALL_VEHICLES,
  },
];

export interface ConfigOption {
  key: string;
  name: string;
  sub: string;
  priceDelta: number;
}

export interface ConfigGroup {
  key: string;
  label: string;
  options: ConfigOption[];
}

export const BRAKE_KIT_BASE = 8490;

export const BRAKE_KIT_GROUPS: ConfigGroup[] = [
  {
    key: 'finish', label: 'Caliper finish', options: [
      { key: 'rosso', name: 'Rosso Veloce', sub: 'The signature VELOCE red', priceDelta: 0 },
      { key: 'giallo', name: 'Giallo Modena', sub: 'A nod to the home of Italian racing', priceDelta: 0 },
      { key: 'blu', name: 'Blu Notte', sub: 'Deep night blue, metallic flake', priceDelta: 150 },
      { key: 'nero', name: 'Nero Opaco', sub: 'Matte black, understatement as a statement', priceDelta: 0 },
      { key: 'argento', name: 'Argento Grezzo', sub: 'Raw machined aluminium, clear-coated', priceDelta: 250 },
    ],
  },
  {
    key: 'rotor', label: 'Rotor', options: [
      { key: 'r410', name: '410 mm rotor', sub: 'Maximum thermal mass for heavy cars and long tracks', priceDelta: 0 },
      { key: 'r390', name: '390 mm rotor', sub: 'Lighter, for cars under 1,350 kg — saves $700', priceDelta: -700 },
    ],
  },
  {
    key: 'pads', label: 'Pad compound', options: [
      { key: 'street', name: 'Street compound', sub: 'Quiet, low dust, kind to rotors', priceDelta: 0 },
      { key: 'endurance', name: 'Endurance compound', sub: 'Fast-road and track-day balance', priceDelta: 320 },
      { key: 'sprint', name: 'Sprint compound', sub: 'Maximum bite, race use — expect dust and voice', priceDelta: 540 },
    ],
  },
  {
    key: 'lines', label: 'Brake lines', options: [
      { key: 'steel', name: 'Braided steel lines', sub: 'The proven standard, PTFE core', priceDelta: 0 },
      { key: 'ti', name: 'Titanium lines', sub: '42% lighter, zero corrosion, firmer pedal', priceDelta: 410 },
    ],
  },
  {
    key: 'service', label: 'Fluid & service', options: [
      { key: 'std', name: 'Standard fill', sub: 'DOT 4 fluid, fitting guide included', priceDelta: 0 },
      { key: 'race', name: 'Race fluid + bedding-in service', sub: '600°F dry boiling point; the studio beds the pads for you', priceDelta: 190 },
    ],
  },
];

export const FINISH_COLOR: Record<string, string> = {
  rosso: '#D92323', giallo: '#FFC400', blu: '#2456C8', nero: '#232326', argento: '#D8D9DE',
};

export const KIT_SLUGS = ['ccb-x', 'vf-1', 'ti-race', 'aero-gt', 'cs-1'];

export interface FieldNote {
  slug: string;
  title: string;
  standfirst: string;
  body: string[];
}

export const FIELD_NOTES: FieldNote[] = [
  {
    slug: '248-metres-from-300', title: '248 metres from 300 km/h',
    standfirst: 'What a carbon-ceramic rotor actually does when the numbers get serious.',
    body: [
      'A stop from 300 km/h is not one event — it is forty seconds of heat management. The CCB—X rotor absorbs the energy of a small car at full speed and sheds it through a ventilation path machined into the disc itself, not bolted onto it.',
      'At Nardò we ran forty consecutive stops from 300 km/h. There was no measurable fade, and total pad wear across the session was 0.3 mm. The number that matters is not the peak temperature — it is how little the pedal changes between stop one and stop forty.',
    ],
  },
  {
    slug: 'the-8-millisecond-damper', title: 'The 8-millisecond damper',
    standfirst: 'Sampling fast enough to read the road, not just react to it.',
    body: [
      'Most dampers react to the road. Ours reads it. An 8-millisecond sampling loop means the valve is already moving before the tyre has finished telling the story of the bump it just crossed.',
      'The result is not a softer ride or a harder one — it is a quieter one. The car stops arguing with the surface and starts using it.',
    ],
  },
  {
    slug: 'titanium-welded-by-hand', title: 'Titanium, welded by hand',
    standfirst: '214 welds, one pair of hands, zero filler-rod shortcuts.',
    body: [
      'Grade-5 titanium does not forgive a rushed weld. Each joint on the Ti—Race is TIG-welded under argon from 1.0 mm sheet, by a welder who signs the inside of the muffler before it leaves the bench.',
      'The whole system weighs less than the stock muffler it replaces. That is the point of titanium: not the sound, though the sound is honest — the mass you never have to carry again.',
    ],
  },
  {
    slug: 'fitment-guide', title: 'Fitment guide',
    standfirst: 'How to know, before you order, that it will bolt on.',
    body: [
      'Every VELOCE part lists the vehicles it fits, and every product page shows the fitment directly. If your car is a GT Coupé, Roadster, Sport SUV or Track Special, the twelve systems in the Collection fit — no spacers, no brackets, no surprises.',
      'If you are unsure about wheel offset or brake clearance, write to the studio with your car\u2019s year and trim and we will confirm before you pay.',
    ],
  },
  {
    slug: 'warranty-5-years', title: 'Warranty — 5 years',
    standfirst: 'What five years actually covers, in plain language.',
    body: [
      'Five years, unlimited mileage, against defects in materials and workmanship. Rotors, calipers, housings, shells — if it was our fault, we make it right.',
      'Wear items are wear items: pads, fluids and finishes that meet the road are covered against defects, not against use. Track use does not void the warranty — these parts were built for it.',
    ],
  },
  {
    slug: 'contact-the-studio', title: 'Contact the studio',
    standfirst: 'Talk to the people who built the part, not a call centre.',
    body: [
      'The studio answers every message itself — usually within a working day. Tell us the car, the use, and the part, and you will get an answer from the engineer who signed it off.',
      'For fitment questions, include your car\u2019s year, trim and any existing modifications. For orders, include your order number (VLC-2026-0001 format) and we can trace it in minutes.',
    ],
  },
];

export const TEST_CELL_STATS = [
  { value: '0.02 mm', label: 'Machining tolerance' },
  { value: '8 ms', label: 'Damper sampling' },
  { value: '1,000,000', label: 'Cycle fatigue testing' },
  { value: '1,150 °C', label: 'Thermal soak' },
];

export function money(n: number): string {
  return '$' + n.toLocaleString('en-US');
}

export function deltaLabel(delta: number): string {
  if (delta === 0) return 'Included';
  return delta > 0 ? `+${money(delta)}` : `−${money(-delta)}`;
}
