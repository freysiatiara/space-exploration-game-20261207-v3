// Field codex: the surveyor's notebook for Pyrrhos. Every named site the
// rover drills gets a page here — its kind, its science value, and the
// field note the crew wrote when the sample came up.
import { VIEW, PALETTE } from './config.js';

// One page per site, in the order the expedition lists them. The notes
// are the crew's own words: what the ground looked like, what the drill
// brought up, and why the sample matters back home.
export const CODEX_PAGES = [
  { name: 'Glass Crater', kind: 'crater', science: 120, note: 'Impact glass fused into black beads; the rim still holds heat at dusk.' },
  { name: 'The Singing Ridge', kind: 'ridge', science: 160, note: 'Wind through the hollow spires hums a low chord after midnight.' },
  { name: 'Old Lander', kind: 'wreck', science: 200, note: 'A dead probe from the first wave; its beacon still blinks, once a minute.' },
  { name: 'Geyser Field', kind: 'geyser', science: 240, note: 'Steam vents in rhythm, as if the ground below were breathing.' },
  { name: 'Basalt Arches', kind: 'arches', science: 300, note: 'Stone spans wider than the rover, worn smooth by a river long gone.' },
  { name: 'Dust Sea', kind: 'dunes', science: 360, note: 'Dunes that walk a metre a day; tracks left here vanish by morning.' },
  { name: 'Fossil Beds', kind: 'fossils', science: 430, note: 'Ribbed shells in the shale — proof this rust world once had seas.' },
  { name: 'The Eye', kind: 'eye', science: 500, note: 'A perfect circle of dark glass staring up; the drill sang when it bit.' },
];

export function makeCodex() {
  return {
    pages: CODEX_PAGES.map((page) => ({ ...page, found: false, order: 0 })),
    foundOrder: 0,
  };
}

// File a drilled site into the codex. Unknown names are ignored, and a
// site already filed is never counted twice.
export function recordDiscovery(codex, name, science) {
  if (!codex || typeof name !== 'string') return false;
  const page = codex.pages.find((entry) => entry.name === name);
  if (!page || page.found) return false;
  page.found = true;
  codex.foundOrder += 1;
  page.order = codex.foundOrder;
  if (typeof science === 'number' && Number.isFinite(science)) page.science = science;
  return true;
}

export function codexFoundCount(codex) {
  if (!codex) return 0;
  return codex.pages.filter((page) => page.found).length;
}

export function codexIsComplete(codex) {
  return codexFoundCount(codex) === CODEX_PAGES.length;
}

export function codexSummary(codex) {
  return `Codex ${codexFoundCount(codex)}/${CODEX_PAGES.length} sites catalogued`;
}

// Discovery order first, then the rest in survey order, so the newest
// find always sits at the top of the panel.
export function codexOrderedPages(codex) {
  if (!codex) return [];
  const found = codex.pages.filter((page) => page.found).sort((a, b) => a.order - b.order);
  const missing = codex.pages.filter((page) => !page.found);
  return [...found, ...missing];
}

// Draw the codex as a translucent panel over the game. Found pages show
// their field note; undiscovered ones show only the kind, so the panel
// never spoils a site the rover has not reached yet.
export function drawCodexPanel(ctx, codex) {
  if (!ctx || !codex) return;
  const pages = codexOrderedPages(codex);
  const panelX = 90;
  const panelY = 64;
  const panelW = VIEW.width - 180;
  const headH = 56;
  const rowH = 52;
  const panelH = headH + pages.length * rowH + 40;
  ctx.fillStyle = '#180b05';
  ctx.fillRect(panelX, panelY, panelW, panelH);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(panelX, panelY, panelW, panelH);
  ctx.fillStyle = PALETTE.amber;
  ctx.font = 'bold 22px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('FIELD CODEX — Pyrrhos survey', panelX + 24, panelY + 34);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '15px monospace';
  ctx.fillText(codexSummary(codex), panelX + 24, panelY + headH - 4);
  pages.forEach((page, index) => {
    const y = panelY + headH + index * rowH;
    const head = page.found
      ? `✓ ${page.name} — ${page.science} science`
      : `? ${page.name} — ${page.kind}, not yet surveyed`;
    const note = page.found ? page.note : 'Reach the site and drill to reveal its field note.';
    ctx.fillStyle = page.found ? PALETTE.hudInk : PALETTE.hudDim;
    ctx.font = 'bold 15px monospace';
    ctx.fillText(head, panelX + 24, y + 18);
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = '14px monospace';
    ctx.fillText(note, panelX + 24, y + 40);
  });
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '13px monospace';
  ctx.fillText('Press C to close the codex', panelX + 24, panelY + panelH - 14);
}
