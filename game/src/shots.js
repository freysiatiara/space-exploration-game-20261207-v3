// Screenshot scenes: deterministic states for the four screenshots, set
// from ?shot=start|play|drill|end. Each one shows the game at its best:
// the title, a mid-expedition drive, a drill in progress, and the end.
import { EXPEDITION } from './config.js';

function survey(state, index, banked) {
  const site = state.terrain.sites[index];
  site.surveyed = true;
  state.log.add(`Surveyed ${site.name} — ${site.science} science`);
  if (banked) {
    state.banked += site.science;
  } else {
    state.science += site.science;
    state.cargo += 1;
  }
}

export function applyShot(state, name) {
  const mid = state.terrain.lander;
  if (name === 'start') {
    state.phase = 'title';
    return;
  }
  if (name === 'play') {
    state.phase = 'play';
    state.cycle.time = 20; // daylight
    state.oxygen = 312;
    state.rover.battery = 68;
    survey(state, 0, true);
    survey(state, 1, false);
    survey(state, 2, false);
    state.banked = 120;
    state.log.add('Banked 120 science at the lander');
    state.log.add('Dust storm passing — visibility low');
    const target = state.terrain.sites[3];
    // Rover close to the target site, so the site, its glyph and the
    // surrounding craters are in frame — not an empty mid-route void.
    state.rover.x = mid.x + (target.x - mid.x) * 0.8;
    state.rover.y = mid.y + (target.y - mid.y) * 0.8;
    state.rover.heading = Math.atan2(target.y - state.rover.y, target.x - state.rover.x);
    state.rover.speed = 240;
    state.rover.distance = 2900;
    state.banner = 'NEXT — Geyser Field · 240 science';
    state.bannerUntil = performance.now() + 60000;
    return;
  }
  if (name === 'drill') {
    state.phase = 'play';
    state.cycle.time = 45; // daylight
    state.oxygen = 260;
    state.rover.battery = 74;
    survey(state, 0, true);
    survey(state, 1, false);
    state.banked = 120;
    state.log.add('Banked 120 science at the lander');
    state.log.add('Geyser Field in range — hold E to drill');
    const site = state.terrain.sites[3];
    state.rover.x = site.x - 95;
    state.rover.y = site.y + 40;
    state.rover.heading = Math.atan2(site.y - state.rover.y, site.x - state.rover.x);
    state.rover.speed = 0;
    site.drill = 0.55;
    state.banner = 'DRILLING — Geyser Field';
    state.bannerUntil = performance.now() + 60000;
    return;
  }
  if (name === 'end') {
    state.phase = 'end';
    state.won = true;
    state.cycle.time = 30;
    state.oxygen = 96;
    state.rover.battery = 41;
    state.rover.distance = 9840;
    for (let i = 0; i < EXPEDITION.siteCount; i += 1) survey(state, i, true);
    state.log.add('Banked 500 science at the lander');
    state.log.add('Survey complete — all eight sites in the book');
    state.rover.x = mid.x + 60;
    state.rover.y = mid.y - 40;
    state.rover.heading = Math.PI;
    return;
  }
}
