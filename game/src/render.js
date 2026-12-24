// Embervale Courier — all drawing: terrain, landmarks, courier, scooter,
// route line, minimap, full map, HUD and title/win screens. Canvas 2D only.
"use strict";
const EVR = window.EV || (window.EV = {});

EVR.VIEW_W = 1280;
EVR.VIEW_H = 720;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function panel(ctx, x, y, w, h) {
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = "rgba(24, 38, 32, 0.82)";
  ctx.fill();
  ctx.strokeStyle = "rgba(242, 209, 107, 0.85)";
  ctx.lineWidth = 2;
  ctx.stroke();
}
function label(ctx, text, x, y, size, color, align) {
  ctx.font = "bold " + size + "px Georgia, serif";
  ctx.textAlign = align || "center";
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(20, 32, 26, 0.75)";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color || "#fff7e0";
  ctx.fillText(text, x, y);
}

// ---- terrain -------------------------------------------------------------
EVR.drawTerrain = function drawTerrain(ctx, st) {
  const cam = st.cam;
  const grad = ctx.createLinearGradient(0, 0, 0, EVR.VIEW_H);
  grad.addColorStop(0, "#8fbc67");
  grad.addColorStop(1, "#6f9e52");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, EVR.VIEW_W, EVR.VIEW_H);

  // Mown meadow patches, fixed to world tiles so they scroll with the land.
  const tile = 240;
  const x0 = Math.floor(cam.x / tile), y0 = Math.floor(cam.y / tile);
  for (let tx = x0; tx < x0 + 7; tx++) {
    for (let ty = y0; ty < y0 + 5; ty++) {
      if ((tx * 7 + ty * 13) % 3 === 0) {
        ctx.fillStyle = "rgba(255, 246, 190, 0.10)";
        ctx.fillRect(tx * tile - cam.x, ty * tile - cam.y, tile, tile);
      }
      if ((tx * 5 + ty * 11) % 4 === 0) {
        ctx.fillStyle = "rgba(46, 92, 52, 0.12)";
        ctx.beginPath();
        ctx.ellipse(tx * tile - cam.x + 120, ty * tile - cam.y + 120, 130, 80, 0.4, 0, 6.29);
        ctx.fill();
      }
    }
  }

  // Sandy shore + lake in the south-east.
  ctx.fillStyle = "#e6d29a";
  ctx.beginPath();
  ctx.ellipse(3050 - cam.x, 2350 - cam.y, 470, 275, 0, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = "#4d96c4";
  ctx.beginPath();
  ctx.ellipse(3050 - cam.x, 2350 - cam.y, 430, 240, 0, 0, 6.29);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) {
    const wy = 2220 + i * 62 - cam.y;
    ctx.beginPath();
    ctx.moveTo(2780 - cam.x + (i % 2) * 90, wy);
    ctx.quadraticCurveTo(3050 - cam.x, wy - 16, 3320 - cam.x - (i % 2) * 90, wy);
    ctx.stroke();
  }

  // River: a wavy blue ribbon with pale banks.
  for (const [width, color] of [[150, "#e6d29a"], [124, "#4d96c4"], [84, "#62a9d6"]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let y = -80; y <= EVR.WORLD_H + 80; y += 60) {
      const px = EVR.riverX(y) - cam.x, py = y - cam.y;
      if (y === -80) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  // Stone bridge where the harbor road crosses.
  const bx = EVR.riverX(EVR.BRIDGE_Y) - cam.x, by = EVR.BRIDGE_Y - cam.y;
  ctx.fillStyle = "#9a8f7d";
  rr(ctx, bx - 150, by - 46, 300, 92, 18);
  ctx.fill();
  ctx.strokeStyle = "#6e6353";
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = "rgba(110,99,83,0.6)";
  ctx.lineWidth = 3;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(bx + i * 56, by - 46);
    ctx.lineTo(bx + i * 56, by + 46);
    ctx.stroke();
  }
  label(ctx, "Stone Bridge", bx, by - 62, 20, "#fff7e0");

  // Roads: packed earth with a lighter centre.
  for (const road of EVR.ROADS) {
    for (const [width, color] of [[46, "#c9a86a"], [34, "#dcbf85"]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.beginPath();
      road.forEach(([x, y], i) => {
        if (i === 0) ctx.moveTo(x - cam.x, y - cam.y);
        else ctx.lineTo(x - cam.x, y - cam.y);
      });
      ctx.stroke();
    }
  }

  // Market plaza.
  const m = EVR.landmarkById("market");
  ctx.fillStyle = "#d9c08a";
  ctx.beginPath();
  ctx.ellipse(m.x - cam.x, m.y - cam.y, 200, 160, 0, 0, 6.29);
  ctx.fill();
  ctx.strokeStyle = "#b99c5e";
  ctx.lineWidth = 6;
  ctx.stroke();

  // Grass tufts and flowers.
  ctx.strokeStyle = "rgba(52, 110, 58, 0.8)";
  ctx.lineWidth = 2;
  for (const t of st.scatter.tufts) {
    const sx = t.x - cam.x, sy = t.y - cam.y;
    if (sx < -20 || sy < -20 || sx > EVR.VIEW_W + 20 || sy > EVR.VIEW_H + 20) continue;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx - 4 * t.s, sy - 10 * t.s);
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + 4 * t.s, sy - 11 * t.s);
    ctx.stroke();
  }
  for (const f of st.scatter.flowers) {
    const sx = f.x - cam.x, sy = f.y - cam.y;
    if (sx < -10 || sy < -10 || sx > EVR.VIEW_W + 10 || sy > EVR.VIEW_H + 10) continue;
    ctx.fillStyle = f.c;
    ctx.beginPath();
    ctx.arc(sx, sy, 3.4, 0, 6.29);
    ctx.fill();
  }
};

// ---- buildings & landmarks ----------------------------------------------
function drawHouse(ctx, h, cam) {
  const x = h.x - cam.x, y = h.y - cam.y;
  if (x < -140 || y < -140 || x > EVR.VIEW_W + 140 || y > EVR.VIEW_H + 140) return;
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.beginPath();
  ctx.ellipse(x, y + h.h / 2 + 8, h.w * 0.62, 16, 0, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = "#f3e5c3";
  rr(ctx, x - h.w / 2, y - h.h / 2, h.w, h.h, 6);
  ctx.fill();
  ctx.fillStyle = h.roof;
  ctx.beginPath();
  ctx.moveTo(x - h.w / 2 - 10, y - h.h / 2 + 6);
  ctx.lineTo(x, y - h.h / 2 - 40);
  ctx.lineTo(x + h.w / 2 + 10, y - h.h / 2 + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#6e4a2b";
  rr(ctx, x - 11, y + 2, 22, 34, 4);
  ctx.fill();
  ctx.fillStyle = "#ffe9a3";
  rr(ctx, x - h.w / 2 + 12, y - 12, 16, 16, 3);
  ctx.fill();
  rr(ctx, x + h.w / 2 - 28, y - 12, 16, 16, 3);
  ctx.fill();
}

EVR.drawLandmark = function drawLandmark(ctx, lm, st) {
  const x = lm.x - st.cam.x, y = lm.y - st.cam.y;
  if (x < -320 || y < -360 || x > EVR.VIEW_W + 320 || y > EVR.VIEW_H + 320) return;
  const t = st.time;
  ctx.fillStyle = "rgba(0,0,0,0.20)";
  ctx.beginPath();
  ctx.ellipse(x, y + 46, 78, 18, 0, 0, 6.29);
  ctx.fill();

  if (lm.kind === "windmill") {
    ctx.fillStyle = "#e8dcc0";
    ctx.beginPath();
    ctx.moveTo(x - 42, y + 46); ctx.lineTo(x - 24, y - 92);
    ctx.lineTo(x + 24, y - 92); ctx.lineTo(x + 42, y + 46);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#a44a35";
    ctx.beginPath();
    ctx.moveTo(x - 34, y - 88); ctx.lineTo(x, y - 132); ctx.lineTo(x + 34, y - 88);
    ctx.closePath(); ctx.fill();
    ctx.save();
    ctx.translate(x, y - 96);
    ctx.rotate(t * 0.55);
    ctx.fillStyle = "#f7efda";
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      rr(ctx, -7, -104, 14, 100, 6);
      ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = "#6e4a2b";
    ctx.beginPath(); ctx.arc(x, y - 96, 10, 0, 6.29); ctx.fill();
  } else if (lm.kind === "lighthouse") {
    // Sweeping beam first, so it washes over the vale.
    const a = Math.sin(t * 0.45) * 0.9 + 2.6;
    const beam = ctx.createLinearGradient(x, y - 150, x + Math.cos(a) * 560, y - 150 + Math.sin(a) * 560);
    beam.addColorStop(0, "rgba(255, 240, 170, 0.5)");
    beam.addColorStop(1, "rgba(255, 240, 170, 0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(x, y - 150);
    ctx.lineTo(x + Math.cos(a - 0.13) * 560, y - 150 + Math.sin(a - 0.13) * 560);
    ctx.lineTo(x + Math.cos(a + 0.13) * 560, y - 150 + Math.sin(a + 0.13) * 560);
    ctx.closePath(); ctx.fill();
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? "#c94f3d" : "#f7efda";
      const w = 58 - i * 6;
      rr(ctx, x - w / 2, y + 44 - (i + 1) * 42, w, 42, 4);
      ctx.fill();
    }
    ctx.fillStyle = "#33414e";
    rr(ctx, x - 24, y - 196, 48, 34, 6); ctx.fill();
    ctx.fillStyle = "#ffe98a";
    ctx.beginPath(); ctx.arc(x, y - 179, 13, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#c94f3d";
    ctx.beginPath();
    ctx.moveTo(x - 30, y - 196); ctx.lineTo(x, y - 232); ctx.lineTo(x + 30, y - 196);
    ctx.closePath(); ctx.fill();
  } else if (lm.kind === "observatory") {
    ctx.fillStyle = "#cfd6dd";
    rr(ctx, x - 56, y - 30, 112, 78, 8); ctx.fill();
    ctx.fillStyle = "#8fa5b5";
    ctx.beginPath(); ctx.arc(x, y - 30, 58, Math.PI, 0); ctx.fill();
    ctx.save();
    ctx.translate(x + 6, y - 74);
    ctx.rotate(-0.62);
    ctx.fillStyle = "#b5893c";
    rr(ctx, -9, -96, 18, 104, 8); ctx.fill();
    ctx.fillStyle = "#33414e";
    rr(ctx, -13, -108, 26, 18, 5); ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#ffe9a3";
    rr(ctx, x - 34, y + 2, 18, 24, 4); ctx.fill();
    rr(ctx, x + 16, y + 2, 18, 24, 4); ctx.fill();
  } else if (lm.kind === "harbor") {
    ctx.fillStyle = "#8a6a44";
    rr(ctx, x - 110, y + 18, 220, 26, 6); ctx.fill();
    for (let i = -3; i <= 3; i++) {
      ctx.fillStyle = "#6e5436";
      rr(ctx, x + i * 32 - 5, y + 40, 10, 30, 3); ctx.fill();
    }
    for (const [bx, sail] of [[-72, "#f7efda"], [8, "#e88ca0"], [82, "#9fd0e8"]]) {
      const bob = Math.sin(t * 1.6 + bx) * 4;
      ctx.fillStyle = "#7a4a2b";
      ctx.beginPath();
      ctx.moveTo(x + bx - 34, y + 74 + bob);
      ctx.lineTo(x + bx + 34, y + 74 + bob);
      ctx.lineTo(x + bx + 20, y + 96 + bob);
      ctx.lineTo(x + bx - 20, y + 96 + bob);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#5b4028";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x + bx, y + 74 + bob);
      ctx.lineTo(x + bx, y - 6 + bob);
      ctx.stroke();
      ctx.fillStyle = sail;
      ctx.beginPath();
      ctx.moveTo(x + bx + 3, y + 2 + bob);
      ctx.lineTo(x + bx + 3, y + 66 + bob);
      ctx.lineTo(x + bx + 34, y + 66 + bob);
      ctx.closePath(); ctx.fill();
    }
  } else if (lm.kind === "chapel") {
    ctx.fillStyle = "#efe6d2";
    rr(ctx, x - 48, y - 44, 96, 92, 6); ctx.fill();
    ctx.fillStyle = "#5b6e8c";
    ctx.beginPath();
    ctx.moveTo(x - 58, y - 40); ctx.lineTo(x, y - 96); ctx.lineTo(x + 58, y - 40);
    ctx.closePath(); ctx.fill();
    rr(ctx, x - 15, y - 140, 30, 58, 4); ctx.fill();
    ctx.strokeStyle = "#f2d16b";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, y - 176); ctx.lineTo(x, y - 140);
    ctx.moveTo(x - 13, y - 162); ctx.lineTo(x + 13, y - 162);
    ctx.stroke();
    ctx.fillStyle = "#ffe9a3";
    ctx.beginPath(); ctx.arc(x, y - 18, 15, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#6e4a2b";
    rr(ctx, x - 12, y + 8, 24, 40, 10); ctx.fill();
  } else if (lm.kind === "falls") {
    ctx.fillStyle = "#8d99a6";
    ctx.beginPath();
    ctx.moveTo(x - 90, y + 60); ctx.lineTo(x - 60, y - 90);
    ctx.lineTo(x + 60, y - 90); ctx.lineTo(x + 90, y + 60);
    ctx.closePath(); ctx.fill();
    const flow = ctx.createLinearGradient(0, y - 90, 0, y + 70);
    flow.addColorStop(0, "#bfe4f7");
    flow.addColorStop(1, "#4d96c4");
    ctx.fillStyle = flow;
    rr(ctx, x - 26, y - 92, 52, 158, 16); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineWidth = 4;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 15, y - 80 + ((t * 90 + i * 40) % 60));
      ctx.lineTo(x + i * 15, y - 30 + ((t * 90 + i * 40) % 60));
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.beginPath(); ctx.ellipse(x, y + 72, 66, 16, 0, 0, 6.29); ctx.fill();
  } else if (lm.kind === "ruins") {
    ctx.fillStyle = "#b8b0a0";
    for (const dx of [-70, -24, 24, 70]) {
      rr(ctx, x + dx - 11, y - 78 + Math.abs(dx) * 0.24, 22, 126 - Math.abs(dx) * 0.24, 4);
      ctx.fill();
    }
    rr(ctx, x - 92, y - 102, 184, 22, 5); ctx.fill();
    ctx.fillStyle = "#9c9484";
    rr(ctx, x - 40, y + 26, 52, 20, 4); ctx.fill();
    rr(ctx, x + 30, y + 34, 38, 15, 4); ctx.fill();
  } else if (lm.kind === "town") {
    // Market stalls with striped awnings around a lantern post.
    for (const [dx, dy, c] of [[-120, -70, "#c94f3d"], [120, -70, "#3f6e6a"],
                               [-130, 66, "#b5893c"], [130, 66, "#7a4fa3"]]) {
      ctx.fillStyle = "#8a6a44";
      rr(ctx, x + dx - 42, y + dy, 84, 40, 5); ctx.fill();
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i % 2 ? "#f7efda" : c;
        ctx.beginPath();
        ctx.moveTo(x + dx - 50 + i * 25, y + dy + 2);
        ctx.lineTo(x + dx - 38 + i * 25, y + dy - 30);
        ctx.lineTo(x + dx - 13 + i * 25, y + dy - 30);
        ctx.lineTo(x + dx - 25 + i * 25, y + dy + 2);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = "#e8a13c";
      ctx.beginPath(); ctx.arc(x + dx - 18, y + dy + 20, 8, 0, 6.29); ctx.fill();
      ctx.fillStyle = "#c94f3d";
      ctx.beginPath(); ctx.arc(x + dx + 6, y + dy + 20, 8, 0, 6.29); ctx.fill();
      ctx.fillStyle = "#7ab648";
      ctx.beginPath(); ctx.arc(x + dx + 28, y + dy + 20, 8, 0, 6.29); ctx.fill();
    }
    ctx.strokeStyle = "#4a3a28";
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x, y + 30); ctx.lineTo(x, y - 84); ctx.stroke();
    ctx.fillStyle = "#ffd76e";
    ctx.beginPath(); ctx.arc(x, y - 96, 15, 0, 6.29); ctx.fill();
    ctx.strokeStyle = "#4a3a28";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y - 96, 17, 0, 6.29); ctx.stroke();
  }
  label(ctx, lm.name, x, y + 86, 23, "#fff7e0");
};

// ---- nature & characters --------------------------------------------------
EVR.drawNature = function drawNature(ctx, st, layer) {
  for (const r of st.scatter.rocks) {
    if (layer === "front") break;
    const x = r.x - st.cam.x, y = r.y - st.cam.y;
    if (x < -60 || y < -60 || x > EVR.VIEW_W + 60 || y > EVR.VIEW_H + 60) continue;
    ctx.fillStyle = "#98a0a8";
    ctx.beginPath();
    ctx.ellipse(x, y, 20 * r.s, 14 * r.s, r.a, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = "#b9c1c9";
    ctx.beginPath();
    ctx.ellipse(x - 5 * r.s, y - 5 * r.s, 11 * r.s, 7 * r.s, r.a, 0, 6.29);
    ctx.fill();
  }
  const sorted = st.scatter.trees.slice().sort((a, b) => a.y - b.y);
  for (const t of sorted) {
    // Canopies south of the courier overlap him; northern ones stay behind.
    if (layer === "back" && t.y > st.player.y + 26) continue;
    if (layer === "front" && t.y <= st.player.y + 26) continue;
    const x = t.x - st.cam.x, y = t.y - st.cam.y;
    if (x < -90 || y < -130 || x > EVR.VIEW_W + 90 || y > EVR.VIEW_H + 60) continue;
    ctx.fillStyle = "rgba(0,0,0,0.16)";
    ctx.beginPath(); ctx.ellipse(x, y + 6, 26 * t.s, 9 * t.s, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#6e4a2b";
    rr(ctx, x - 4 * t.s, y - 26 * t.s, 8 * t.s, 30 * t.s, 3);
    ctx.fill();
    if (t.pine) {
      ctx.fillStyle = "#2f6b46";
      for (let i = 0; i < 3; i++) {
        const w = (44 - i * 11) * t.s, top = y - (96 - i * 26) * t.s;
        ctx.beginPath();
        ctx.moveTo(x - w / 2, top + 40 * t.s);
        ctx.lineTo(x, top);
        ctx.lineTo(x + w / 2, top + 40 * t.s);
        ctx.closePath(); ctx.fill();
      }
    } else {
      ctx.fillStyle = "#3e7d3a";
      ctx.beginPath(); ctx.arc(x, y - 52 * t.s, 32 * t.s, 0, 6.29); ctx.fill();
      ctx.fillStyle = "#4f9a48";
      ctx.beginPath(); ctx.arc(x - 16 * t.s, y - 38 * t.s, 21 * t.s, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 17 * t.s, y - 40 * t.s, 20 * t.s, 0, 6.29); ctx.fill();
      ctx.fillStyle = "#e8a13c";
      ctx.beginPath(); ctx.arc(x - 10 * t.s, y - 58 * t.s, 4, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 13 * t.s, y - 44 * t.s, 4, 0, 6.29); ctx.fill();
    }
  }
};

EVR.drawPerson = function drawPerson(ctx, x, y, color, phase, moving, hat) {
  const bob = moving ? Math.abs(Math.sin(phase)) * 4 : 0;
  const swing = moving ? Math.sin(phase) * 9 : 0;
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  ctx.beginPath(); ctx.ellipse(x, y + 4, 17, 6, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "#3a3f4a";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, y - 16 - bob); ctx.lineTo(x - 7 + swing, y + 2);
  ctx.moveTo(x, y - 16 - bob); ctx.lineTo(x + 7 - swing, y + 2);
  ctx.stroke();
  ctx.fillStyle = color;
  rr(ctx, x - 13, y - 46 - bob, 26, 34, 10);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x - 12, y - 40 - bob); ctx.lineTo(x - 18, y - 20 - bob + swing * 0.7);
  ctx.moveTo(x + 12, y - 40 - bob); ctx.lineTo(x + 18, y - 20 - bob - swing * 0.7);
  ctx.stroke();
  ctx.fillStyle = "#f2c79b";
  ctx.beginPath(); ctx.arc(x, y - 58 - bob, 12, 0, 6.29); ctx.fill();
  if (hat) {
    ctx.fillStyle = "#c94f3d";
    ctx.beginPath(); ctx.arc(x, y - 62 - bob, 13, Math.PI, 0); ctx.fill();
    rr(ctx, x - 17, y - 64 - bob, 34, 5, 2); ctx.fill();
  } else {
    ctx.fillStyle = "#4a3421";
    ctx.beginPath(); ctx.arc(x, y - 62 - bob, 12, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
  }
};

EVR.drawScooter = function drawScooter(ctx, st) {
  const s = st.scooter;
  const x = s.x - st.cam.x, y = s.y - st.cam.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(s.angle);
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.beginPath(); ctx.ellipse(0, 12, 42, 12, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#2e333b";
  ctx.beginPath(); ctx.arc(-30, 8, 13, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(32, 8, 13, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#c9d2da";
  ctx.beginPath(); ctx.arc(-30, 8, 6, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(32, 8, 6, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#d9573b";
  rr(ctx, -38, -14, 74, 22, 11); ctx.fill();
  ctx.fillStyle = "#f2d16b";
  rr(ctx, -38, -14, 74, 7, 3); ctx.fill();
  ctx.fillStyle = "#5b4028";
  rr(ctx, -30, -24, 34, 12, 6); ctx.fill();
  ctx.strokeStyle = "#2e333b";
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(28, -8); ctx.lineTo(38, -30); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(28, -32); ctx.lineTo(48, -32); ctx.stroke();
  ctx.fillStyle = "#ffe98a";
  ctx.beginPath(); ctx.arc(40, -16, 7, 0, 6.29); ctx.fill();
  // Delivery crate on the back.
  ctx.fillStyle = "#b5893c";
  rr(ctx, -52, -34, 26, 26, 4); ctx.fill();
  ctx.strokeStyle = "#8a6428";
  ctx.lineWidth = 3;
  rr(ctx, -52, -34, 26, 26, 4); ctx.stroke();
  ctx.restore();
  if (!st.player.riding) label(ctx, "Scooter — E to ride", x, y - 58, 19, "#ffe9a3");
};

// ---- route, marker, sky ----------------------------------------------------
EVR.drawRoute = function drawRoute(ctx, st) {
  const target = st.target;
  if (!target) return;
  const p = st.player;
  ctx.save();
  ctx.strokeStyle = "rgba(255, 214, 90, 0.95)";
  ctx.lineWidth = 5;
  ctx.setLineDash([16, 13]);
  ctx.lineDashOffset = -st.time * 46;
  ctx.beginPath();
  ctx.moveTo(p.x - st.cam.x, p.y - st.cam.y - 20);
  const mx = (p.x + target.x) / 2 - st.cam.x;
  const my = (p.y + target.y) / 2 - st.cam.y - 60;
  ctx.quadraticCurveTo(mx, my, target.x - st.cam.x, target.y - st.cam.y - 30);
  ctx.stroke();
  ctx.restore();
  // Beacon of light over the destination.
  const tx = target.x - st.cam.x, ty = target.y - st.cam.y;
  const pulse = 1 + Math.sin(st.time * 3.2) * 0.12;
  const glow = ctx.createRadialGradient(tx, ty - 60, 4, tx, ty - 60, 90 * pulse);
  glow.addColorStop(0, "rgba(255, 230, 140, 0.75)");
  glow.addColorStop(1, "rgba(255, 230, 140, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(tx, ty - 60, 90 * pulse, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#ffd65a";
  ctx.beginPath();
  ctx.moveTo(tx, ty - 34);
  ctx.lineTo(tx - 15, ty - 66);
  ctx.lineTo(tx + 15, ty - 66);
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(tx, ty - 72, 16, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#7a4a12";
  ctx.font = "bold 20px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("!", tx, ty - 65);
  // Name the destination only when its own landmark label is off-screen.
  if (tx < 90 || tx > EVR.VIEW_W - 90 || ty < 110 || ty > EVR.VIEW_H - 60) {
    label(ctx, target.name, tx, ty - 104, 24, "#ffe9a3");
  }
};

EVR.drawSky = function drawSky(ctx, st) {
  for (const c of st.clouds) {
    const x = c.x - st.cam.x * 0.55, y = c.y - st.cam.y * 0.55;
    ctx.fillStyle = "rgba(255,255,255,0.34)";
    for (const [dx, dy, r] of [[0, 0, 46], [42, 8, 34], [-44, 10, 32], [8, -18, 34]]) {
      ctx.beginPath();
      ctx.ellipse(x + dx * c.s, y + dy * c.s, r * c.s, r * 0.52 * c.s, 0, 0, 6.29);
      ctx.fill();
    }
  }
  ctx.strokeStyle = "rgba(40, 54, 66, 0.8)";
  ctx.lineWidth = 2.4;
  for (const b of st.birds) {
    const x = b.x - st.cam.x, y = b.y - st.cam.y;
    const flap = Math.sin(st.time * 9 + b.phase) * 5;
    ctx.beginPath();
    ctx.moveTo(x - 11, y - flap);
    ctx.quadraticCurveTo(x, y + 3, x + 11, y - flap);
    ctx.stroke();
  }
  for (const p of st.particles) {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.beginPath();
    ctx.arc(p.x - st.cam.x, p.y - st.cam.y, p.r, 0, 6.29);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Golden-hour wash that deepens as the run goes on.
  const dusk = Math.min(0.22, st.elapsed / 900);
  ctx.fillStyle = "rgba(255, 150, 70, " + dusk.toFixed(3) + ")";
  ctx.fillRect(0, 0, EVR.VIEW_W, EVR.VIEW_H);
};

// ---- HUD, minimap, full map ------------------------------------------------
function fmtTime(sec) {
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return m + ":" + String(s).padStart(2, "0");
}
EVR.fmtTime = fmtTime;

EVR.drawHud = function drawHud(ctx, st) {
  // Quest panel, top-left: the current task always readable.
  panel(ctx, 18, 16, 470, 118);
  ctx.textAlign = "left";
  ctx.fillStyle = "#f2d16b";
  ctx.font = "bold 19px Georgia, serif";
  const q = EVR.QUESTS[st.questIndex];
  if (st.mode === "win" || !q) {
    ctx.fillText("★ All deliveries complete!", 38, 50);
    ctx.fillStyle = "#fff7e0";
    ctx.font = "20px Georgia, serif";
    ctx.fillText("Embervale thanks its courier.", 38, 84);
  } else {
    const dest = EVR.landmarkById(st.carrying ? q.to : q.from);
    ctx.fillText("TASK " + (st.questIndex + 1) + "/5 — " +
      (st.carrying ? "Deliver to " : "Pick up at ") + dest.name, 38, 50);
    ctx.fillStyle = "#fff7e0";
    ctx.font = "20px Georgia, serif";
    ctx.fillText((st.carrying ? "Carrying " : "Fetch ") + q.item, 38, 82);
    const dist = Math.round(Math.hypot(dest.x - st.player.x, dest.y - st.player.y) / 10);
    ctx.fillStyle = "#cfe3d2";
    ctx.font = "18px Georgia, serif";
    ctx.fillText("Follow the golden route · " + dist + " m · reward " + q.reward + " coins", 38, 112);
  }

  // Coins, clock, discoveries, top-right under the minimap.
  panel(ctx, EVR.VIEW_W - 248, 196, 230, 92);
  ctx.fillStyle = "#ffd65a";
  ctx.font = "bold 24px Georgia, serif";
  ctx.fillText("● " + st.coins + " coins", EVR.VIEW_W - 228, 232);
  ctx.fillStyle = "#fff7e0";
  ctx.font = "19px Georgia, serif";
  ctx.fillText("Time " + fmtTime(st.elapsed) +
    " · Found " + st.discovered.size + "/8", EVR.VIEW_W - 228, 264);

  // Stamina / speed bar, bottom-left.
  panel(ctx, 18, EVR.VIEW_H - 74, 300, 56);
  ctx.fillStyle = "#cfe3d2";
  ctx.font = "bold 16px Georgia, serif";
  ctx.fillText(st.player.riding ? "SCOOTER SPEED" : "STAMINA (Shift)", 36, EVR.VIEW_H - 48);
  rr(ctx, 36, EVR.VIEW_H - 40, 262, 13, 6);
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  ctx.fill();
  const frac = st.player.riding
    ? Math.min(1, Math.abs(st.scooter.speed) / 560)
    : st.stamina;
  rr(ctx, 36, EVR.VIEW_H - 40, 262 * frac, 13, 6);
  ctx.fillStyle = st.player.riding ? "#e88ca0" : "#8fd16b";
  ctx.fill();

  // Compass strip, top-centre.
  panel(ctx, EVR.VIEW_W / 2 - 170, 16, 340, 44);
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff7e0";
  ctx.font = "bold 20px Georgia, serif";
  ctx.fillText("W      N      E", EVR.VIEW_W / 2, 46);
  if (st.target) {
    const ang = Math.atan2(st.target.x - st.player.x, -(st.target.y - st.player.y));
    const cx = EVR.VIEW_W / 2 + Math.sin(ang) * 140;
    ctx.fillStyle = "#ffd65a";
    ctx.beginPath();
    ctx.moveTo(cx, 52); ctx.lineTo(cx - 8, 38); ctx.lineTo(cx + 8, 38);
    ctx.closePath(); ctx.fill();
  }

  // Toast / dialogue bubble, bottom-centre.
  if (st.toast && st.time < st.toast.until) {
    panel(ctx, EVR.VIEW_W / 2 - 380, EVR.VIEW_H - 128, 760, 64);
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff7e0";
    ctx.font = "21px Georgia, serif";
    ctx.fillText(st.toast.text, EVR.VIEW_W / 2, EVR.VIEW_H - 88);
  }
  if (st.prompt) {
    label(ctx, st.prompt, EVR.VIEW_W / 2, EVR.VIEW_H - 148, 24, "#ffe9a3");
  }
};

EVR.drawMinimap = function drawMinimap(ctx, st, x, y, w, h, big) {
  const sx = (wx) => x + (wx / EVR.WORLD_W) * w;
  const sy = (wy) => y + (wy / EVR.WORLD_H) * h;
  rr(ctx, x - 6, y - 6, w + 12, h + 12, 16);
  ctx.fillStyle = "rgba(24, 38, 32, 0.88)";
  ctx.fill();
  ctx.strokeStyle = "rgba(242, 209, 107, 0.9)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.save();
  rr(ctx, x, y, w, h, 10);
  ctx.clip();
  ctx.fillStyle = "#7fae5f";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "#4d96c4";
  ctx.beginPath();
  ctx.ellipse(sx(3050), sy(2350), w * 0.12, h * 0.1, 0, 0, 6.29);
  ctx.fill();
  ctx.strokeStyle = "#4d96c4";
  ctx.lineWidth = big ? 13 : 7;
  ctx.beginPath();
  for (let wy = 0; wy <= EVR.WORLD_H; wy += 120) {
    if (wy === 0) ctx.moveTo(sx(EVR.riverX(wy)), sy(wy));
    else ctx.lineTo(sx(EVR.riverX(wy)), sy(wy));
  }
  ctx.stroke();
  ctx.strokeStyle = "#dcbf85";
  ctx.lineWidth = big ? 7 : 4;
  for (const road of EVR.ROADS) {
    ctx.beginPath();
    road.forEach(([rx, ry], i) => {
      if (i === 0) ctx.moveTo(sx(rx), sy(ry)); else ctx.lineTo(sx(rx), sy(ry));
    });
    ctx.stroke();
  }
  // Golden route on the map too.
  if (st.target) {
    ctx.strokeStyle = "#ffd65a";
    ctx.lineWidth = big ? 5 : 3;
    ctx.setLineDash([9, 7]);
    ctx.beginPath();
    ctx.moveTo(sx(st.player.x), sy(st.player.y));
    ctx.lineTo(sx(st.target.x), sy(st.target.y));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const lm of EVR.LANDMARKS) {
    ctx.fillStyle = st.discovered.has(lm.id) ? "#ffd65a" : "#e8e2d2";
    ctx.beginPath();
    ctx.arc(sx(lm.x), sy(lm.y), big ? 8 : 5, 0, 6.29);
    ctx.fill();
    ctx.strokeStyle = "#5b4a22";
    ctx.lineWidth = 2;
    ctx.stroke();
    if (big) {
      const lx = sx(lm.x);
      const align = lx > x + w - 150 ? "right" : lx < x + 130 ? "left" : "center";
      label(ctx, lm.name, lx + (align === "right" ? 14 : align === "left" ? -14 : 0),
        sy(lm.y) - 16, 21, "#fff7e0", align);
    }
  }
  // Courier arrow.
  const px = sx(st.player.x), py = sy(st.player.y);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(st.player.angle + Math.PI / 2);
  ctx.fillStyle = "#ff5a3c";
  ctx.strokeStyle = "#fff7e0";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, big ? -15 : -10);
  ctx.lineTo(big ? 10 : 7, big ? 11 : 8);
  ctx.lineTo(big ? -10 : -7, big ? 11 : 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.restore();
  label(ctx, big ? "EMBERVALE — MAP" : "MAP · M", x + w / 2, y - 16, big ? 28 : 17, "#ffe9a3");
};

EVR.drawMapOverlay = function drawMapOverlay(ctx, st) {
  ctx.fillStyle = "rgba(14, 24, 20, 0.72)";
  ctx.fillRect(0, 0, EVR.VIEW_W, EVR.VIEW_H);
  EVR.drawMinimap(ctx, st, 190, 84, 900, 552, true);
  const q = EVR.QUESTS[st.questIndex];
  panel(ctx, 330, EVR.VIEW_H - 66, 620, 48);
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff7e0";
  ctx.font = "20px Georgia, serif";
  ctx.fillText(q
    ? "Golden route → " + st.target.name + " · press M to ride on"
    : "Every landmark found is gold · press M to ride on",
    EVR.VIEW_W / 2, EVR.VIEW_H - 36);
};

// ---- title & win -------------------------------------------------------------
EVR.drawTitle = function drawTitle(ctx, st) {
  const shade = ctx.createLinearGradient(0, 0, 0, EVR.VIEW_H);
  shade.addColorStop(0, "rgba(18, 34, 40, 0.25)");
  shade.addColorStop(1, "rgba(18, 34, 40, 0.78)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, EVR.VIEW_W, EVR.VIEW_H);
  label(ctx, "EMBERVALE COURIER", EVR.VIEW_W / 2, 168, 76, "#ffe9a3");
  label(ctx, "An open-world delivery adventure", EVR.VIEW_W / 2, 222, 32, "#fff7e0");
  panel(ctx, EVR.VIEW_W / 2 - 430, 268, 860, 196);
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff7e0";
  ctx.font = "23px Georgia, serif";
  const lines = [
    "Cross one living valley on foot or by scooter.",
    "Five deliveries link the market, windmill, lighthouse,",
    "observatory and harbor — follow the golden route,",
    "discover all 8 landmarks, and mind the river bridge."
  ];
  lines.forEach((line, i) => ctx.fillText(line, EVR.VIEW_W / 2, 316 + i * 36));
  const pulse = 0.75 + Math.sin(st.time * 3.4) * 0.25;
  ctx.globalAlpha = pulse;
  label(ctx, "▶  Press ENTER or click to start delivering", EVR.VIEW_W / 2, 548, 34, "#ffd65a");
  ctx.globalAlpha = 1;
  label(ctx, "WASD move · Shift sprint · E talk / ride scooter · M map · P pause",
    EVR.VIEW_W / 2, 604, 21, "#cfe3d2");
};

EVR.drawWin = function drawWin(ctx, st) {
  ctx.fillStyle = "rgba(14, 24, 20, 0.62)";
  ctx.fillRect(0, 0, EVR.VIEW_W, EVR.VIEW_H);
  label(ctx, "★ VALLEY DELIVERED ★", EVR.VIEW_W / 2, 190, 64, "#ffe9a3");
  panel(ctx, EVR.VIEW_W / 2 - 360, 240, 720, 250);
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff7e0";
  ctx.font = "27px Georgia, serif";
  const rank = st.elapsed < 300 ? "S — Wind of Embervale"
    : st.elapsed < 480 ? "A — Swift Courier"
    : st.elapsed < 720 ? "B — Trusted Courier" : "C — Wandering Courier";
  ctx.fillText("All five deliveries made it home.", EVR.VIEW_W / 2, 302);
  ctx.fillText("Time  " + fmtTime(st.elapsed) + "      Coins  " + st.coins, EVR.VIEW_W / 2, 356);
  ctx.fillText("Landmarks discovered  " + st.discovered.size + " / 8", EVR.VIEW_W / 2, 406);
  ctx.fillStyle = "#ffd65a";
  ctx.font = "bold 30px Georgia, serif";
  ctx.fillText("Rank: " + rank, EVR.VIEW_W / 2, 458);
  label(ctx, "Press R to ride the valley again", EVR.VIEW_W / 2, 568, 28, "#ffe9a3");
};

// ---- one frame ---------------------------------------------------------------
EVR.drawScene = function drawScene(ctx, st) {
  EVR.drawTerrain(ctx, st);
  for (const h of st.scatter.houses) drawHouse(ctx, h, st.cam);
  EVR.drawRoute(ctx, st);
  const actors = [];
  for (const lm of EVR.LANDMARKS) actors.push({ y: lm.y + 40, draw: () => EVR.drawLandmark(ctx, lm, st) });
  actors.push({ y: st.scooter.y, draw: () => EVR.drawScooter(ctx, st) });
  for (const v of st.villagers) {
    actors.push({ y: v.y, draw: () => {
      EVR.drawPerson(ctx, v.x - st.cam.x, v.y - st.cam.y, v.color, v.phase, v.moving, false);
      label(ctx, v.name, v.x - st.cam.x, v.y - st.cam.y - 84, 18, "#fff7e0");
    } });
  }
  if (!st.player.riding) {
    actors.push({ y: st.player.y, draw: () => {
      EVR.drawPerson(ctx, st.player.x - st.cam.x, st.player.y - st.cam.y,
        "#2e7d6b", st.player.phase, st.player.moving, true);
      label(ctx, "You · Courier", st.player.x - st.cam.x,
        st.player.y - st.cam.y - 92, 19, "#ffe9a3");
      if (st.carrying) {
        ctx.fillStyle = "#b5893c";
        rr(ctx, st.player.x - st.cam.x + 12, st.player.y - st.cam.y - 52, 22, 20, 4);
        ctx.fill();
      }
    } });
  } else {
    actors.push({ y: st.player.y + 1, draw: () => {
      EVR.drawPerson(ctx, st.player.x - st.cam.x, st.player.y - st.cam.y - 16,
        "#2e7d6b", 0, false, true);
      label(ctx, "You · Courier", st.player.x - st.cam.x,
        st.player.y - st.cam.y - 112, 19, "#ffe9a3");
    } });
  }
  EVR.drawNature(ctx, st, "back");
  actors.sort((a, b) => a.y - b.y).forEach((a) => a.draw());
  EVR.drawNature(ctx, st, "front");
  EVR.drawSky(ctx, st);
  if (st.mode === "title") { EVR.drawTitle(ctx, st); return; }
  if (st.mode === "map") { EVR.drawMapOverlay(ctx, st); return; }
  EVR.drawHud(ctx, st);
  EVR.drawMinimap(ctx, st, EVR.VIEW_W - 248, 34, 230, 150, false);
  if (st.mode === "pause") {
    ctx.fillStyle = "rgba(14, 24, 20, 0.55)";
    ctx.fillRect(0, 0, EVR.VIEW_W, EVR.VIEW_H);
    label(ctx, "Paused — press P to ride on", EVR.VIEW_W / 2, EVR.VIEW_H / 2, 40, "#ffe9a3");
  }
  if (st.mode === "win") EVR.drawWin(ctx, st);
};
