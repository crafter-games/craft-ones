import type { Draw2D } from "dotframe/src/draw2d";
import type { Texture } from "dotframe/src/gpu";
import { dcos, dsin, type PlayableMapId } from "../../../packages/shared/src";

type Sky = { x: number; y: number; haze: string; dusk: string; cloud: string };
const skies: Record<PlayableMapId, Sky> = {
  andes: { x: 899, y: 200, haze: "#fff0cb", dusk: "#19234e", cloud: "#fefbf3" },
  frost: { x: 484, y: 177, haze: "#dcecff", dusk: "#14274b", cloud: "#edf6ff" },
  coast: { x: 853, y: 214, haze: "#ffb163", dusk: "#472447", cloud: "#ffe5c4" },
  canopy: {
    x: 766,
    y: 215,
    haze: "#ffe699",
    dusk: "#10384b",
    cloud: "#f6f7c1",
  },
  caldera: {
    x: 605,
    y: 196,
    haze: "#ff7542",
    dusk: "#3a1533",
    cloud: "#f0a78c",
  },
  totora: {
    x: 914,
    y: 238,
    haze: "#ffdd86",
    dusk: "#103962",
    cloud: "#f8ffff",
  },
  saltglass: {
    x: 538,
    y: 207,
    haze: "#ffc5dc",
    dusk: "#473775",
    cloud: "#fff3fa",
  },
  huaca: { x: 914, y: 184, haze: "#b8cfff", dusk: "#100e39", cloud: "#acb4e0" },
  loom: { x: 753, y: 300, haze: "#d5c3ff", dusk: "#141635", cloud: "#8788ac" },
  harbor: {
    x: 511,
    y: 253,
    haze: "#ffae69",
    dusk: "#2b2046",
    cloud: "#ffdeb6",
  },
};

function drift(
  frame: number,
  rate: number,
  offset: number,
  span: number,
): number {
  return (((frame * rate + offset) % span) + span) % span;
}

export function drawWeather(
  d: Draw2D,
  mask: Texture | undefined,
  map: PlayableMapId,
  frame: number,
): void {
  const sky = skies[map];
  const night = (1 - dcos((frame * Math.PI) / 2250)) * 0.5;
  const evening = 4 * night * (1 - night);
  const dark = map === "huaca" || map === "loom";
  const mist = (
    layer: number,
    x: number,
    y: number,
    w: number,
    h: number,
    alpha: number,
    tint: string,
  ): void => {
    if (!mask || alpha <= 0) return;
    const left = x - w / 2;
    const top = y - h / 2;
    const dx = Math.max(0, left);
    const dy = Math.max(0, top);
    const dw = Math.min(1344, left + w) - dx;
    const dh = Math.min(768, top + h) - dy;
    if (dw <= 0 || dh <= 0) return;
    d.setGlobalAlpha(alpha);
    d.drawImageTinted(
      mask,
      (1024 * (dx - left)) / w,
      layer * 192 + 1 + (190 * (dy - top)) / h,
      (1024 * dw) / w,
      (190 * dh) / h,
      dx,
      dy,
      dw,
      dh,
      tint,
    );
  };
  d.save();
  d.setGlobalAlpha((dark ? 0.48 : 0.64) * night);
  d.setFillStyle(sky.dusk);
  d.fillRect(0, 0, 1344, 768);
  mist(3, sky.x, sky.y + 58, 1750, 810, evening * 0.6, sky.haze);
  mist(3, sky.x, sky.y, 368, 368, 0.36 + 0.21 * dsin(frame / 144), sky.haze);
  mist(3, sky.x, sky.y, 86, 86, night * 0.9, "#fffdeb");
  if (night > 0.05 || map === "huaca") {
    d.setFillStyle("#fffbe7");
    for (let i = 0; i < 76; i++) {
      const y = (i * i * 17 + 13 * i + 31) % 187;
      const twinkle = (1 + dsin(frame / 54 + i * 3.21)) * 0.5;
      const r = 0.8 + 1.6 * twinkle;
      d.setGlobalAlpha((map === "huaca" ? 0.84 : night * 0.84) * twinkle);
      d.fillRect((i * 571 + i * i * 13) % 1344, y, r, r);
    }
  }
  const storm = map === "loom";
  for (let i = 0; i < 3; i++) {
    const cx = drift(frame, 0.32, 244 + i * 755, 2265) - 452;
    const cy = 110 + i * 24 + dsin(frame / 262 + i) * 28;
    mist(0, cx, cy, 900, 160, storm ? 0.7 : 0.4 - night * 0.18, sky.cloud);
    mist(
      1,
      drift(frame, 0.58, 860 + i * 788, 2364) - 510,
      66 + i * 68,
      1020,
      126,
      0.42 - night * 0.19,
      sky.cloud,
    );
  }
  mist(
    2,
    680 + dsin(frame / 216) * 240,
    396 + dsin(frame / 317) * 44,
    1810,
    244,
    0.36 + 0.21 * dsin(frame / 185),
    sky.cloud,
  );
  if (
    map === "andes" ||
    map === "coast" ||
    map === "totora" ||
    map === "harbor"
  ) {
    d.setGlobalAlpha(0.64 - night * 0.34);
    d.setStrokeStyle("#313340");
    d.setLineWidth(1.7);
    const x = drift(frame, 0.91, 346, 1540) - 90;
    for (let i = 0; i < 5; i++) {
      const cx = x - i * 27;
      if (cx < 10 || cx > 1334) continue;
      const cy = 174 + dsin(frame / 107 + i * 0.28) * 23 + i * 7 + (i % 2) * 10;
      const wing = dsin(frame / 10 + i) * 5;
      d.beginPath();
      d.moveTo(cx - 10, cy + wing);
      d.lineTo(cx - 4, cy + wing * 0.6 - 2);
      d.lineTo(cx, cy);
      d.lineTo(cx + 5, cy + wing * 0.6 - 2);
      d.lineTo(cx + 10, cy + wing);
      d.stroke();
    }
  }
  if (map === "totora" || map === "harbor" || map === "saltglass") {
    d.setFillStyle(sky.cloud);
    for (let i = 0; i < 60; i++) {
      const shine = (1 + dsin(i * 3.74 + frame / 31)) * 0.5;
      const y = (i * 127) % 274;
      d.setGlobalAlpha(0.46 * shine);
      d.fillRect(
        sky.x + dsin(i * 1.78) * (38 + y * 0.55) + dsin(i + frame / 63) * 16,
        460 + y,
        4 + shine * 26,
        1 + y / 180,
      );
    }
  }
  if (storm) {
    const cycle = frame % 457;
    const glow = Math.max(0, 1 - Math.abs(cycle - 114) / 23);
    if (glow > 0) {
      const x = Math.floor(frame / 457) % 2 === 0 ? 375 : 1080;
      mist(3, x, 150, 655, 483, glow * 0.62, "#dbe2ff");
      d.setGlobalAlpha(glow);
      d.setStrokeStyle("#f8f2ff");
      d.setLineWidth(2);
      d.beginPath();
      d.moveTo(x, 119);
      const bolt = [
        0, -16, -12, -31, -37, -29, -40, -40, -66, -52, -72, -89, -86, -103,
        -123,
      ];
      for (let i = 1; i < bolt.length; i++) d.lineTo(x + bolt[i], 119 + i * 13);
      d.stroke();
      d.setGlobalAlpha(glow * 0.55);
      d.setLineWidth(1.1);
      d.beginPath();
      d.moveTo(x - 40, 210);
      d.lineTo(x - 16, 226);
      d.lineTo(x - 18, 235);
      d.lineTo(x + 17, 261);
      d.lineTo(x + 33, 288);
      d.stroke();
    }
  }
  if (map === "caldera") {
    mist(3, 390, 161, 342, 173, 0.58 + 0.28 * dsin(frame / 33), "#ff7a22");
    mist(2, 458, 88, 442, 218, 0.62 + 0.23 * dsin(frame / 85), "#4a2940");
  }
  if (map === "frost" || map === "canopy" || map === "caldera" || storm) {
    const snow = map === "frost";
    const ember = map === "caldera";
    const falling = snow || storm;
    d.setFillStyle(falling ? "#f1fbff" : ember ? "#ffcf7a" : "#fbffa6");
    const count = storm ? 120 : snow ? 94 : 45;
    for (let i = 0; i < count; i++) {
      const speed = 1 + (i % 11) / 10;
      const phase = i * 9.58 + frame / 61;
      const x =
        drift(
          frame,
          storm ? -1.6 : speed * 0.23,
          i * 277 + dsin(phase) * 15,
          1380,
        ) - 18;
      const y =
        drift(
          frame,
          (storm ? 6 : snow ? 0.74 : ember ? -0.69 : -0.18) * speed,
          i * 137,
          798,
        ) - 15;
      const a =
        (0.53 + 0.45 * dsin(phase)) * Math.min(1, y / 100, (768 - y) / 115);
      if (a <= 0 || x < 4 || x > 1340 || y < 4 || y > (storm ? 750 : 764))
        continue;
      d.setGlobalAlpha(a * (storm ? 0.43 : 0.84));
      if (storm) {
        d.setStrokeStyle("#c6d7ff");
        d.setLineWidth(1.1);
        d.beginPath();
        d.moveTo(x, y);
        d.lineTo(x - 2, y + speed * 8);
        d.stroke();
      } else {
        const r = speed * (snow ? 1.45 : 1.11);
        d.beginPath();
        d.arc(x, y, r, 0, Math.PI * 2, false);
        d.fill();
        if (!falling) mist(3, x, y, 28, 28, a * 0.6, sky.haze);
      }
    }
  }
  d.restore();
}
