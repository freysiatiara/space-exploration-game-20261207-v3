// The renderer: everything the player sees, drawn on one canvas — the
// rust surface of Pyrrhos, the lander, the survey sites, the rover with
// its headlight, and the expedition HUD.
import { VIEW, WORLD, PALETTE, EXPEDITION, CYCLE } from './config.js';
import { cycleIsDay, cycleIsStorm } from './cycle.js';
import { drawCodexPanel } from './codex.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, label, value) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  roundRect(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.fillStyle = fill;
  roundRect(ctx, x + 2, y + 2, Math.max(0, (w - 4) * Math.max(0, Math.min(1, frac))), h - 4, 3);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudInk;
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 6, y + h / 2 + 0.5);
  ctx.textAlign = 'right';
  ctx.fillText(value, x + w - 6, y + h / 2 + 0.5);
}

function drawTerrain(ctx, terrain, cam) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, PALETTE.groundTop);
  grad.addColorStop(1, PALETTE.groundBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Ground colour patches: broad soft washes for depth and variety.
  const patchFill = [PALETTE.patchRust, PALETTE.patchOchre, PALETTE.patchViolet];
  for (const patch of terrain.patches) {
    const x = patch.x - cam.x;
    const y = patch.y - cam.y;
    if (x < -patch.r || x > VIEW.width + patch.r || y < -patch.r || y > VIEW.height + patch.r) continue;
    ctx.fillStyle = patchFill[patch.tone];
    ctx.beginPath();
    ctx.ellipse(x, y, patch.r, patch.r * 0.62, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Speckle: stones and pebbles across the whole surface.
  for (const speck of terrain.speckles) {
    const x = speck.x - cam.x;
    const y = speck.y - cam.y;
    if (x < -10 || x > VIEW.width + 10 || y < -10 || y > VIEW.height + 10) continue;
    ctx.fillStyle = speck.light ? 'rgba(255, 200, 140, 0.28)' : 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.arc(x, y, speck.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Dunes: soft darker patches.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  for (const dune of terrain.dunes) {
    const x = dune.x - cam.x;
    const y = dune.y - cam.y;
    if (x < -100 || x > VIEW.width + 100 || y < -100 || y > VIEW.height + 100) continue;
    ctx.beginPath();
    ctx.ellipse(x, y, dune.r, dune.r * 0.45, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Craters: gradient bowls with a lit rim, not flat discs.
  for (const crater of terrain.craters) {
    const x = crater.x - cam.x;
    const y = crater.y - cam.y;
    if (x < -crater.r - 20 || x > VIEW.width + crater.r + 20 || y < -crater.r - 20 || y > VIEW.height + crater.r + 20) continue;
    const bowl = ctx.createRadialGradient(x - crater.r * 0.3, y - crater.r * 0.3, crater.r * 0.1, x, y, crater.r);
    bowl.addColorStop(0, '#0e0602');
    bowl.addColorStop(0.75, PALETTE.crater);
    bowl.addColorStop(1, '#4a2412');
    ctx.fillStyle = bowl;
    ctx.beginPath();
    ctx.arc(x, y, crater.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 190, 120, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, crater.r, Math.PI * 0.9, Math.PI * 1.7);
    ctx.stroke();
  }
  // Ridges: raised rock lines.
  ctx.strokeStyle = PALETTE.ridge;
  ctx.lineCap = 'round';
  for (const ridge of terrain.ridges) {
    const x1 = ridge.x - Math.cos(ridge.angle) * ridge.len / 2 - cam.x;
    const y1 = ridge.y - Math.sin(ridge.angle) * ridge.len / 2 - cam.y;
    const x2 = ridge.x + Math.cos(ridge.angle) * ridge.len / 2 - cam.x;
    const y2 = ridge.y + Math.sin(ridge.angle) * ridge.len / 2 - cam.y;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 190, 120, 0.2)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x1, y1 - 5);
    ctx.lineTo(x2, y2 - 5);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.ridge;
  }
}

function drawLander(ctx, terrain, cam) {
  const x = terrain.lander.x - cam.x;
  const y = terrain.lander.y - cam.y;
  ctx.fillStyle = 'rgba(255, 179, 71, 0.12)';
  ctx.beginPath();
  ctx.arc(x, y, EXPEDITION.depositRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 179, 71, 0.5)';
  ctx.setLineDash([8, 8]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, EXPEDITION.depositRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // Lander: a squat tripod hull with a beacon.
  ctx.fillStyle = '#c8ccd4';
  ctx.beginPath();
  ctx.moveTo(x - 34, y + 18);
  ctx.lineTo(x - 20, y - 14);
  ctx.lineTo(x + 20, y - 14);
  ctx.lineTo(x + 34, y + 18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath();
  ctx.arc(x, y - 22, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudInk;
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('LANDER', x, y + 40);
}

// One small glyph per site kind, so each survey site reads as its own
// landmark instead of an identical cyan dot.
function drawSiteGlyph(ctx, site, x, y, now) {
  ctx.strokeStyle = PALETTE.cyan;
  ctx.fillStyle = PALETTE.cyan;
  ctx.lineWidth = 2;
  if (site.kind === 'geyser') {
    // Rising steam plume, animated.
    for (let i = 0; i < 3; i += 1) {
      const t = ((now / 900 + i * 0.33) % 1);
      const py = y - 6 - t * 26;
      const px = x + Math.sin(now / 300 + i * 2.1) * 4 * t;
      ctx.globalAlpha = 0.85 * (1 - t);
      ctx.beginPath();
      ctx.arc(px, py, 3 + t * 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (site.kind === 'arches') {
    ctx.beginPath();
    ctx.arc(x, y + 4, 12, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 12, y + 4);
    ctx.lineTo(x - 12, y + 10);
    ctx.moveTo(x + 12, y + 4);
    ctx.lineTo(x + 12, y + 10);
    ctx.stroke();
  } else if (site.kind === 'fossils') {
    ctx.beginPath();
    ctx.moveTo(x - 12, y + 6);
    ctx.lineTo(x - 4, y - 6);
    ctx.lineTo(x + 4, y + 6);
    ctx.lineTo(x + 12, y - 6);
    ctx.stroke();
  } else if (site.kind === 'eye') {
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (site.kind === 'wreck') {
    ctx.beginPath();
    ctx.moveTo(x - 12, y + 8);
    ctx.lineTo(x - 4, y - 8);
    ctx.lineTo(x + 2, y + 2);
    ctx.lineTo(x + 10, y - 8);
    ctx.lineTo(x + 12, y + 8);
    ctx.stroke();
  } else if (site.kind === 'ridge') {
    ctx.beginPath();
    ctx.moveTo(x - 13, y + 5);
    ctx.lineTo(x - 5, y - 8);
    ctx.lineTo(x + 3, y + 5);
    ctx.lineTo(x + 11, y - 8);
    ctx.stroke();
  } else if (site.kind === 'dunes') {
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.arc(x + i * 9, y + 8, 7, Math.PI, 0);
      ctx.stroke();
    }
  } else { // crater
    ctx.beginPath();
    ctx.arc(x, y, 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawSites(ctx, terrain, cam, now, settings) {
  const showLabels = !settings || settings.siteLabels !== false;
  for (const site of terrain.sites) {
    const x = site.x - cam.x;
    const y = site.y - cam.y;
    if (x < -80 || x > VIEW.width + 80 || y < -80 || y > VIEW.height + 80) continue;
    const pulse = 1 + 0.12 * Math.sin(now / 300 + site.x);
    if (site.surveyed) {
      ctx.fillStyle = PALETTE.green;
      ctx.beginPath();
      ctx.arc(x, y, 10, 0, Math.PI * 2);
      ctx.fill();
      if (showLabels) {
        ctx.fillStyle = PALETTE.hudInk;
        ctx.font = 'bold 13px monospace';
        ctx.textAlign = 'center';
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.8)';
        ctx.lineWidth = 3;
        ctx.strokeText(`✓ ${site.name}`, x, y - 22);
        ctx.fillText(`✓ ${site.name}`, x, y - 22);
      }
      continue;
    }
    ctx.strokeStyle = PALETTE.cyan;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 34 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(125, 227, 255, 0.12)';
    ctx.beginPath();
    ctx.arc(x, y, 34 * pulse, 0, Math.PI * 2);
    ctx.fill();
    drawSiteGlyph(ctx, site, x, y, now);
    if (showLabels) {
      ctx.fillStyle = PALETTE.hudInk;
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
      ctx.lineWidth = 4;
      ctx.strokeText(site.name, x, y - 44);
      ctx.fillText(site.name, x, y - 44);
      ctx.fillStyle = PALETTE.amber;
      ctx.font = 'bold 12px monospace';
      ctx.strokeText(`${site.science} science`, x, y + 52);
      ctx.fillText(`${site.science} science`, x, y + 52);
    }
    if (site.drill > 0) {
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(x, y, 44, -Math.PI / 2, Math.PI * 1.5);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.amber;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(x, y, 44, -Math.PI / 2, -Math.PI / 2 + site.drill * Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = PALETTE.amber;
      ctx.font = 'bold 13px monospace';
      ctx.fillText(`${Math.floor(site.drill * 100)}%`, x, y + 68);
    }
  }
}

function drawRover(ctx, rover, cam, night) {
  const x = rover.x - cam.x;
  const y = rover.y - cam.y;
  for (const puff of rover.dust) {
    ctx.fillStyle = `rgba(214, 164, 110, ${0.35 * puff.life})`;
    ctx.beginPath();
    ctx.arc(puff.x - cam.x, puff.y - cam.y, 9 + (0.7 - puff.life) * 14, 0, Math.PI * 2);
    ctx.fill();
  }
  if (night) {
    const grad = ctx.createRadialGradient(x, y, 10, x, y, 340);
    grad.addColorStop(0, 'rgba(255, 220, 140, 0.20)');
    grad.addColorStop(1, 'rgba(255, 220, 140, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, 340, 0, Math.PI * 2);
    ctx.fill();
    // Directional headlight cone along the rover's heading.
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rover.heading);
    const beam = ctx.createLinearGradient(0, 0, 320, 0);
    beam.addColorStop(0, 'rgba(255, 230, 150, 0.28)');
    beam.addColorStop(1, 'rgba(255, 230, 150, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(10, -14);
    ctx.lineTo(320, -95);
    ctx.lineTo(320, 95);
    ctx.lineTo(10, 14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // Ground shadow under the rover.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(x + 4, y + 8, 36, 22, rover.heading, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rover.heading);
  ctx.scale(1.4, 1.4);
  ctx.fillStyle = '#2b2f36';
  roundRect(ctx, -24, -16, 48, 32, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.amber;
  roundRect(ctx, -14, -12, 30, 24, 4);
  ctx.fill();
  ctx.fillStyle = '#9fd8ff';
  ctx.beginPath();
  ctx.arc(8, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1f24';
  roundRect(ctx, -24, -21, 12, 6, 2);
  ctx.fill();
  roundRect(ctx, -24, 15, 12, 6, 2);
  ctx.fill();
  roundRect(ctx, 12, -21, 12, 6, 2);
  ctx.fill();
  roundRect(ctx, 12, 15, 12, 6, 2);
  ctx.fill();
  // Drill arm, lowered while drilling.
  ctx.strokeStyle = '#c8ccd4';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(30, 0);
  ctx.stroke();
  ctx.restore();
}

function drawHud(ctx, state) {
  const { rover, oxygen, cargo, science, banked, cycle, log } = state;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 12, 10, VIEW.width - 24, 56, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  roundRect(ctx, 12, 10, VIEW.width - 24, 56, 8);
  ctx.stroke();
  bar(ctx, 24, 22, 190, 20, oxygen / state.oxygenMax, oxygen < 60 ? PALETTE.red : PALETTE.cyan, 'OXYGEN', `${Math.ceil(oxygen)}s`);
  bar(ctx, 24, 44, 190, 20, rover.battery / 100, rover.battery < 25 ? PALETTE.red : PALETTE.green, 'BATTERY', `${Math.floor(rover.battery)}%`);
  ctx.fillStyle = PALETTE.hudInk;
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`SAMPLES ${cargo}/${EXPEDITION.cargoMax}`, 236, 32);
  ctx.fillText(`SCIENCE ${banked}`, 236, 56);
  ctx.fillText(`HELD ${science}`, 400, 32);
  ctx.fillText(`DROVE ${Math.floor(rover.distance)}m`, 400, 56);
  const day = cycleIsDay(cycle);
  ctx.textAlign = 'right';
  ctx.fillStyle = day ? PALETTE.amber : PALETTE.cyan;
  ctx.fillText(day ? '☀ DAY' : '☾ NIGHT', VIEW.width - 200, 32);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '13px monospace';
  ctx.fillText(state.clock, VIEW.width - 200, 56);
  ctx.fillStyle = cycleIsStorm(cycle) ? PALETTE.ember : PALETTE.hudDim;
  ctx.font = 'bold 13px monospace';
  ctx.fillText(cycleIsStorm(cycle) ? '⚠ DUST STORM' : 'CLEAR', VIEW.width - 24, 32);
  // Objective line.
  ctx.fillStyle = PALETTE.hudInk;
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(state.objective, 24, 88);
  // Discovery log, bottom left.
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 12, VIEW.height - 132, 460, 120, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  roundRect(ctx, 12, VIEW.height - 132, 460, 120, 8);
  ctx.stroke();
  ctx.fillStyle = PALETTE.amber;
  ctx.font = 'bold 12px monospace';
  ctx.fillText('— DISCOVERY LOG —', 24, VIEW.height - 110);
  ctx.fillStyle = PALETTE.hudInk;
  ctx.font = '12px monospace';
  const shown = log.entries.slice(-4);
  shown.forEach((line, i) => ctx.fillText(line.slice(0, 58), 24, VIEW.height - 88 + i * 20));
  // Minimap, bottom right.
  const mw = 220;
  const mh = 150;
  const mx = VIEW.width - mw - 12;
  const my = VIEW.height - mh - 12;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, mx, my, mw, mh, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  roundRect(ctx, mx, my, mw, mh, 8);
  ctx.stroke();
  const sx = mw / WORLD.width;
  const sy = mh / WORLD.height;
  ctx.fillStyle = PALETTE.amber;
  ctx.fillRect(mx + state.terrain.lander.x * sx - 3, my + state.terrain.lander.y * sy - 3, 6, 6);
  for (const site of state.terrain.sites) {
    ctx.fillStyle = site.surveyed ? PALETTE.green : PALETTE.cyan;
    ctx.beginPath();
    ctx.arc(mx + site.x * sx, my + site.y * sy, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mx + rover.x * sx, my + rover.y * sy, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.strokeRect(mx + (state.cam.x * sx), my + (state.cam.y * sy), VIEW.width * sx, VIEW.height * sy);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '11px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('PYRRHOS — SURVEY MAP', mx + 4, my + 14);
  // Discovery banner, centre.
  if (state.banner) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    roundRect(ctx, VIEW.width / 2 - 330, 120, 660, 54, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.amber;
    ctx.lineWidth = 2;
    roundRect(ctx, VIEW.width / 2 - 330, 120, 660, 54, 8);
    ctx.stroke();
    ctx.fillStyle = PALETTE.amber;
    ctx.font = 'bold 22px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(state.banner, VIEW.width / 2, 155);
  }
  // Hint line.
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '12px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('WASD / arrows drive · E drill · SPACE brake · click map to ping · R restart', VIEW.width / 2, VIEW.height - 8);
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(10, 4, 2, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Starfield: deterministic dots from a fixed seed, so the title is
  // identical on every render.
  let s = 1234567;
  const next = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < 110; i += 1) {
    const sx = next() * VIEW.width;
    const sy = next() * 300;
    ctx.fillStyle = `rgba(255, 240, 210, ${0.25 + next() * 0.6})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 0.8 + next() * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Pyrrhos itself: a ringed ember planet hanging over the title.
  const px = VIEW.width - 190;
  const py = 150;
  const planet = ctx.createRadialGradient(px - 30, py - 30, 10, px, py, 110);
  planet.addColorStop(0, '#ff9a5c');
  planet.addColorStop(0.6, '#c65a28');
  planet.addColorStop(1, '#5e2410');
  ctx.fillStyle = planet;
  ctx.beginPath();
  ctx.arc(px, py, 95, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 179, 71, 0.65)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(px, py, 150, 34, -0.35, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 179, 71, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(px, py, 168, 42, -0.35, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.ember;
  ctx.font = 'bold 64px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('EMBERFALL', VIEW.width / 2, 210);
  ctx.fillStyle = PALETTE.hudInk;
  ctx.font = 'bold 24px monospace';
  ctx.fillText('Rover Expedition on Pyrrhos', VIEW.width / 2, 256);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '16px monospace';
  ctx.fillText('Eight named sites wait in the rust. Drill them, bank the samples,', VIEW.width / 2, 320);
  ctx.fillText('and bring the rover home before the oxygen runs out.', VIEW.width / 2, 346);
  ctx.fillStyle = PALETTE.amber;
  ctx.font = 'bold 18px monospace';
  ctx.fillText('WASD / arrows drive · E drill beside a site · SPACE brake', VIEW.width / 2, 410);
  ctx.fillText('Daylight recharges the battery · dust storms slow you down', VIEW.width / 2, 438);
  ctx.fillText('C opens the field codex · M toggles sound', VIEW.width / 2, 466);
  ctx.fillStyle = PALETTE.hudInk;
  ctx.font = 'bold 20px monospace';
  ctx.fillText(state.anyKey ? 'Starting…' : 'Press any key to roll out', VIEW.width / 2, 510);
}

function drawEnd(ctx, state) {
  ctx.fillStyle = 'rgba(10, 4, 2, 0.78)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = state.won ? PALETTE.green : PALETTE.amber;
  ctx.font = 'bold 44px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(state.won ? 'SURVEY COMPLETE' : 'EXPEDITION OVER', VIEW.width / 2, 190);
  ctx.fillStyle = PALETTE.hudInk;
  ctx.font = '20px monospace';
  ctx.fillText(`Science banked: ${state.banked}`, VIEW.width / 2, 252);
  ctx.fillText(`Sites surveyed: ${state.surveyedCount} of ${EXPEDITION.siteCount}`, VIEW.width / 2, 284);
  ctx.fillText(`Distance driven: ${Math.floor(state.rover.distance)} m`, VIEW.width / 2, 316);
  ctx.fillText(`Discoveries logged: ${state.log.count()}`, VIEW.width / 2, 348);
  // Site checklist: the whole survey story at a glance, two columns.
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'left';
  const sites = state.terrain.sites;
  for (let i = 0; i < sites.length; i += 1) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const cx = VIEW.width / 2 + (col === 0 ? -320 : 20);
    const cy = 384 + row * 24;
    ctx.fillStyle = sites[i].surveyed ? PALETTE.green : PALETTE.hudDim;
    ctx.fillText(`${sites[i].surveyed ? '✓' : '·'} ${sites[i].name} — ${sites[i].science}`, cx, cy);
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '16px monospace';
  ctx.fillText(state.won
    ? 'Every site on Pyrrhos is in the book. The lander crew is already celebrating.'
    : 'The oxygen ran out with the map unfinished. The next crew will pick up where you stopped.',
  VIEW.width / 2, 520);
  ctx.fillStyle = PALETTE.hudInk;
  ctx.font = 'bold 18px monospace';
  ctx.fillText('Press R to run it again', VIEW.width / 2, 566);
}

export function makeRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    render(state) {
      const now = performance.now();
      const { cam } = state;
      if (state.phase === 'title') {
        drawTerrain(ctx, state.terrain, { x: state.terrain.lander.x - VIEW.width / 2, y: state.terrain.lander.y - VIEW.height / 2 });
        drawLander(ctx, state.terrain, { x: state.terrain.lander.x - VIEW.width / 2, y: state.terrain.lander.y - VIEW.height / 2 });
        drawTitle(ctx, state);
        return;
      }
      drawTerrain(ctx, state.terrain, cam);
      drawLander(ctx, state.terrain, cam);
      drawSites(ctx, state.terrain, cam, now, state.settings);
      if (!cycleIsDay(state.cycle)) {
        ctx.fillStyle = PALETTE.night;
        ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      }
      drawRover(ctx, state.rover, cam, !cycleIsDay(state.cycle));
      if (state.pingWorld && now < state.pingUntil) {
        const px = state.pingWorld.x - cam.x;
        const py = state.pingWorld.y - cam.y;
        const age = 1 - (state.pingUntil - now) / 4000;
        ctx.strokeStyle = `rgba(125, 227, 255, ${1 - age})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(px, py, 12 + age * 46, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = PALETTE.cyan;
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('PING', px, py - 22);
      }
      if (cycleIsStorm(state.cycle)) {
        ctx.fillStyle = PALETTE.storm;
        ctx.fillRect(0, 0, VIEW.width, VIEW.height);
        // Diagonal dust streaks drifting across the screen.
        ctx.strokeStyle = 'rgba(255, 210, 150, 0.28)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 46; i += 1) {
          const sx = ((i * 173 + now * 0.35) % (VIEW.width + 200)) - 100;
          const sy = (i * 97) % VIEW.height;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx - 70, sy + 26);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(255, 220, 160, 0.5)';
        ctx.font = 'bold 15px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('— DUST STORM — visibility low, battery draining —', VIEW.width / 2, 110);
      }
      if (state.phase === 'end') {
        drawHud(ctx, state);
        drawEnd(ctx, state);
        if (state.codexOpen) drawCodexPanel(ctx, state.codex);
        return;
      }
      drawHud(ctx, state);
      if (state.codexOpen) drawCodexPanel(ctx, state.codex);
    },
  };
}
