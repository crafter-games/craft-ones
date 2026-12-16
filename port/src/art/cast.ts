import type { Draw2D } from "dotframe/src/draw2d";
import type { Texture } from "dotframe/src/gpu";
import { type CoatId, dsin, type Species } from "../../../packages/shared/src";

const rows: Record<CoatId, number> = {
  caramel: 0,
  cream: 1,
  slate: 2,
  rose: 3,
  sage: 4,
};
export const CAST_WIDTH = 448;
export const ROW_HEIGHT = 320;
export const BODY_WIDTH = 288;
export const SOLE = 312;
export const castHeight: Record<Species, number> = {
  cuy: 76,
  llama: 99,
  zorro: 92,
  ronsoco: 73,
  puma: 84,
  alpaca: 86,
  railly: 91,
  freddy: 85,
  michi: 90,
};

export function castPath(species: Species): string {
  return `cast/whole-${species}.png`;
}

export function drawFace(
  d: Draw2D,
  sheet: Texture,
  coat: CoatId,
  x: number,
  y: number,
  size: number,
): void {
  d.drawImage(
    sheet,
    300,
    rows[coat] * ROW_HEIGHT + 168,
    136,
    136,
    x - size / 2,
    y - size / 2,
    size,
    size,
  );
}

export function drawCast(
  d: Draw2D,
  sheet: Texture,
  coat: CoatId,
  frame: number,
  height: number,
  dead: boolean,
  stride: number,
): void {
  const row = rows[coat] * ROW_HEIGHT;
  const beat = frame % 347;
  const blink =
    dead || (beat >= 76 && beat < 83) || (beat >= 271 && beat < 276);
  const breath = dead ? 0 : dsin(frame / 23);
  const scale = height / ROW_HEIGHT;
  d.save();
  d.rotate(stride * 0.047);
  d.scale(
    scale * (1 - breath * 0.006),
    scale * (1 + breath * 0.012 - Math.abs(stride) * 0.034),
  );
  d.translate(-BODY_WIDTH / 2, -SOLE);
  d.drawImage(
    sheet,
    0,
    row,
    BODY_WIDTH,
    ROW_HEIGHT,
    0,
    0,
    BODY_WIDTH,
    ROW_HEIGHT,
  );
  if (blink) d.drawImage(sheet, BODY_WIDTH, row, 160, 136, 80, 16, 160, 136);
  d.restore();
}
