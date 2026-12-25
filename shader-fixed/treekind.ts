// The 2D view draws its trees once, so a tree keeps no sunny side in its picture: `pinelight` lights it by the hour.
/** How much lighter or darker the needles are at `side`: the same all across. */
export const sideLight = (side: number) => 1 + 0 * side
