// The surface of Pyrrhos: craters, ridges and dunes scattered by seed,
// and the eight named survey sites placed in rings further and further
// from the lander, so the map rewards going further.
import { WORLD, SITES } from './config.js';
import { range } from './random.js';

export function makeTerrain(random) {
  const craters = [];
  for (let i = 0; i < 26; i += 1) {
    craters.push({
      x: range(random, 200, WORLD.width - 200),
      y: range(random, 200, WORLD.height - 200),
      r: range(random, 60, 220),
    });
  }
  const ridges = [];
  for (let i = 0; i < 18; i += 1) {
    const x = range(random, 300, WORLD.width - 300);
    const y = range(random, 300, WORLD.height - 300);
    const angle = random() * Math.PI;
    const len = range(random, 300, 900);
    ridges.push({ x, y, angle, len });
  }
  const dunes = [];
  for (let i = 0; i < 140; i += 1) {
    dunes.push({
      x: range(random, 100, WORLD.width - 100),
      y: range(random, 100, WORLD.height - 100),
      r: range(random, 30, 90),
    });
  }
  // Ground colour patches: broad soft washes of rust, ochre and violet,
  // so the surface has depth and variety even far from any feature.
  const patches = [];
  for (let i = 0; i < 26; i += 1) {
    patches.push({
      x: range(random, 200, WORLD.width - 200),
      y: range(random, 200, WORLD.height - 200),
      r: range(random, 260, 620),
      tone: i % 3, // 0 rust, 1 ochre, 2 violet
    });
  }
  // Ground speckle: small stones and pebbles everywhere, so the surface
  // reads as a place even where no crater or ridge is in view. Dense
  // enough that every screenful of the map shows stones, not void.
  const speckles = [];
  for (let i = 0; i < 1800; i += 1) {
    speckles.push({
      x: range(random, 40, WORLD.width - 40),
      y: range(random, 40, WORLD.height - 40),
      r: range(random, 1.5, 5.5),
      light: random() < 0.35,
    });
  }
  // Pebble clusters: tight knots of stones that read as rubble fields.
  const clusters = [];
  for (let i = 0; i < 90; i += 1) {
    const cx = range(random, 100, WORLD.width - 100);
    const cy = range(random, 100, WORLD.height - 100);
    const n = 4 + Math.floor(random() * 6);
    for (let j = 0; j < n; j += 1) {
      speckles.push({
        x: cx + range(random, -46, 46),
        y: cy + range(random, -46, 46),
        r: range(random, 2, 6),
        light: random() < 0.4,
      });
    }
    clusters.push({ x: cx, y: cy });
  }
  // The lander sits near the middle; sites ring it at growing distances.
  const lander = { x: WORLD.width / 2, y: WORLD.height / 2 };
  const sites = SITES.map((site, i) => {
    const ring = 420 + i * 330;
    const angle = (i / SITES.length) * Math.PI * 2 + range(random, -0.4, 0.4);
    const x = lander.x + Math.cos(angle) * ring;
    const y = lander.y + Math.sin(angle) * ring * 0.72;
    return {
      ...site,
      x: Math.max(150, Math.min(WORLD.width - 150, x)),
      y: Math.max(150, Math.min(WORLD.height - 150, y)),
      surveyed: false,
      drill: 0,
    };
  });
  return { craters, ridges, dunes, patches, speckles, lander, sites };
}

// The nearest unsurveyed site to a point, and how far it is.
export function nearestSite(sites, x, y) {
  let best = null;
  let bestDistance = Infinity;
  for (const site of sites) {
    if (site.surveyed) continue;
    const distance = Math.hypot(site.x - x, site.y - y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = site;
    }
  }
  return { site: best, distance: bestDistance };
}
