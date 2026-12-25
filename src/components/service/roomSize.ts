/** The size of a bathroom of this area, in metres: as wide as it is deep times four thirds. */
export function roomSize(area: number) {
  const width = Math.sqrt((area * 4) / 3);
  return { width, depth: area / width };
}
