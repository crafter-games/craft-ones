// Output goes to port/assets/art, which is generated and not committed.
import { mkdir, readdir } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import sharp from "sharp";

const source = join(import.meta.dir, "../art");
const out = join(import.meta.dir, "../assets/art");

// Pixel width per folder; maps only need to cover the fitted camera, parts and weapons draw small.
const width = (path: string): number =>
  path.startsWith("maps/")
    ? path.includes("-preview")
      ? 0
      : 1344
    : path.startsWith("weapons/")
      ? 192
      : 160;

async function walk(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = await Promise.all(
    entries.map((e) =>
      e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
    ),
  );
  return files.flat().filter((f) => f.endsWith(".svg"));
}

let count = 0;
for (const file of await walk(source)) {
  const rel = relative(source, file);
  const w = width(rel);
  if (!rel.includes("/") || w === 0) continue;
  const backdrop = rel.startsWith("maps/");
  const target = join(out, rel.replace(/\.svg$/, backdrop ? ".jpg" : ".png"));
  await mkdir(dirname(target), { recursive: true });
  const image = sharp(file, { density: backdrop ? 72 : 300 }).resize({
    width: w,
  });
  if (backdrop) {
    if (!(await image.stats()).isOpaque)
      throw new Error(`Incomplete backdrop: ${rel}`);
    await image.jpeg({ quality: 90 }).toFile(target);
  } else {
    await image.png().toFile(target);
  }
  count++;
}
console.log(`rasterized ${count} files into ${relative(process.cwd(), out)}`);
