import type { Draw2D } from "dotframe/src/draw2d";
import type { Texture } from "dotframe/src/gpu";
import {
  COATS,
  type CoatId,
  dsin,
  type ProjectileKind,
  type Species,
} from "../../../packages/shared/src";
import { HEAD_SCALE, handPose, joints, weaponPose } from "./pose";

const coats = Object.keys(COATS);
export const CAST_WIDTH = 264;
export const ROW_HEIGHT = 80;

export function drawFace(
  d: Draw2D,
  sheet: Texture,
  coat: CoatId,
  closed: boolean,
): void {
  const scale = sheet.width / CAST_WIDTH;
  const row = coats.indexOf(coat) * ROW_HEIGHT;
  d.drawImage(
    sheet,
    closed ? 80 * scale : 0,
    row * scale,
    80 * scale,
    80 * scale,
    -40,
    -58,
    80,
    80,
  );
}

export function drawCast(
  d: Draw2D,
  textures: Map<string, Texture>,
  species: Species,
  coat: CoatId,
  frame: number,
  aim: number,
  kind: ProjectileKind | null,
  dead: boolean,
  stride: number,
): void {
  const sheet = textures.get(`cast-${species}`);
  if (!sheet) return;
  const row = coats.indexOf(coat) * ROW_HEIGHT;
  const scale = sheet.width / CAST_WIDTH;
  const j = joints[species];
  const breath = dsin(frame / 23);
  const part = (
    sx: number,
    sy: number,
    w: number,
    h: number,
    x: number,
    y: number,
    width: number,
    height: number,
  ): void => {
    d.drawImage(
      sheet,
      sx * scale,
      (row + sy) * scale,
      w * scale,
      h * scale,
      x,
      y,
      width,
      height,
    );
  };
  const paw = (
    x: number,
    y: number,
    angle: number,
    w: number,
    h: number,
  ): void => {
    d.save();
    d.translate(x, y);
    d.rotate(angle);
    part(232, 58, 24, 20, -w / 2, -h / 2, w, h);
    d.restore();
  };
  d.save();
  d.rotate(breath * 0.063);
  part(224, 0, 40, 54, -40, -36, 40, 54);
  d.restore();
  for (let i = 0; i < 2; i++) {
    const hip = i === 0 ? j.hipBack : j.hipFront;
    const step = i === 0 ? stride : -stride;
    paw(
      hip[0] + step * 4,
      hip[1] + j.ankle[1] - Math.max(0, step) * 4,
      step * 0.21,
      24,
      14,
    );
  }
  const back = handPose(species, false, aim);
  paw(back.x, back.y + breath, back.angle, 21, 18);
  part(160, 0, 64, 64, -32, -38, 64, 64);
  const tool = kind && !dead ? textures.get(`weapon-${kind}`) : null;
  if (tool) {
    const origin = weaponPose(species, aim);
    d.save();
    d.translate(origin.x, origin.y);
    d.rotate(aim);
    d.drawImage(tool, 0, 0, tool.width, tool.height, -32, -24, 64, 48);
    d.restore();
  }
  const front = handPose(species, true, aim, kind ?? undefined);
  paw(front.x, front.y, front.angle, 21, 18);
  d.save();
  d.translate(j.neck[0], j.neck[1] + breath * 0.65);
  d.rotate(aim * 0.07 + breath * 0.025);
  d.scale(HEAD_SCALE, HEAD_SCALE);
  const beat = frame % 347;
  drawFace(
    d,
    sheet,
    coat,
    dead || (beat >= 76 && beat < 83) || (beat >= 271 && beat < 276),
  );
  d.restore();
}
