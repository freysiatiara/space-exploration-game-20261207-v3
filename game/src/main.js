// Emberfall: Rover Expedition on Pyrrhos. The game loop, the expedition
// state, and the rules that bind them: oxygen, battery, cargo, and the
// eight sites that make the survey complete.
import { VIEW, WORLD, EXPEDITION, ROVER, CYCLE } from './config.js';
import { makeRandom } from './random.js';
import { makeInput } from './input.js';
import { makeLog } from './log.js';
import { makeTerrain, nearestSite } from './terrain.js';
import { makeRover, driveRover, drillSite } from './rover.js';
import { makeCycle, cycleIsDay, cycleIsStorm, cycleClock, updateCycle } from './cycle.js';
import { makeAudio } from './audio.js';
import { makeRenderer } from './render.js';
import { applyShot } from './shots.js';
import { makeCodex, recordDiscovery } from './codex.js';
import { loadSettings, toggleSetting } from './settings.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 1);
const random = makeRandom(shot ? 1 : (seed || (Date.now() % 2147483647)));

const canvas = document.getElementById('game');
const input = makeInput(canvas);
const audio = makeAudio();
const terrain = makeTerrain(random);
const rover = makeRover(terrain.lander.x + 90, terrain.lander.y + 60);
const cycle = makeCycle(random);
const log = makeLog(40);
const codex = makeCodex();
const store = (typeof localStorage !== 'undefined') ? localStorage : null;
const settings = loadSettings(store);
audio.setMuted(!settings.sound);
const renderer = makeRenderer(canvas);

const state = {
  terrain,
  rover,
  cycle,
  log,
  input,
  codex,
  settings,
  codexOpen: false,
  phase: 'title',
  oxygen: EXPEDITION.oxygenSeconds,
  oxygenMax: EXPEDITION.oxygenSeconds,
  cargo: 0,
  science: 0,
  banked: 0,
  surveyedCount: 0,
  won: false,
  banner: null,
  bannerUntil: 0,
  objective: '',
  clock: '',
  cam: { x: 0, y: 0 },
  anyKey: false,
  pingWorld: null,
  pingUntil: 0,
};

function setBanner(text, ms) {
  if (settings && settings.bannerHints === false) return;
  state.banner = text;
  state.bannerUntil = performance.now() + (ms || 3500);
}

function refreshDerived() {
  state.clock = cycleClock(cycle);
  state.surveyedCount = terrain.sites.filter((site) => site.surveyed).length;
  state.cam.x = Math.max(0, Math.min(WORLD.width - VIEW.width, rover.x - VIEW.width / 2));
  state.cam.y = Math.max(0, Math.min(WORLD.height - VIEW.height, rover.y - VIEW.height / 2));
  if (state.phase !== 'play') {
    state.objective = '';
    return;
  }
  const { site, distance } = nearestSite(terrain.sites, rover.x, rover.y);
  if (!site) {
    state.objective = state.cargo > 0
      ? 'All sites surveyed — return to the lander to bank the samples'
      : 'All sites surveyed — expedition complete';
  } else if (state.cargo >= EXPEDITION.cargoMax) {
    state.objective = `Cargo full — return to the lander to bank ${state.cargo} samples`;
  } else {
    state.objective = `Next: ${site.name} — ${Math.floor(distance)}m · ${state.surveyedCount}/${EXPEDITION.siteCount} sites surveyed`;
  }
}

function update(dt) {
  updateCycle(cycle, dt);
  if (state.phase === 'title') {
    if (input.anyKey()) {
      state.anyKey = true;
      state.phase = 'play';
      audio.unlock();
      audio.click();
      log.add('Rover rolling — oxygen 480s, good hunting');
    }
    return;
  }
  if (state.phase === 'end') return;
  state.oxygen -= dt;
  const storm = cycleIsStorm(cycle);
  const throttle = driveRover(rover, input, dt, storm);
  rover.battery -= throttle * ROVER.throttleDrain * dt;
  if (input.drill()) rover.battery -= ROVER.drillDrain * dt;
  if (cycleIsDay(cycle)) rover.battery += CYCLE.solarCharge * dt;
  const home = Math.hypot(rover.x - terrain.lander.x, rover.y - terrain.lander.y);
  if (home < EXPEDITION.depositRadius) rover.battery += CYCLE.landerCharge * dt;
  if (storm) rover.battery -= CYCLE.stormDrain * dt;
  rover.battery = Math.max(0, Math.min(100, rover.battery));
  // Deposit carried samples at the lander.
  if (home < EXPEDITION.depositRadius && state.cargo > 0) {
    state.banked += state.science;
    log.add(`Banked ${state.science} science at the lander`);
    setBanner(`BANKED ${state.science} SCIENCE`, 3000);
    audio.deposit();
    state.science = 0;
    state.cargo = 0;
  }
  // Drill the nearest unsurveyed site in reach.
  const { site } = nearestSite(terrain.sites, rover.x, rover.y);
  if (site && Math.hypot(site.x - rover.x, site.y - rover.y) <= EXPEDITION.drillRadius) {
    if (input.drill() && site.drill > 0 && site.drill < 0.2) audio.drill();
    const done = drillSite(rover, site, input.drill(), dt, state.cargo);
    if (done) {
      state.cargo += 1;
      state.science += done.science;
      log.add(`Surveyed ${done.name} — ${done.science} science`);
      setBanner(`DISCOVERY — ${done.name.toUpperCase()}`, 3500);
      audio.discovery();
      recordDiscovery(codex, done.name, done.science);
    }
  } else if (site) {
    site.drill = 0;
  }
  // Mouse ping: mark a spot on the map for four seconds.
  if (input.ping) {
    state.pingWorld = { x: state.cam.x + input.ping.x, y: state.cam.y + input.ping.y };
    state.pingUntil = performance.now() + 4000;
    input.ping = null;
  }
  if (state.banner && performance.now() > state.bannerUntil) state.banner = null;
  refreshDerived();
  // The expedition ends when the oxygen does, or when every site is
  // surveyed and its samples are banked at the lander.
  if (state.oxygen <= 0) {
    state.oxygen = 0;
    state.phase = 'end';
    state.won = false;
    log.add('Oxygen depleted — expedition over');
  } else if (state.surveyedCount === EXPEDITION.siteCount && state.cargo === 0 && state.science === 0) {
    state.phase = 'end';
    state.won = true;
    log.add('Survey complete — all eight sites in the book');
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  refreshDerived();
  renderer.render(state);
  requestAnimationFrame(frame);
}

window.addEventListener('keydown', (event) => {
  if (event.code === 'KeyR' && state.phase !== 'title') location.reload();
  if (event.code === 'KeyC') {
    state.codexOpen = !state.codexOpen;
    if (state.codexOpen) audio.click();
  }
  if (event.code === 'KeyM') {
    const soundOn = toggleSetting(settings, 'sound', store);
    audio.setMuted(soundOn === false);
    if (soundOn) audio.click();
  }
});

// The game under test, for scripted playtests and screenshots.
window.__emberfall = state;

if (shot) {
  applyShot(state, shot);
  refreshDerived();
  renderer.render(state);
  window.__ready = true;
} else {
  refreshDerived();
  requestAnimationFrame(frame);
}


// ---- Boot verification hook (read-only; game flow untouched) ----
import { runBootVerification, summarizeReport } from './verify.js';
import { formatLogLine } from './config.js';

// One-line human summary of a verification report, for diagnostics.
export function formatBootSummary(report) {
  return formatLogLine('verify', summarizeReport(report));
}

// Run the read-only checks after this module finishes evaluating, so
// boot order and rendering are unaffected. Failures are advisory: the
// report is stashed for debugging and the game keeps running as-is.
queueMicrotask(() => {
  let report = null;
  try {
    report = runBootVerification();
  } catch (error) {
    report = { version: 0, ok: false, checks: [], failures: ['verify:threw'], error: String(error) };
  }
  try {
    window.__emberfallVerify = report;
  } catch (_) {
    // Non-browser runtimes have no window; the report is simply dropped.
  }
  if (!report.ok) {
    console.warn(formatBootSummary(report));
  }
});
