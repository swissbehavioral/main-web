import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { photos, officePhotos, lodgingPhotos, bedroomDetail } from "../app/data/facility-photos.ts";

test("The two tours keep separate locations and follow the SBH photo guide", () => {
  assert.deepEqual(officePhotos, [photos.entrance, photos.admissions, photos.counseling, photos.group, photos.circle]);
  assert.deepEqual(lodgingPhotos, [photos.grounds, photos.bedroom, bedroomDetail, photos.breakfast, photos.recreation, photos.quiet]);
  assert.match(photos.bedroom.src, /07-single-bedroom-/);
  assert.equal(new Set([...Object.values(photos), bedroomDetail].map(photo => photo.src)).size, 19);
  for (const photo of officePhotos) assert.match(photo.src, /^\/images\/office\//);
  for (const photo of lodgingPhotos) assert.match(photo.src, /^\/images\/lodging\//);
});

test("All responsive sizes are real, uncropped WebP files with bilingual descriptions", async () => {
  const es = JSON.parse(await readFile(new URL("../app/locales/es.json", import.meta.url), "utf8"));
  for (const photo of [...Object.values(photos), bedroomDetail]) {
    assert(photo.caption && es[photo.caption.toLowerCase()], photo.caption);
    const portrait = photo === photos.help || photo === photos.path;
    assert.equal(photo.height > photo.width, portrait);
    assert(photo.srcSet.includes(`${photo.src} ${photo.width}w`));
    let lastWidth = 0;
    for (const candidate of photo.srcSet.split(", ")) {
      const [path, descriptor] = candidate.split(" ");
      assert.match(path, /^\/images\/[a-z]+\/\d\d-[a-z-]+-\d+\.webp$/);
      const data = await readFile(new URL("../public" + path, import.meta.url));
      assert.equal(data.toString("ascii", 0, 4), "RIFF");
      assert.equal(data.toString("ascii", 8, 16), "WEBPVP8 ");
      // The two dimensions follow the key frame marker in lossy VP8.
      const width = data.readUInt16LE(26) & 0x3fff;
      const height = data.readUInt16LE(28) & 0x3fff;
      assert.equal(descriptor, width + "w", path);
      assert(width > lastWidth && width <= 1920, path);
      assert(Math.abs(height - (photo.height / photo.width) * width) < 2, path);
      if (path === photo.src) assert.equal(height, photo.height);
      if (photo === photos.circle && width <= 960) assert(data.length < 80 * 1024, path);
      lastWidth = width;
    }
  }
});
