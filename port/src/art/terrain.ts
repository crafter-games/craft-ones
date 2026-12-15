import type { Draw2D } from "dotframe/src/draw2d";
import { type PlayableMapId, WORLD_MAPS } from "../../../packages/shared/src";

function rgb(hex: string): number[] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function grain(x: number, y: number): number {
  const n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  const h = Math.imul(n ^ (n >>> 13), 1274126177);
  return (h >>> 0) / 4294967296;
}

function noise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const u = x - ix;
  const v = y - iy;
  return (
    (grain(ix, iy) * (1 - u) + grain(ix + 1, iy) * u) * (1 - v) +
    (grain(ix, iy + 1) * (1 - u) + grain(ix + 1, iy + 1) * u) * v
  );
}

export function terrainRelief(
  map: PlayableMapId,
  width: number,
  height: number,
): Float32Array {
  const relief = new Float32Array(width * height);
  const ice = map === "frost" || map === "saltglass";
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const grit = grain(x, y);
      const i = y * width + x;
      if (map === "harbor" || map === "huaca") {
        const timber = map === "harbor";
        const span = timber ? 78 : 24;
        const size = timber ? 9 : 11;
        const row = Math.floor(y / size);
        const offset = x + Math.floor(grain(34, row) * span);
        const block = grain(Math.floor(offset / span), row);
        const seam = y % size === 0 || offset % span === 0;
        const surface = timber
          ? noise(x / 18, y + noise(x / 12, row))
          : noise(x / 6, y / 4);
        relief[i] =
          (block - 0.5) * 0.37 +
          (surface - 0.5) * 0.34 +
          (grit - 0.5) * 0.2 +
          (seam ? -0.37 : y % size === 1 ? 0.18 : 0);
        continue;
      }
      if (map === "totora" || map === "loom") {
        const strip = map === "totora" ? 4 : 7;
        const vertical =
          (Math.floor(x / strip) + Math.floor(y / strip)) % 2 === 0;
        const band = vertical ? x : y;
        relief[i] =
          (grain(band, 29) - 0.5) * 0.4 +
          (grit - 0.5) * 0.14 +
          (band % strip === 0 ? -0.29 : 0.07);
        continue;
      }
      if (ice) {
        const fault = Math.abs(noise((x - y * 0.32) / 13, y / 31) - 0.5);
        relief[i] =
          (fault - 0.14) * 1.22 +
          (grit - 0.5) * 0.09 +
          (fault < 0.022 ? 0.44 : 0);
        continue;
      }
      const fold = noise(x / 51, y / 32);
      const seam = y + fold * 17 + noise(x / 7, y / 5) * 3;
      const flake = noise((x + seam * 0.35) / 13, seam / 6);
      const vein = noise(x / 26, seam / 1.8);
      const ridge = Math.abs(flake - 0.5);
      relief[i] =
        (grit - 0.5) * 0.32 +
        (fold - 0.5) * 0.53 +
        (vein - 0.5) * 0.28 +
        (ridge - 0.16) * 1.48 -
        Math.max(0, 0.28 - ridge * 9);
    }
  }
  return relief;
}

export function shadeTerrain(
  map: PlayableMapId,
  width: number,
  coverage: Float32Array,
  relief: Float32Array,
  natural: Float32Array,
): Uint8Array {
  const p = WORLD_MAPS[map].palette;
  const shade = rgb(p.shade);
  const light = rgb(p.light);
  const rim = rgb(p.rim);
  const tip = rgb(p.rimLight);
  const edge = rgb(p.outline);
  const pixels = new Uint8Array(coverage.length * 4);
  const depth = new Uint16Array(width);
  const distance = new Uint16Array(width);
  for (let row = 0; row < coverage.length; row += width) {
    for (let x = 0; x < width; x++) {
      depth[x] = coverage[row + x] > 0 ? depth[x] + 1 : 0;
      distance[x] =
        x === 0 ? depth[x] : Math.min(depth[x], distance[x - 1] + 2);
    }
    for (let x = width - 2; x >= 0; x--) {
      distance[x] = Math.min(distance[x], distance[x + 1] + 2);
    }
    for (let x = 0; x < width; x++) {
      const i = row + x;
      const alpha = coverage[i];
      if (alpha <= 0) continue;
      const top = depth[x] - 1;
      const side =
        x === 0 ||
        x === width - 1 ||
        coverage[i - 1] < 0.5 ||
        coverage[i + 1] < 0.5;
      const bottom = i + width >= coverage.length || coverage[i + width] < 0.5;
      const undercut =
        i + width * 4 >= coverage.length || coverage[i + width * 4] < 0.5;
      const fleck = relief[i];
      const above = i - depth[x] * width;
      const cut = above >= 0 && natural[above] >= 0.5;
      const cap = top < (cut ? 2 : p.foliage ? 5 + 4 * fleck : 3);
      const dark = cap && !cut ? rim : shade;
      const bright = cap && !cut ? tip : light;
      const value = cap
        ? (top === 0 ? 1.1 : 0.67 - top * 0.18) + fleck
        : 0.6 - Math.min(0.7, distance[x] * 0.012) + fleck * 1.25;
      const shadow = bottom || (side && top > 1) ? 0.8 : undercut ? 0.44 : 0;
      const intensity = cap || top > 7 ? 1 : 0.76;
      for (let c = 0; c < 3; c++) {
        const color = dark[c] + (bright[c] - dark[c]) * value;
        const lit = (color * (1 - shadow) + edge[c] * shadow) * intensity;
        pixels[4 * i + c] = Math.min(255, Math.max(0, lit));
      }
      pixels[4 * i + 3] = Math.round(Math.min(1, alpha) * 255);
    }
  }
  return pixels;
}

export interface Tuft {
  x: number;
  y: number;
  height: number;
}

export function grassTufts(
  width: number,
  coverage: Float32Array,
  texel: number,
  natural: Float32Array,
): Tuft[] {
  const tufts: Tuft[] = [];
  for (let x = 2; x < width - 2; x++) {
    const density = noise(x / 15, 7);
    if (grain(x, 83) > 0.38 * density) continue;
    let gap = 0;
    for (let i = x; i < coverage.length; i += width) {
      if (coverage[i] < 0.5) {
        gap++;
        continue;
      }
      if (
        gap > 32 &&
        natural[i] >= 0.5 &&
        natural[i - width] < 0.5 &&
        coverage[i - 1] > 0.5 &&
        coverage[i + 1] > 0.5
      ) {
        tufts.push({
          x: (x + 0.5) * texel,
          y: Math.floor(i / width) * texel,
          height: 5 + 18 * density * grain(x, 65),
        });
      }
      gap = 0;
    }
  }
  return tufts;
}

export function drawGrass(
  d: Draw2D,
  tufts: Tuft[],
  map: PlayableMapId,
  left: number,
  right: number,
): void {
  const p = WORLD_MAPS[map].palette;
  for (const tuft of tufts) {
    const x = tuft.x;
    if (x < left - 24 || x > right + 24) continue;
    const y = tuft.y + 3;
    const h = tuft.height;
    for (let blade = -2; blade <= 2; blade++) {
      const base = x + blade * 3;
      d.setFillStyle(blade === 1 ? p.rimLight : blade < 0 ? p.tuft : p.rim);
      d.beginPath();
      d.moveTo(base - 3, y);
      d.lineTo(
        base + h * (blade * 0.28 + 0.18),
        y - h * (1 - Math.abs(blade) * 0.2),
      );
      d.lineTo(base + 3, y);
      d.closePath();
      d.fill();
    }
  }
}
