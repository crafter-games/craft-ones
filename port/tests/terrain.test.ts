import { expect, test } from "bun:test";
import {
  CELL,
  PLAYABLE_MAP_IDS,
  terrainContours,
} from "../../packages/shared/src";
import { shadeTerrain, terrainRelief } from "../src/art/terrain";
import { createMatch, view } from "../src/match";
import { rasterizeLoops, TEXEL } from "../src/render";

// The drawn terrain must be the physics terrain: contours only shave stair steps, never fill or open caves.
test.each([...PLAYABLE_MAP_IDS])(
  "%s terrain coverage matches occupancy",
  (map) => {
    const rows = view(createMatch(1, { map })).terrainRows;
    const width = (rows[0].length * CELL) / TEXEL;
    const height = (rows.length * CELL) / TEXEL;
    const coverage = rasterizeLoops(terrainContours(rows), width, height);
    const rgba = shadeTerrain(
      map,
      width,
      coverage,
      terrainRelief(map, width, height),
      coverage,
    );
    let wrongAlpha = 0;
    for (let i = 0; i < coverage.length; i++) {
      if (rgba[i * 4 + 3] !== Math.round(Math.min(1, coverage[i]) * 255))
        wrongAlpha++;
    }
    expect(wrongAlpha).toBe(0);
    let mismatched = 0;
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const solid =
          rows[Math.floor((y * TEXEL) / CELL)][
            Math.floor((x * TEXEL) / CELL)
          ] === "1";
        if (coverage[y * width + x] >= 0.5 !== solid) mismatched++;
      }
    expect(mismatched / (width * height)).toBeLessThan(0.005);
  },
);

test("carving exposes a lit rim without moving the surrounding rock", () => {
  const width = 48;
  const coverage = new Float32Array(width * width).fill(1);
  const relief = terrainRelief("andes", width, width);
  const natural = coverage.slice();
  const before = shadeTerrain("andes", width, coverage, relief, natural);
  const lip = 20 * width + 24;
  coverage.fill(0, lip - width - 4, lip - width + 4);
  const after = shadeTerrain("andes", width, coverage, relief, natural);
  expect(after[(lip - width) * 4 + 3]).toBe(0);
  expect(after[lip * 4]).toBeGreaterThan(before[lip * 4]);
  expect(after[lip * 4]).toBeGreaterThan(after[lip * 4 + 1]);
  expect(after.slice(0, width * 12 * 4)).toEqual(
    before.slice(0, width * 12 * 4),
  );
});
