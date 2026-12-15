import { expect, test } from "bun:test";
import type { Draw2D } from "dotframe/src/draw2d";
import sharp from "sharp";
import {
  COATS,
  PLAYABLE_MAP_IDS,
  SELECTABLE_SPECIES,
} from "../../packages/shared/src";
import { CAST_WIDTH, ROW_HEIGHT } from "../src/art/cast";
import { drawWeather } from "../src/art/weather";

test.each(SELECTABLE_SPECIES)(
  "%s has every coat, both expressions, body and paws",
  async (id) => {
    const sheet = sharp(`${import.meta.dir}/../assets/cast/${id}.png`);
    const { data, info } = await sheet
      .extractChannel(3)
      .raw()
      .toBuffer({ resolveWithObject: true });
    const scale = 3;
    expect(info.width).toBe(CAST_WIDTH * scale);
    expect(info.height).toBe(Object.keys(COATS).length * ROW_HEIGHT * scale);
    for (let row = 0; row < Object.keys(COATS).length; row++) {
      for (const [x, y] of [
        [40, 42],
        [120, 42],
        [192, 43],
        [244, 68],
      ]) {
        expect(
          data[((row * ROW_HEIGHT + y) * info.width + x) * scale],
        ).toBeGreaterThan(128);
      }
    }
  },
);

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
