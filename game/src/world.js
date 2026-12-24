// Embervale Courier — world data: one hand-laid open valley you can cross
// on foot or by scooter, with landmarks, roads, a river and a quest route.
"use strict";
const EV = window.EV || (window.EV = {});

EV.WORLD_W = 3600;
EV.WORLD_H = 2600;

// Deterministic scatter so every visit (and every screenshot) sees the same vale.
EV.makeRng = function makeRng(seed) {
  let s = seed >>> 0;
  return function next() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

// Landmarks pull the eye across the map; each is a quest stop or a discovery.
EV.LANDMARKS = [
  { id: "market", name: "Ember Market", x: 1500, y: 1400, kind: "town",
    blurb: "Lantern stalls and the courier board." },
  { id: "windmill", name: "Windmill Hill", x: 560, y: 520, kind: "windmill",
    blurb: "Old Marta grinds dawn wheat here." },
  { id: "lighthouse", name: "Gullwatch Lighthouse", x: 3220, y: 430, kind: "lighthouse",
    blurb: "Its beam sweeps the whole vale at dusk." },
  { id: "observatory", name: "Starfall Observatory", x: 900, y: 2180, kind: "observatory",
    blurb: "A brass dome that tracks falling stars." },
  { id: "harbor", name: "Lantern Harbor", x: 3150, y: 1850, kind: "harbor",
    blurb: "Fishing boats leave before first light." },
  { id: "chapel", name: "Pine Chapel", x: 2150, y: 760, kind: "chapel",
    blurb: "A quiet bell among tall pines." },
  { id: "falls", name: "Mistral Falls", x: 2620, y: 1180, kind: "falls",
    blurb: "The river throws itself off the cliff." },
  { id: "ruins", name: "Sunken Ruins", x: 420, y: 1650, kind: "ruins",
    blurb: "Broken arches older than the vale." }
];

EV.landmarkById = function landmarkById(id) {
  return EV.LANDMARKS.find((l) => l.id === id);
};

// Roads: polylines the route line follows and the scooter loves.
EV.ROADS = [
  [[1500, 1400], [1100, 1050], [760, 760], [560, 520]],
  [[1500, 1400], [1950, 1150], [2400, 980], [2900, 700], [3220, 430]],
  [[1500, 1400], [1250, 1800], [900, 2180]],
  [[1500, 1400], [2050, 1550], [2620, 1680], [3150, 1850]],
  [[1950, 1150], [2150, 760]],
  [[2400, 980], [2620, 1180], [2620, 1680]],
  [[900, 2180], [560, 1950], [420, 1650]],
  [[1500, 1400], [1500, 900], [2150, 760]]
];

// The river runs north-south; one stone bridge carries the harbor road over it.
EV.riverX = function riverX(y) {
  return 2450 + Math.sin(y * 0.0016) * 190 + Math.sin(y * 0.0042) * 55;
};
EV.BRIDGE_Y = 1620;
EV.onBridge = function onBridge(x, y) {
  return Math.abs(y - EV.BRIDGE_Y) < 46 && Math.abs(x - EV.riverX(y)) < 150;
};
EV.inRiver = function inRiver(x, y) {
  return Math.abs(x - EV.riverX(y)) < 62 && !EV.onBridge(x, y);
};
EV.inLake = function inLake(x, y) {
  const dx = (x - 3050) / 430, dy = (y - 2350) / 240;
  return dx * dx + dy * dy < 1;
};

// Quest chain: five deliveries that walk you across the whole valley.
EV.QUESTS = [
  { from: "market", to: "windmill", item: "a sack of ember peppers",
    giver: "Bram the grocer", reward: 30,
    line: "Marta at Windmill Hill is waiting on these peppers." },
  { from: "windmill", to: "lighthouse", item: "a tin of lamp oil",
    giver: "Marta the miller", reward: 45,
    line: "Gullwatch goes dark without this oil. Ride east!" },
  { from: "lighthouse", to: "observatory", item: "a chart of last night's stars",
    giver: "Keeper Ivo", reward: 55,
    line: "The observatory plots by my charts. South-west, courier." },
  { from: "observatory", to: "harbor", item: "a brass tide-clock",
    giver: "Astronomer Sella", reward: 60,
    line: "Lantern Harbor sails by this clock. Mind the bridge." },
  { from: "harbor", to: "market", item: "a crate of smoked trout",
    giver: "Captain Rue", reward: 70,
    line: "Back to Ember Market before the stalls close!" }
];

// Villagers wander the market and the roads; talk to them for vale gossip.
EV.VILLAGERS = [
  { name: "Bram", home: "market", color: "#b5533c", say: "Peppers first, gossip later, courier." },
  { name: "Pell", home: "market", color: "#3c6eb5", say: "The scooter by the stalls is yours. E to ride!" },
  { name: "Odile", home: "market", color: "#7a4fa3", say: "Press M — my map marks every landmark." },
  { name: "Fenn", home: "chapel", color: "#4f7a4a", say: "The chapel bell rings when a star falls." },
  { name: "Rue", home: "harbor", color: "#c98a2d", say: "Trout smoke best at Lantern Harbor." },
  { name: "Sella", home: "observatory", color: "#33526e", say: "Three falling stars last night. Three!" }
];

// Scattered nature, generated once from the seed.
EV.buildScatter = function buildScatter() {
  const rng = EV.makeRng(20261224);
  const trees = [], rocks = [], flowers = [], tufts = [], houses = [];
  const clearOf = (x, y, r) => EV.LANDMARKS.every((l) =>
    Math.hypot(l.x - x, l.y - y) > r) && !EV.inRiver(x, y) && !EV.inLake(x, y);
  for (let i = 0; i < 520; i++) {
    const x = 60 + rng() * (EV.WORLD_W - 120);
    const y = 60 + rng() * (EV.WORLD_H - 120);
    if (clearOf(x, y, 150)) trees.push({ x, y, s: 0.75 + rng() * 0.8, pine: rng() < 0.45 });
  }
  for (let i = 0; i < 130; i++) {
    const x = 60 + rng() * (EV.WORLD_W - 120);
    const y = 60 + rng() * (EV.WORLD_H - 120);
    if (clearOf(x, y, 110)) rocks.push({ x, y, s: 0.6 + rng() * 1.1, a: rng() * 6.28 });
  }
  for (let i = 0; i < 700; i++) {
    flowers.push({ x: rng() * EV.WORLD_W, y: rng() * EV.WORLD_H,
      c: ["#f2d16b", "#e88ca0", "#ffffff", "#b48ce8"][i % 4] });
  }
  for (let i = 0; i < 900; i++) {
    tufts.push({ x: rng() * EV.WORLD_W, y: rng() * EV.WORLD_H, s: 0.6 + rng() });
  }
  // Market houses ring the plaza; a few farmsteads dot the roads.
  const m = EV.landmarkById("market");
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.3;
    houses.push({ x: m.x + Math.cos(a) * 230, y: m.y + Math.sin(a) * 190,
      w: 92, h: 74, roof: ["#a44a35", "#8c5a2b", "#6e4a7a", "#3f6e6a"][i % 4] });
  }
  houses.push({ x: 700, y: 640, w: 84, h: 68, roof: "#a44a35" });
  houses.push({ x: 3010, y: 1980, w: 84, h: 68, roof: "#3f6e6a" });
  houses.push({ x: 1010, y: 2050, w: 84, h: 68, roof: "#8c5a2b" });
  return { trees, rocks, flowers, tufts, houses };
};

// Solid things the courier cannot walk through.
EV.colliders = function colliders(scatter) {
  const list = [];
  for (const t of scatter.trees) list.push({ x: t.x, y: t.y, r: 13 * t.s });
  for (const r of scatter.rocks) list.push({ x: r.x, y: r.y, r: 16 * r.s });
  for (const h of scatter.houses) list.push({ x: h.x, y: h.y, r: 52 });
  for (const l of EV.LANDMARKS) {
    if (l.kind !== "town" && l.kind !== "falls") list.push({ x: l.x, y: l.y, r: 44 });
  }
  return list;
};
