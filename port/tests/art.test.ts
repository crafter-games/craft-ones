import { expect, test } from "bun:test";
import type { Draw2D } from "dotframe/src/draw2d";
import sharp from "sharp";
import {
  COATS,
  PLAYABLE_MAP_IDS,
  SELECTABLE_SPECIES,
} from "../../packages/shared/src";
import {
  BODY_WIDTH,
  CAST_WIDTH,
  castPath,
  drawCast,
  ROW_HEIGHT,
  SOLE,
} from "../src/art/cast";
import { drawWeather } from "../src/art/weather";

function connectedPixels(alpha: Buffer): number {
  const start = Math.floor(ROW_HEIGHT / 2) * BODY_WIDTH + BODY_WIDTH / 2;
  const stack = [start];
  let count = 0;
  while (stack.length > 0) {
    const i = stack.pop() as number;
    if (i < 0 || i >= alpha.length || alpha[i] < 128) continue;
    alpha[i] = 0;
    count++;
    stack.push(i - BODY_WIDTH, i + BODY_WIDTH);
    if (i % BODY_WIDTH > 0) stack.push(i - 1);
    if (i % BODY_WIDTH < BODY_WIDTH - 1) stack.push(i + 1);
  }
  return count;
}

test.each(SELECTABLE_SPECIES)(
  "%s keeps the whole figure connected and grounded in every coat",
  async (id) => {
    const sheet = sharp(`${import.meta.dir}/../assets/${castPath(id)}`);
    const { data, info } = await sheet
      .extractChannel(3)
      .raw()
      .toBuffer({ resolveWithObject: true });
    expect(info.width).toBe(CAST_WIDTH);
    expect(info.height).toBe(Object.keys(COATS).length * ROW_HEIGHT);
    for (let row = 0; row < Object.keys(COATS).length; row++) {
      const offset = row * ROW_HEIGHT * CAST_WIDTH;
      const alpha = Buffer.alloc(BODY_WIDTH * ROW_HEIGHT);
      for (let y = 0; y < ROW_HEIGHT; y++) {
        const start = offset + y * CAST_WIDTH;
        data.copy(alpha, y * BODY_WIDTH, start, start + BODY_WIDTH);
      }
      const opaque = alpha.filter((a) => a >= 128).length;
      expect(opaque).toBeGreaterThan(16000);
      expect(
        alpha
          .subarray((SOLE - 3) * BODY_WIDTH, (SOLE + 2) * BODY_WIDTH)
          .some((a) => a >= 128),
      ).toBe(true);
      expect(connectedPixels(alpha) / opaque).toBeGreaterThan(0.996);
      expect(data[offset + 236 * CAST_WIDTH + 368]).toBeGreaterThan(128);
    }
  },
);

test("blinking only overlays the eyes on a single complete figure", () => {
  const draws: number[][] = [];
  const draw = {
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    scale() {},
    drawImage(_sheet: unknown, ...args: number[]) {
      draws.push(args);
    },
  } as unknown as Draw2D;
  const sheet = { width: CAST_WIDTH, height: 5 * ROW_HEIGHT, id: 1 };
  drawCast(draw, sheet, "cream", 42, 180, false, 0);
  expect(draws).toEqual([
    [0, ROW_HEIGHT, BODY_WIDTH, ROW_HEIGHT, 0, 0, BODY_WIDTH, ROW_HEIGHT],
  ]);
  drawCast(draw, sheet, "cream", 78, 180, false, 0);
  expect(draws).toHaveLength(3);
  expect(draws[1]).toEqual(draws[0]);
  expect(draws[2]).toEqual([
    BODY_WIDTH,
    ROW_HEIGHT,
    160,
    136,
    80,
    16,
    160,
    136,
  ]);
});

test.each(PLAYABLE_MAP_IDS)(
  "%s weather evolves and draws identically after rewind",
  (map) => {
    const mask = { id: 1, width: 1024, height: 768 };
    const record = (frame: number) => {
      const calls: unknown[] = [];
      const draw = new Proxy({} as Draw2D, {
        get:
          (_, key) =>
          (...args: unknown[]) =>
            calls.push([key, ...args]),
      });
      drawWeather(draw, mask, map, frame);
      return calls;
    };
    const first = record(114);
    expect(record(115)).not.toEqual(first);
    expect(record(2250)).not.toEqual(first);
    expect(record(114)).toEqual(first);
    expect(first.at(-1)).toEqual(["restore"]);
  },
);
