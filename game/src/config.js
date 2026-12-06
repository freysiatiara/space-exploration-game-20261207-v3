// Tunables for Emberfall: Rover Expedition on Pyrrhos.
// One place for every number the game cares about: the world, the rover,
// the expedition clock, drilling, and the day/night cycle.
export const VIEW = { width: 1280, height: 720 };

export const WORLD = { width: 6000, height: 4200 };

export const EXPEDITION = {
  oxygenSeconds: 480, // one expedition lasts eight minutes of oxygen
  cargoMax: 6, // samples the rover can carry before it must bank them
  siteCount: 8, // named sites to survey across the map
  depositRadius: 170, // how close to the lander counts as "home"
  drillSeconds: 2.0, // hold-to-drill time for a full sample
  drillRadius: 110, // how close to a site the drill reaches
};

export const ROVER = {
  accel: 300, // world units per second squared
  reverseAccel: 160,
  turnRate: 2.6, // radians per second at full speed
  drag: 0.45, // velocity lost per second while coasting
  maxSpeed: 380,
  maxReverse: 140,
  throttleDrain: 0.9, // battery per second at full throttle
  drillDrain: 2.0, // battery per second while drilling
  stormSlow: 0.7, // speed factor inside a dust storm
};

export const CYCLE = {
  daySeconds: 100, // daylight in each cycle
  nightSeconds: 50, // darkness in each cycle
  solarCharge: 1.1, // battery per second regained in daylight
  landerCharge: 6.0, // battery per second regained beside the lander
  stormEveryMin: 55, // soonest a dust storm can return
  stormEveryMax: 100, // latest a dust storm can return
  stormSeconds: 15, // how long a dust storm lasts
  stormDrain: 0.5, // extra battery per second inside a storm
};

// The eight survey sites, in order of distance from the lander: the
// further a site, the richer its science. Each holds a sample worth
// carrying home.
export const SITES = [
  { name: 'Glass Crater', kind: 'crater', science: 120 },
  { name: 'The Singing Ridge', kind: 'ridge', science: 160 },
  { name: 'Old Lander', kind: 'wreck', science: 200 },
  { name: 'Geyser Field', kind: 'geyser', science: 240 },
  { name: 'Basalt Arches', kind: 'arches', science: 300 },
  { name: 'Dust Sea', kind: 'dunes', science: 360 },
  { name: 'Fossil Beds', kind: 'fossils', science: 430 },
  { name: 'The Eye', kind: 'eye', science: 500 },
];

// Colours of the fiction: ember rust, dusk violet, lander amber.
export const PALETTE = {
  groundTop: '#3a1c10',
  groundBottom: '#241209',
  dust: '#8a5a34',
  ridge: '#5e2f1a',
  crater: '#1d0e06',
  hudInk: '#ffe9c9',
  hudDim: '#d8a878',
  amber: '#ffb347',
  ember: '#ff7a3c',
  cyan: '#7de3ff',
  green: '#8dff9e',
  red: '#ff6b6b',
  panel: 'rgba(20, 9, 4, 0.82)',
  panelEdge: 'rgba(255, 179, 71, 0.4)',
  night: 'rgba(8, 6, 28, 0.55)',
  storm: 'rgba(138, 90, 52, 0.35)',
  patchRust: 'rgba(255, 122, 60, 0.10)',
  patchOchre: 'rgba(255, 200, 110, 0.08)',
  patchViolet: 'rgba(120, 90, 200, 0.09)',
};
