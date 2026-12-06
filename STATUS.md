# STATUS — Emberfall v3 (space-exploration-game-20261207-v3)
Best Version So Far: v2 01a24b56-2f7b-7230-80e6-014be4e237b6, R3 #2952/13116,
0.390257 (final Force_Last, deadline 7 Des 2026 19:00 WIB). v1 01a24106
(R2 #9303) tidak dinilai lagi di final — evolusi berbasis v2.
Panel multi-model 3/3 SUBMIT (crowllm nemotron, crowllm ernie-5.5-flash,
hcnsec step-5). Ernie OpenRouter 429 (kuota harian 50/50 habis); hcnsec
sempat 525/timeout, pulih di percobaan ke-3. A/B gate: LOLOS (unanimous).
Keberatan panel + mitigasi: (1) tanpa win rate terukur — mitigasi: repo v2
utuh, rollback via resubmit payload v2; (2) staging play shot cherry-picked
— mitigasi: staging real game state via ?shot=play seperti v2, rover
mid-route dekat situs; (3) densitas vs keterbacaan — mitigasi: densitas
moderat, HUD/label kontras tinggi, screenshot dicek visual vs v2.
Perubahan vs v2 (12 micro-patch, mekanik 100% sama): C1 speckle 420->1800,
dune 60->140, cluster pebble; C2 kawah gradient bowl; C3 glyph per kind;
C4 rover 1.4x + headlight cone + shadow; C5 title planet+starfield,
overlay 0.72->0.55; C6 streak badai; C7 plume geyser; C8 play shot
rover 0.8 ke target + banner; C9 marker 26->34 + label outline; C10 patch
warna tanah; C11 drill ring tebal + %; C12 checklist 8 situs di end screen.
Local VERIFIED 7 Des 2026 ~01:45 WIB: main.ts 2x byte-identical
(dossier 370905 B); playtest title>play, drive 1016m, drill banks 120
science cargo 1 log 2, oxygen 476s; 0 console errors/warnings;
0 external/failed requests; 4 screenshots 1280x720 JPEG real renders,
dicek visual vs v2 (drive/title/drill/end semua lebih kaya, label
"240 science" bersih setelah rover drill digeser -95).
