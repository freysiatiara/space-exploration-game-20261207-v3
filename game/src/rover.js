// The rover: heading, speed and drift on loose regolith, plus the drill
// that takes a sample from a site. Driving and drilling spend battery;
// the rover stalls when the battery is empty.
import { WORLD, ROVER, EXPEDITION } from './config.js';

export function makeRover(x, y) {
  return {
    x,
    y,
    heading: -Math.PI / 2,
    speed: 0,
    distance: 0,
    battery: 100,
    // Dust kicked up behind the wheels, for the renderer.
    dust: [],
  };
}

export function driveRover(rover, input, dt, storm) {
  const slow = storm ? ROVER.stormSlow : 1;
  const hasPower = rover.battery > 0;
  let throttle = 0;
  if (hasPower && input.up()) throttle = 1;
  if (hasPower && input.down()) throttle = -0.6;
  if (input.brake()) {
    rover.speed *= Math.max(0, 1 - 2.4 * dt);
    if (Math.abs(rover.speed) < 4) rover.speed = 0;
  } else if (throttle !== 0) {
    const accel = throttle > 0 ? ROVER.accel : ROVER.reverseAccel;
    rover.speed += throttle * accel * slow * dt;
  } else {
    rover.speed *= Math.max(0, 1 - ROVER.drag * dt);
  }
  const max = (rover.speed >= 0 ? ROVER.maxSpeed : ROVER.maxReverse) * slow;
  rover.speed = Math.max(-max, Math.min(max, rover.speed));
  const steer = (input.left() ? -1 : 0) + (input.right() ? 1 : 0);
  const grip = Math.min(1, Math.abs(rover.speed) / 120);
  rover.heading += steer * ROVER.turnRate * grip * dt * (rover.speed < 0 ? -1 : 1);
  const step = rover.speed * dt;
  rover.x = Math.max(40, Math.min(WORLD.width - 40, rover.x + Math.cos(rover.heading) * step));
  rover.y = Math.max(40, Math.min(WORLD.height - 40, rover.y + Math.sin(rover.heading) * step));
  rover.distance += Math.abs(step);
  if (Math.abs(rover.speed) > 60 && Math.random() < 0.6) {
    rover.dust.push({ x: rover.x, y: rover.y, life: 0.7 });
  }
  for (const puff of rover.dust) puff.life -= dt;
  rover.dust = rover.dust.filter((puff) => puff.life > 0);
  return Math.abs(throttle);
}

// Hold the drill beside a site to take its sample. Returns the site when
// a sample is completed, or null while drilling or out of reach.
export function drillSite(rover, site, holding, dt, cargo) {
  if (!site || site.surveyed) return null;
  const distance = Math.hypot(site.x - rover.x, site.y - rover.y);
  if (distance > EXPEDITION.drillRadius) {
    site.drill = 0;
    return null;
  }
  if (!holding || rover.battery <= 0 || cargo >= EXPEDITION.cargoMax) {
    if (!holding) site.drill = 0;
    return null;
  }
  site.drill += dt / EXPEDITION.drillSeconds;
  if (site.drill >= 1) {
    site.drill = 0;
    site.surveyed = true;
    return site;
  }
  return null;
}
