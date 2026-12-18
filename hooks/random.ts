// A small seeded random generator, so the SVG scene draws the same each load.
export const seeded = (start: number) => {
  let seed = start

  return () => (seed = (seed * 16807) % 2147483647) / 2147483647
}
