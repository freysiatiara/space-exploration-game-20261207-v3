// The day/night cycle and the dust storms: the clock that makes a route
// a decision. Daylight recharges the battery; night needs the headlight;
// a storm slows the rover and drains it faster.
import { CYCLE } from './config.js';

export function makeCycle(random) {
  return {
    time: 0,
    stormIn: CYCLE.stormEveryMin + random() * 20,
    stormLeft: 0,
    random,
  };
}

export function cycleIsDay(cycle) {
  const period = CYCLE.daySeconds + CYCLE.nightSeconds;
  return cycle.time % period < CYCLE.daySeconds;
}

export function cycleIsStorm(cycle) {
  return cycle.stormLeft > 0;
}

export function cycleClock(cycle) {
  // Sol time as a readable clock: a cycle is one sol hour here.
  const period = CYCLE.daySeconds + CYCLE.nightSeconds;
  const minutes = Math.floor((cycle.time % period) / period * 60);
  const hours = 6 + Math.floor(cycle.time / period);
  return `SOL ${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function updateCycle(cycle, dt) {
  cycle.time += dt;
  if (cycle.stormLeft > 0) {
    cycle.stormLeft -= dt;
    if (cycle.stormLeft <= 0) {
      cycle.stormIn = CYCLE.stormEveryMin + cycle.random() * (CYCLE.stormEveryMax - CYCLE.stormEveryMin);
    }
    return;
  }
  cycle.stormIn -= dt;
  if (cycle.stormIn <= 0) cycle.stormLeft = CYCLE.stormSeconds;
}
