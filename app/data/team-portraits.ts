/** The browser chooses a WebP size for the rendered frame. Each file retains
 * the proportions of the supplied headshot, including the smallest preview. */
export function portrait(id: string, photoWidth: number, photoHeight: number) {
  const path = "/images/team/" + id;
  const photo = path + ".webp";
  const sizes = [160, 320, 512, 768].map(width => `${path}-${width}.webp ${width}w`);
  return { photo, photoWidth, photoHeight, srcSet: [...sizes, `${photo} ${photoWidth}w`].join(", ") };
}
