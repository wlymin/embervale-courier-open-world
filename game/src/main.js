// Embervale Courier — game state and rules: walk or ride the open valley,
// follow the golden route, make five deliveries, discover eight landmarks.
"use strict";
(() => {
const EV = window.EV;
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const scatter = EV.buildScatter();
const colliders = EV.colliders(scatter);
const market = EV.landmarkById("market");

const state = {
  mode: "title",
  time: 0,
  elapsed: 0,
  scatter,
  cam: { x: market.x - 640, y: market.y - 360 },
  player: {
    x: market.x - 60, y: market.y + 90, angle: -Math.PI / 2,
    phase: 0, moving: false, riding: false
  },
  scooter: { x: market.x + 96, y: market.y + 118, angle: -0.4, speed: 0 },
  villagers: EV.VILLAGERS.map((v, i) => {
    const home = EV.landmarkById(v.home);
    const vx = home.x + (i - 2) * 88, vy = home.y + 118 + (i % 3) * 52;
    return { ...v, x: vx, y: vy, tx: vx, ty: vy,
      phase: i * 1.7, moving: false, wait: 1 + i * 1.1 };
  }),
  questIndex: 0,
  carrying: false,
  target: market,
  coins: 0,
  stamina: 1,
  discovered: new Set(["market"]),
  toast: null,
  prompt: "",
  particles: [],
  clouds: Array.from({ length: 9 }, (_, i) => ({
    x: (i * 613) % 4200, y: (i * 389) % 3000, s: 0.9 + (i % 4) * 0.35
  })),
  birds: Array.from({ length: 7 }, (_, i) => ({
    x: 400 + i * 460, y: 300 + (i % 3) * 260, phase: i * 1.3
  }))
};

const keys = new Set();
let mouseHeld = false;
let mousePos = { x: 640, y: 360 };

function toast(text, seconds) {
  state.toast = { text, until: state.time + (seconds || 4.5) };
}
function burst(x, y, color, n) {
  for (let i = 0; i < (n || 22); i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 40 + Math.random() * 130;
    state.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
      r: 2.5 + Math.random() * 3.5, life: 1, color
    });
  }
}
function currentQuest() {
  return EV.QUESTS[state.questIndex] || null;
}
function refreshTarget() {
  const q = currentQuest();
  state.target = q ? EV.landmarkById(state.carrying ? q.to : q.from) : null;
}
function startGame() {
  if (state.mode !== "title") return;
  state.mode = "play";
  EV.audio.ensure();
  toast("Bram at Ember Market has your first parcel. Follow the gold!", 5);
}
function resetGame() {
  state.mode = "play";
  state.elapsed = 0;
  state.questIndex = 0;
  state.carrying = false;
  state.coins = 0;
  state.stamina = 1;
  state.discovered = new Set(["market"]);
  state.player.x = market.x - 60;
  state.player.y = market.y + 90;
  state.player.riding = false;
  state.scooter.x = market.x + 96;
  state.scooter.y = market.y + 118;
  state.scooter.speed = 0;
  refreshTarget();
  toast("A new dawn over Embervale. First parcel: Ember Market.", 5);
}

// ---- input ------------------------------------------------------------------
window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
  keys.add(k);
  if (k === "enter" || k === " ") startGame();
  if (k === "m" && (state.mode === "play" || state.mode === "map")) {
    state.mode = state.mode === "map" ? "play" : "map";
  }
  if (k === "p" && (state.mode === "play" || state.mode === "pause")) {
    state.mode = state.mode === "pause" ? "play" : "pause";
  }
  if (k === "n") toast("Sound " + (EV.audio.toggle() ? "on" : "off"), 2);
  if (k === "r" && state.mode === "win") resetGame();
  if (k === "e" && state.mode === "play") interact();
});
window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener("mousedown", (e) => {
  const rect = canvas.getBoundingClientRect();
  mousePos = {
    x: (e.clientX - rect.left) * (EV.VIEW_W / rect.width),
    y: (e.clientY - rect.top) * (EV.VIEW_H / rect.height)
  };
  mouseHeld = true;
  startGame();
});
window.addEventListener("mouseup", () => { mouseHeld = false; });
canvas.addEventListener("mousemove", (e) => {
  const rect = canvas.getBoundingClientRect();
  mousePos = {
    x: (e.clientX - rect.left) * (EV.VIEW_W / rect.width),
    y: (e.clientY - rect.top) * (EV.VIEW_H / rect.height)
  };
});

// ---- interaction: parcels, people, scooter -----------------------------------
function interact() {
  const p = state.player;
  const q = currentQuest();
  if (!p.riding && Math.hypot(state.scooter.x - p.x, state.scooter.y - p.y) < 78) {
    p.riding = true;
    p.x = state.scooter.x;
    p.y = state.scooter.y;
    EV.audio.mount();
    toast("On the scooter! WASD to ride, E to hop off.", 3.5);
    return;
  }
  if (p.riding) {
    p.riding = false;
    p.x += 44;
    state.scooter.speed = 0;
    toast("Parked. The valley is lovely on foot too.", 3);
    return;
  }
  if (q && state.target && Math.hypot(state.target.x - p.x, state.target.y - p.y) < 150) {
    advanceQuest();
    return;
  }
  const v = state.villagers.find((w) => Math.hypot(w.x - p.x, w.y - p.y) < 84);
  if (v) {
    EV.audio.talk();
    toast(v.name + ": “" + v.say + "”", 4.5);
  }
}

function advanceQuest() {
  const q = currentQuest();
  if (!q) return;
  if (!state.carrying) {
    state.carrying = true;
    EV.audio.pickup();
    burst(state.player.x, state.player.y - 50, "#ffd65a", 20);
    toast(q.giver + ": “" + q.line + "”", 6);
  } else {
    state.carrying = false;
    state.coins += q.reward;
    state.questIndex += 1;
    EV.audio.deliver();
    burst(state.player.x, state.player.y - 60, "#8fd16b", 34);
    burst(state.player.x, state.player.y - 60, "#ffd65a", 22);
    const next = currentQuest();
    if (next) {
      toast("Delivered! +" + q.reward + " coins. Next: pick up at " +
        EV.landmarkById(next.from).name + ".", 6);
    } else {
      state.mode = "win";
      EV.audio.win();
      toast("Every parcel home before dusk. Embervale is yours!", 8);
    }
  }
  refreshTarget();
}

// ---- movement -----------------------------------------------------------------
function blocked(x, y) {
  if (x < 46 || y < 46 || x > EV.WORLD_W - 46 || y > EV.WORLD_H - 46) return true;
  if (EV.inRiver(x, y) || EV.inLake(x, y)) return true;
  for (const c of colliders) {
    const dx = c.x - x, dy = c.y - y;
    if (dx * dx + dy * dy < c.r * c.r) return true;
  }
  return false;
}
function moveActor(actor, dx, dy) {
  if (!blocked(actor.x + dx, actor.y)) actor.x += dx;
  if (!blocked(actor.x, actor.y + dy)) actor.y += dy;
}

function updatePlayer(dt) {
  const p = state.player;
  let ix = 0, iy = 0;
  if (keys.has("a") || keys.has("arrowleft")) ix -= 1;
  if (keys.has("d") || keys.has("arrowright")) ix += 1;
  if (keys.has("w") || keys.has("arrowup")) iy -= 1;
  if (keys.has("s") || keys.has("arrowdown")) iy += 1;
  if (mouseHeld && state.mode === "play") {
    const wx = state.cam.x + mousePos.x, wy = state.cam.y + mousePos.y;
    const dx = wx - p.x, dy = wy - p.y;
    if (Math.hypot(dx, dy) > 34) { ix = dx; iy = dy; }
  }
  const len = Math.hypot(ix, iy);
  p.moving = len > 0;
  if (p.riding) {
    const s = state.scooter;
    if (len > 0) {
      const want = Math.atan2(iy, ix);
      let turn = want - s.angle;
      while (turn > Math.PI) turn -= Math.PI * 2;
      while (turn < -Math.PI) turn += Math.PI * 2;
      s.angle += Math.max(-3.4 * dt, Math.min(3.4 * dt, turn));
      s.speed = Math.min(560, s.speed + 520 * dt);
    } else {
      s.speed = Math.max(0, s.speed - 460 * dt);
    }
    const vx = Math.cos(s.angle) * s.speed * dt;
    const vy = Math.sin(s.angle) * s.speed * dt;
    const ox = s.x, oy = s.y;
    moveActor(s, vx, vy);
    if (Math.hypot(s.x - ox, s.y - oy) < Math.hypot(vx, vy) * 0.35 && s.speed > 120) {
      s.speed *= 0.45;
      burst(s.x, s.y - 10, "#e8dcc0", 8);
    }
    p.x = s.x;
    p.y = s.y;
    p.angle = s.angle;
    if (s.speed > 240 && Math.random() < 0.5) {
      state.particles.push({
        x: s.x - Math.cos(s.angle) * 44, y: s.y - Math.sin(s.angle) * 44 + 8,
        vx: -Math.cos(s.angle) * 40, vy: -24, r: 4, life: 0.7, color: "#e8dcc0"
      });
    }
  } else if (len > 0) {
    const sprint = (keys.has("shift")) && state.stamina > 0.02;
    const speed = sprint ? 330 : 205;
    if (sprint) state.stamina = Math.max(0, state.stamina - dt * 0.32);
    p.angle = Math.atan2(iy, ix);
    moveActor(p, (ix / len) * speed * dt, (iy / len) * speed * dt);
    p.phase += dt * (sprint ? 13 : 9.5);
  }
  if (!keys.has("shift")) state.stamina = Math.min(1, state.stamina + dt * 0.22);
}

function updateVillagers(dt) {
  for (const v of state.villagers) {
    const home = EV.landmarkById(v.home);
    v.wait -= dt;
    const dx = v.tx - v.x, dy = v.ty - v.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 12) {
      v.moving = false;
      if (v.wait <= 0) {
        v.wait = 1.6 + Math.random() * 2.6;
        v.tx = home.x + (Math.random() - 0.5) * 330;
        v.ty = home.y + 40 + (Math.random() - 0.5) * 240;
      }
    } else {
      v.moving = true;
      v.phase += dt * 8;
      v.x += (dx / dist) * 62 * dt;
      v.y += (dy / dist) * 62 * dt;
    }
  }
}

function updateDiscovery() {
  for (const lm of EV.LANDMARKS) {
    if (!state.discovered.has(lm.id) &&
        Math.hypot(lm.x - state.player.x, lm.y - state.player.y) < 240) {
      state.discovered.add(lm.id);
      state.coins += 10;
      EV.audio.discover();
      burst(state.player.x, state.player.y - 70, "#b48ce8", 26);
      toast("Discovered " + lm.name + "! +10 coins. " + lm.blurb, 5.5);
    }
  }
}

function updatePrompt() {
  const p = state.player;
  state.prompt = "";
  if (state.mode !== "play") return;
  if (p.riding) { state.prompt = "E — hop off the scooter"; return; }
  if (Math.hypot(state.scooter.x - p.x, state.scooter.y - p.y) < 78) {
    state.prompt = "E — ride the scooter across the valley";
    return;
  }
  const q = currentQuest();
  if (q && state.target && Math.hypot(state.target.x - p.x, state.target.y - p.y) < 150) {
    state.prompt = state.carrying
      ? "E — deliver " + q.item
      : "E — pick up " + q.item;
    return;
  }
  const v = state.villagers.find((w) => Math.hypot(w.x - p.x, w.y - p.y) < 84);
  if (v) state.prompt = "E — talk to " + v.name;
}

// ---- screenshot staging (real renders of real states) --------------------------
function stageShot(name) {
  const p = state.player;
  if (name === "title") {
    state.mode = "title";
    p.x = market.x - 60; p.y = market.y + 90;
  } else if (name === "drive") {
    state.mode = "play";
    state.questIndex = 1;
    state.carrying = true;
    state.coins = 40;
    state.elapsed = 96;
    state.discovered = new Set(["market", "windmill", "chapel"]);
    p.riding = true;
    state.scooter.x = 2265; state.scooter.y = 1015;
    state.scooter.angle = -0.38; state.scooter.speed = 445;
    p.x = state.scooter.x; p.y = state.scooter.y; p.angle = -0.38;
    toast("Marta: “Gullwatch goes dark without this oil. Ride east!”", 99);
  } else if (name === "market") {
    state.mode = "play";
    state.questIndex = 0;
    state.carrying = false;
    state.coins = 10;
    state.elapsed = 24;
    p.x = market.x - 24; p.y = market.y + 96;
    toast("Bram: “Peppers first, gossip later, courier.”", 99);
  } else if (name === "map") {
    state.mode = "map";
    state.questIndex = 2;
    state.carrying = true;
    state.coins = 95;
    state.elapsed = 238;
    state.discovered = new Set(["market", "windmill", "lighthouse", "chapel", "falls"]);
    p.x = 2050; p.y = 1280;
  }
  refreshTarget();
  state.cam.x = Math.max(0, Math.min(EV.WORLD_W - EV.VIEW_W, p.x - EV.VIEW_W / 2));
  state.cam.y = Math.max(0, Math.min(EV.WORLD_H - EV.VIEW_H, p.y - EV.VIEW_H / 2));
  updatePrompt();
}
const shot = new URLSearchParams(window.location.search).get("shot");
if (shot) stageShot(shot);
refreshTarget();

// ---- main loop ------------------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.time += dt;
  if (state.mode === "play") {
    if (!shot) {
      state.elapsed += dt;
      updatePlayer(dt);
    }
    updateVillagers(dt);
    updateDiscovery();
    updatePrompt();
    EV.audio.breeze(dt);
  } else if (state.mode === "title") {
    updateVillagers(dt);
    // Slow pan across the valley behind the title.
    const cx = market.x + Math.sin(state.time * 0.07) * 520;
    const cy = market.y - 160 + Math.cos(state.time * 0.05) * 240;
    state.cam.x += (cx - EV.VIEW_W / 2 - state.cam.x) * dt * 0.8;
    state.cam.y += (cy - EV.VIEW_H / 2 - state.cam.y) * dt * 0.8;
  }
  if (state.mode === "play" || state.mode === "map" || state.mode === "win") {
    const tx = Math.max(0, Math.min(EV.WORLD_W - EV.VIEW_W,
      state.player.x - EV.VIEW_W / 2 + Math.cos(state.player.angle) * 70));
    const ty = Math.max(0, Math.min(EV.WORLD_H - EV.VIEW_H,
      state.player.y - EV.VIEW_H / 2 + Math.sin(state.player.angle) * 46));
    state.cam.x += (tx - state.cam.x) * Math.min(1, dt * 5);
    state.cam.y += (ty - state.cam.y) * Math.min(1, dt * 5);
  }
  for (const c of state.clouds) {
    c.x += dt * 14;
    if (c.x > 4600) c.x = -300;
  }
  for (const b of state.birds) {
    b.x += dt * 56;
    b.y += Math.sin(state.time * 1.4 + b.phase) * dt * 16;
    if (b.x > EV.WORLD_W + 120) b.x = -120;
  }
  state.particles = state.particles.filter((p) => {
    p.life -= dt * 1.15;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 190 * dt;
    return p.life > 0;
  });
  EV.drawScene(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

})();
