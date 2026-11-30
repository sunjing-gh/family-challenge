// All the pixel art, drawn from little text maps so it is easy to tweak.
// Each character is one pixel; '.' is see-through. Everything is original.

export const PALETTE = {
  k: '#3d3250', // outline
  w: '#fffaf3', c: '#f6e7cf', // white, cream
  p: '#ffc9a8', P: '#f29a7c', // peach
  r: '#ff8fab', R: '#e0607e', // pink
  m: '#a8e6cf', M: '#5fbf9a', // mint
  l: '#cdb4f6', L: '#9b7ad8', // lilac
  y: '#ffe79a', Y: '#f2c14e', // butter
  o: '#ffb36b', n: '#a9714b', N: '#6e4630', // orange, browns
  g: '#c9c6d6', G: '#8c87a3', // greys
  b: '#9fd3ff', B: '#5a9fdc', // blue
  e: '#7bc96f', E: '#3f8f45', // green
  v: '#2f3a6b', V: '#5566a8', // navy
};

export const COLORS = {
  mint: ['#a8e6cf', '#5fbf9a'], peach: ['#ffc9a8', '#f29a7c'], lilac: ['#cdb4f6', '#9b7ad8'],
  butter: ['#ffe79a', '#f2c14e'], pink: ['#ff8fab', '#e0607e'], blue: ['#9fd3ff', '#5a9fdc'],
};

const ART = {
  seatbelt: `
.....kk.....
....kyyk....
G...kyyk....
kGkkyyyykkkk
kyGyyyyyyyyk
.kyGyyyyyyk.
..kyGGyyyk..
..kyyyGGyk..
.kyyykkyGyk.
.kyyk..kyGk.
kyyk....kyGk
kkk......kkG`,
  plate: `
...kkkkkk...
..kwwwwwwk..
.kwwggggwwk.
kwwg....gwwk
kwg.rr...gwk
kwg.rre..gwk
kwg..eee.gwk
kwg...ee.gwk
kwwg....gwwk
.kwwggggwwk.
..kwwwwwwk..
...kkkkkk...`,
  backpack: `
....kkkk....
...k....k...
..kkkkkkkk..
.kmmmmmmmmk.
.kmmmmmmmmk.
.kmMMMMMMmk.
.kmMyyyyMmk.
.kmMMMMMMmk.
.kmmmmmmmmk.
.kmmmmmmmmk.
.kkkkkkkkkk.
............`,
  tooth: `
..kkk..kkk..
.kwwwkkwwwk.
kwwwwwwwwwwk
kwwwwwwwwwwk
kwwwwwwwwwwk
.kwwwwwwwwk.
.kwwwwwwwwk.
.kwwwkkwwwk.
.kwwk..kwwk.
.kwwk..kwwk.
..kk....kk..
............`,
  book: `
............
.kkkkk.kkkk.
kbbbbbkbbbbk
kbwwwbkbwwbk
kbbbbbkbbbbk
kbwwwbkbwwbk
kbbbbbkbbbbk
kbwwwbkbwwbk
kbbbbbkbbbbk
kBBBBBkBBBBk
.kkkkkkkkkk.
............`,
  shoe: `
............
............
..kkkk......
..kllk......
..kllk......
..klwlkkk...
..klwllllk..
.kllllllllk.
kllllllllllk
kwwwwwwwwwwk
.kkkkkkkkkk.
............`,
  bed: `
............
k...........
k...........
k.kkk.......
kkwwwkkkkkkk
kkwwwlllllll
kklllllllllk
kkkkkkkkkkkk
kgggggggggGk
k..........k
k..........k
............`,
  heart: `
............
.kkk...kkk..
krrrk.krrrk.
krwrrkrrrrk.
krrrrrrrrrk.
krrrrrrrrrk.
.krrrrrrrk..
..krrrrrk...
...krrrk....
....krk.....
.....k......
............`,
  star: `
.....kk.....
....kyyk....
....kyyk....
kkkkyyyykkkk
kyyyywyyyyyk
.kyyyyyyyyk.
..kyyyyyyk..
..kyyyyyyk..
.kyyykkyyyk.
.kyyk..kyyk.
kyyk....kyyk
kkk......kkk`,
  broom: `
.........kk.
........knk.
.......knk..
......knk...
.....knk....
....knk.....
..kkkkk.....
.kyyyyyk....
kyYyYyYyk...
kyYyYyYk....
.kyYyYk.....
..kkkk......`,
  bell: `
.....kk.....
....kyyk....
...kyyyyk...
..kyyyyyyk..
..kyyyyyyk..
..kyyyyyyk..
.kyyyyyyyyk.
.kyyyyyyyyk.
kkkkkkkkkkkk
.....kk.....
....kYYk....
.....kk.....`,
  lock: `
....kkkk....
...kggggk...
..kgk..kgk..
..kgk..kgk..
.kkkkkkkkkk.
.kyyyyyyyyk.
.kyyykkyyyk.
.kyyykkyyyk.
.kyyyykyyyk.
.kyyyyyyyyk.
.kkkkkkkkkk.
............`,
  icecream: `
....kkkk....
...krrrrk...
..krrwrrrk..
..krrrrrrk..
.kkmmmmmmkk.
.kmmmmmwmmk.
.kkkkkkkkkk.
..knononk...
..konononk..
...knonok...
....knok....
.....kk.....`,
  scroll: `
.kkkkkkkkk..
kcckcccccck.
kckkccccccck
.kcckkkkcck.
.kcccccccck.
.kckkkkkcck.
.kcccccccck.
.kckkkkccck.
.kccccccrck.
kkkkkkkkrrk.
kcckcccckrk.
.kkkkkkkkk..`,
  sparkle: `
.....kk.....
.....yk.....
....kyyk....
....kyyk....
..kkyyyykk..
kkyyyywyyykk
..kkyyyykk..
....kyyk....
....kyyk....
.....ky.....
.....kk.....
............`,
  flame: `
.....k......
....kok.....
....kook....
...kooyk.k..
..kooyyokok.
..koyyyyook.
.koyyyyyyok.
.koyywwyyok.
.koyywwyyok.
..koyyyyok..
...kkkkkk...
............`,
  cloud: `
............
....kkk.....
...kgggk....
.kkgggggkk..
kggggwggggk.
kgggggggggk.
.kkkkkkkkk..
..b...b.....
....b...b...
..b...b.....
............
............`,
  banana: `
............
.........kk.
........kYk.
.......kyyk.
......kyyk..
.....kyyk...
...kkyyk....
.kkyyyk.....
kyyykk......
kyykyk......
.kk..kk.....
............`,
  zzz: `
............
......kkkkk.
......kllk..
.......kk...
......kllkk.
.kkkk.kkkkk.
.kllk.......
..kk........
.kllk.......
.kkkk.......
............
............`,
  paint: `
............
.....kk.....
....kbbk....
...kbbbbk...
..kbbbbbbk..
..kbbwbbbk..
.kbbbwbbbbk.
.kbbbbbbbbk.
.kbbbbbbbbk.
..kbbbbbbk..
...kkkkkk...
............`,
  rainbow: `
............
...kkkkkk...
..krrrrrrk..
.krooooookk.
kroyyyyyyork
kroykkkkyork
kroyk..kyork
kroyk..kyork
kkkk....kkkk
............
............
............`,
  thumbs: `
....kk......
...kpk......
...kpk......
..kppk......
kkkppkkkk...
kpkpppppk...
kpkppkkkk...
kpkpppppk...
kpkppkkkk...
kpkpppppk...
kkkkkkkk....
............`,
  // Family buddies: original characters the family picked (Nov 2026).
  brainy: `
..kkkkkkkkkkkk..
.kvvvvvvvvvvvvk.
..kkkkvvvvkkkkY.
....kvVVVVvk..Y.
...kkkkkkkkkk.y.
..kyyyyyyyyyyk..
.kyyyyyyyyyyyyk.
.kyywkyyyywkyyk.
.kyykkyyyykkyyk.
.kyrryyyyyyrryk.
.kyyyykyykyyyyk.
..kyyyykkyyyyk..
...kkyyyyyykk...
....kvvvvvvk....
....kvVkkVvk....
.....kk..kk.....`,
  bowbun: `
...kkk....kkk...
..krrrk..krrrk..
..krRrrkkrrRrk..
..kkkkkrrkkkkk..
...kwwwwwwwwk...
..kwwwwwwwwwwk..
.kwwwwwwwwwwwwk.
.kwwkwwwwwwkwwk.
.kwkwkwwwwkwkwk.
.kwrrwwwwwwrrwk.
.kwwwwwkkwwwwwk.
..kwwwwwwwwwwk..
...kkwwwwwwkk...
.....kkkkkk.....
....kpk..kpk....`,
  turtle: `
....kkkkkkkk....
...keeeeeeeek...
..keeeeeeeeeek..
..kewkeeeewkek..
..kekkeeeekkek..
..kreeekkeeerk..
...keeeeeeeek...
.kkMkkkkkkkkMkk.
kMMMkyyyyyykMMMk
kMeMkyYyyYykMeMk
kMMMkyyyyyykMMMk
.kMMkyYyyYykMMk.
..kkkkkkkkkkkk..
..kek......kek..
...k........k...`,
  sunny: `
.......oo.......
..o....oo....o..
...o.kkkkkk.o...
....kyyyyyyk....
...kyyyyyyyyk...
oo.kywkyywkyk.oo
oo.kykkyykkyk.oo
...kryyyyyyrk...
...kyykyykyyk...
....kyykkyyk....
..o..kkkkkk..o..
.o.....oo.....o.
.......oo.......`,
  // Buddies: little sidekicks, one per person.
  bear: `
.kk......kk.
knnk....knnk
knnnkkkknnnk
.knnnnnnnnk.
knnknnnnknnk
knnknnnnknnk
knnnnccnnnnk
knnncNNcnnnk
.knnnccnnnk.
..knnnnnnk..
...kkkkkk...
............`,
  bunny: `
..kk...kk...
.kwrk.kwrk..
.kwrk.kwrk..
.kwrk.kwrk..
.kwwkkkwwk..
kwwwwwwwwwk.
kwwkwwwkwwk.
kwrwwwwwrwk.
kwwwwrwwwwk.
.kwwwwwwwk..
..kkkkkkk...
............`,
  cat: `
.k.......k..
klk.....klk.
kllkkkkkllk.
kllllllllllk
kllklllkllk.
kllklllkllk.
kllllrlllllk
kLlllllllLk.
.klllllllk..
..klllllk...
...kkkkk....
............`,
  frog: `
..kkk..kkk..
.kwkwk.kwkwk
.kwkwkkkwkwk
kmmmmmmmmmmk
kmmmmmmmmmmk
kmkmmmmmmkmk
kmmkkkkkkmmk
kmmmmmmmmmmk
.kmmmmmmmmk.
..kMMkkMMk..
...kk..kk...
............`,
  chick: `
.......kk.......
......kyk.......
....kkkkykkk....
...kyyyyyyyyk...
..kyyyyyyyyyyk..
..kyykyyyykyyk..
..kyykyyyykyyk..
..kpyyyooyyypk..
.kyyyyyyyyyyyyk.
kYYkyyyyyyyykYYk
kYYkyyyyyyyykYYk
.kkyyyyyyyyyykk.
..kyyyyyyyyyyk..
...kkkkkkkkkk...
.....oo..oo.....`,
  fox: `
k.........k.
kok......kok
kook....kook
koookkkkoook
.koooooooko.
kowkooookowk
kowwoooowwok
.kwwwkkwwwk.
..kwwwwwwk..
...kwwwwk...
....kkkk....
............`,
  cow: `
...kk......kk...
...kck....kck...
..kkkkkkkkkkkk..
kkkwwwwkkkwwwkkk
krrwwwkkkkwwwrrk
kkkwwwwkkwwwwkkk
..kwwkwwwwkwwk..
..kwwkwwwwkwwk..
..kpwwwwwwwwpk..
..krrrrrrrrrrk..
..krRrrrrrRrrk..
...krrrrrrrrk...
..kkkkkkkkkkkk..
.kwwkkwwwwwwwwk.
.kwwwwwwwkkwwwk.
..kkk.kkkk.kkk..`,
  dog: `
....kkkkkkkk....
.kkkcccnnccckkk.
kNNkcccnnccckNNk
kNNkckcccckckNNk
kNNkckcccckckNNk
kNNkpcckkccpkNNk
.kNkcckrrkcckNk.
...kkcccccckk...
....kRRYYRRk....
...knnnccnnnk...
..knnnccccnnnk..
..knnnccccnnnkk.
..knccknnkccnk..
...kkk.kk.kkk...`,
  note: `
......kkkk..
......kllk..
......kkkk..
......k.....
......k.....
......k.....
..kkkkk.....
.kllllk.....
.kllllk.....
..kkkk......`,
  // Room furniture.
  sofa: `
..kkkkkkkkkkkkkkkkkkkkkkkk..
.kllllllllllllllllllllllllk.
.klwllllllllllllllllllllllk.
.kllllllllllllllllllllllllk.
.kllllllllllllllllllllllllk.
kkkkkkkkkkkkkkkkkkkkkkkkkkkk
kLLklllllllllklllllllllkLLLk
kLLklllllllllklllllllllkLLLk
kLLkkkkkkkkkkkkkkkkkkkkkLLLk
kLLLLLLLLLLLLLLLLLLLLLLLLLLk
kkkkkkkkkkkkkkkkkkkkkkkkkkkk
.knk....................knk.
.kkk....................kkk.`,
  bricks: `
....kkkkk.....
....kyyyk.....
....kyYyk.....
kkkkkkkkkkkkk.
krrrrkkbbbbbk.
krRrrkkbBbbbk.
krrrrkkbbbbbk.
kkkkkkkkkkkkk.`,
  tower: `
...kkkkk...
...kyyyk...
...kyYyk...
..kkkkkkk..
..kbbbbbk..
..kbBbbbk..
..kkkkkkk..
..kkkkkkk..
..krrrrrk..
..krRrrrk..
..krrrrrk..
..kkkkkkk..`,
  // Toys and room bits that the family unlocks with clean weeks.
  ball: `
...kkkk...
..krrwrk..
.krrrrrrk.
kwwwwwwwwk
kbbbbbbbbk
kbbbbbbbbk
.kyyyyyyk.
..kyyyyk..
...kkkk...`,
  plant: `
..k...k...
.kek.kek..
.keekeek..
..keeeek..
...keek...
....kk....
..kkkkkk..
..knnnnk..
..knnnnk..
...kkkk...`,
  lamp: `
..kkkkkk..
.kyyyyyyk.
kyyyyyyyyk
kkkkkkkkkk
....kk....
....kk....
....kk....
....kk....
..kkkkkk..
..kggggk..`,
  rug: `
kkkkkkkkkkkkkk
krlrlrlrlrlrlk
kllllllllllllk
klrrrrrrrrrrlk
klrmmmmmmmmrlk
klrrrrrrrrrrlk
kllllllllllllk
kkkkkkkkkkkkkk`,
  kite: `
.....k....
....kmk...
...kmmmk..
..kmmmmmk.
.krrrkllk.
..krrkllk.
...krkk...
....kk....
.....k....
......kr..`,
};

export const HABIT_ICONS = ['seatbelt', 'plate', 'backpack', 'tooth', 'book', 'shoe', 'bed', 'heart', 'star'];
export const BUDDIES = ['dog', 'cow', 'chick', 'turtle', 'brainy', 'bowbun', 'sunny', 'bear', 'bunny', 'cat', 'frog', 'fox'];
// Starting names for each buddy. Everyone can rename their own.
export const BUDDY_NAMES = {
  dog: 'Biscuit', cow: 'Moomoo', brainy: 'Pip', bowbun: 'Bonbon', turtle: 'Shelby', sunny: 'Sunny',
  bear: 'Bruno', bunny: 'Hop', cat: 'Miso', frog: 'Ribbit', chick: 'Peep', fox: 'Rusty',
};
export const TOYS = ['ball', 'plant', 'lamp', 'rug', 'kite'];

// The Oops counter icon is still to be picked, so it is one setting away.
export const OOPS_ICONS = {
  cloud: { sprite: 'cloud', label: 'rain cloud', clear: 'rainbow' },
  banana: { sprite: 'banana', label: 'banana peel', clear: 'sparkle' },
  zzz: { sprite: 'zzz', label: 'sleepy Zzz', clear: 'sparkle' },
  paint: { sprite: 'paint', label: 'paint drop', clear: 'sparkle' },
};

const cache = new Map();

function gridToURL(rows, pal = PALETTE) {
  const h = rows.length, w = Math.max(...rows.map(r => r.length));
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.' || ch === ' ' || !pal[ch]) return;
    ctx.fillStyle = pal[ch];
    ctx.fillRect(x, y, 1, 1);
  }));
  return { url: cv.toDataURL(), w, h };
}

export function sprite(name, palOverride) {
  const key = name + (palOverride ? JSON.stringify(palOverride) : '');
  if (!cache.has(key)) {
    const text = ART[name] || ART.star;
    const rows = text.split('\n').filter(r => r.length);
    cache.set(key, gridToURL(rows, palOverride ? { ...PALETTE, ...palOverride } : PALETTE));
  }
  return cache.get(key);
}

export function img(name, size = 32, extra = {}) {
  const s = sprite(name, extra.pal);
  const el = document.createElement('img');
  el.src = s.url;
  el.alt = extra.alt ?? '';
  el.className = 'px ' + (extra.cls || '');
  el.width = Math.round(size * (s.w / Math.max(s.w, s.h)));
  el.height = Math.round(size * (s.h / Math.max(s.w, s.h)));
  el.draggable = false;
  return el;
}

// ---------------------------------------------------------------- the pet

// Mochi is drawn in code: a squishy round body whose shape and extras change
// with the stage (egg, baby, toddler, kid, super) and whose face shows mood.
export function drawPet({ stage = 1, mood = 'ok', level = 0, frame = 0, blink = false }) {
  const W = 32, H = 30;
  const g = Array.from({ length: H }, () => Array(W).fill('.'));
  const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = c; };
  const cx = 15.5;
  if (stage === 0) {
    // Speckled egg, wobbling a little.
    const off = frame % 2 ? 1 : 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const dx = (x - cx - off) / 9, dy = (y - 17) / (y < 17 ? 13 : 10);
      const d = dx * dx + dy * dy;
      if (d <= 1) set(x, y, d > 0.82 ? 'k' : 'c');
    }
    [[12, 12], [18, 9], [20, 18], [11, 21], [16, 16], [14, 25], [21, 23]].forEach(([x, y]) => { set(x + off, y, 'l'); set(x + off + 1, y, 'l'); });
    return gridToURL(g.map(r => r.join('')));
  }
  const sizes = { 1: [10, 8.5], 2: [11, 9], 3: [12, 9.5], 4: [13, 10] };
  const [rx, ry] = sizes[stage] || sizes[3];
  const squish = frame % 2 ? 0.6 : 0;
  const by = H - 2 - ry + squish; // body centre so it sits on the floor
  const body = stage === 4 ? 'y' : 'w';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = (x - cx) / (rx + squish * 0.6), dy = (y - by) / (ry - squish * 0.5);
    const d = dx * dx + dy * dy;
    if (d <= 1) set(x, y, d > 0.78 ? 'k' : body);
  }
  const top = Math.round(by - ry);
  // Ears for kid and up, a sprout for toddlers.
  if (stage >= 3) for (const sx of [-1, 1]) {
    const ex = Math.round(cx + sx * (rx - 4));
    for (let i = 0; i < 3; i++) { set(ex - 1, top - i, 'k'); set(ex + 1, top - i, 'k'); set(ex, top - i, 'p'); }
    set(ex, top - 3, 'k');
  }
  if (stage === 2) { set(15, top - 1, 'E'); set(16, top - 2, 'e'); set(17, top - 2, 'e'); set(14, top - 2, 'e'); set(15, top - 3, 'k'); }
  if (stage === 4) { // little crown
    const y0 = top - 1;
    for (let x = 12; x <= 19; x++) { set(x, y0, 'Y'); set(x, y0 - 1, 'y'); }
    [12, 15, 16, 19].forEach(x => set(x, y0 - 2, 'y'));
    set(15, y0 - 1, 'r'); set(16, y0 - 1, 'r');
  }
  // Face.
  const ey = Math.round(by - 1), ex1 = Math.round(cx - rx * 0.42), ex2 = Math.round(cx + rx * 0.42);
  const eye = (x, right) => {
    if (mood === 'love') { set(x - 1, ey - 1, 'R'); set(x + 1, ey - 1, 'R'); set(x - 1, ey, 'R'); set(x, ey, 'R'); set(x + 1, ey, 'R'); set(x, ey + 1, 'R'); return; }
    if (mood === 'starry') { set(x, ey - 2, 'Y'); set(x - 1, ey - 1, 'Y'); set(x, ey - 1, 'y'); set(x + 1, ey - 1, 'Y'); set(x, ey, 'Y'); return; }
    if (blink || mood === 'sleepy' || (mood === 'wink' && right)) { set(x - 1, ey, 'k'); set(x, ey, 'k'); set(x + 1, ey, 'k'); return; }
    if (mood === 'happy' || mood === 'silly') { set(x - 1, ey, 'k'); set(x, ey - 1, 'k'); set(x + 1, ey, 'k'); return; }
    if (mood === 'surprised') { for (let dy = -2; dy <= 0; dy++) { set(x, ey + dy, 'k'); set(x + 1, ey + dy, 'k'); } set(x, ey - 2, 'w'); return; }
    set(x, ey - 1, 'k'); set(x, ey, 'k'); set(x + 1, ey - 1, 'k'); set(x + 1, ey, 'k');
    set(x, ey - 1, 'w');
  };
  eye(ex1, false); eye(ex2 - 1, true);
  // Blush.
  set(ex1 - 2, ey + 2, 'r'); set(ex1 - 1, ey + 2, 'r'); set(ex2 + 1, ey + 2, 'r'); set(ex2 + 2, ey + 2, 'r');
  // Mouth.
  const my = ey + 3;
  if (mood === 'surprised') { set(15, my, 'k'); set(16, my, 'k'); set(14, my + 1, 'k'); set(15, my + 1, 'R'); set(16, my + 1, 'R'); set(17, my + 1, 'k'); set(15, my + 2, 'k'); set(16, my + 2, 'k'); }
  else if (mood === 'silly') { set(14, my, 'k'); set(15, my, 'k'); set(16, my, 'k'); set(17, my, 'k'); set(16, my + 1, 'R'); set(17, my + 1, 'R'); set(16, my + 2, 'k'); set(17, my + 2, 'k'); }
  else if (mood === 'happy' || mood === 'love' || mood === 'starry' || mood === 'wink') { set(14, my, 'k'); set(15, my + 1, 'R'); set(16, my + 1, 'R'); set(17, my, 'k'); set(15, my, 'k'); set(16, my, 'k'); }
  else if (mood === 'puzzled') { set(15, my + 1, 'k'); set(16, my, 'k'); set(17, my + 1, 'k'); }
  else if (mood === 'sleepy') { set(15, my, 'k'); set(16, my, 'k'); }
  else { set(14, my, 'k'); set(15, my + 1, 'k'); set(16, my + 1, 'k'); set(17, my, 'k'); }
  // Little level-ups: a bow, then a flower, then a star clip.
  if (level >= 1) { const x = Math.round(cx + rx * 0.5), y = top + 2; set(x, y, 'r'); set(x + 1, y + 1, 'R'); set(x + 2, y, 'r'); set(x, y + 2, 'r'); set(x + 2, y + 2, 'r'); }
  if (level >= 3) { const x = Math.round(cx - rx * 0.6), y = top + 2; set(x, y, 'l'); set(x - 1, y + 1, 'l'); set(x + 1, y + 1, 'l'); set(x, y + 2, 'l'); set(x, y + 1, 'y'); }
  if (level >= 6) { set(15, top + 1, 'Y'); set(16, top + 1, 'Y'); set(15, top + 2, 'y'); set(16, top + 2, 'y'); }
  return gridToURL(g.map(r => r.join('')));
}
