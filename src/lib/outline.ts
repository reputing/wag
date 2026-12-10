/** A rounded ink outline and a hard drop for big display type, as a `text-shadow`.
 *
 *  It is a ring of ink copies of the letter, one every few degrees, and the drop is the same
 *  ring moved down. A text stroke would do it in one line, but it joins at sharp corners and
 *  makes fat letters spiky. Sizes are in em, so it scales with the type. */
export function inkRing(reach = 0.034, drop = 0.052, steps = 44): string {
  const ring = (dy: number) =>
    Array.from({ length: steps }, (_, k) => {
      const a = (k / steps) * Math.PI * 2;
      return `${(Math.cos(a) * reach).toFixed(4)}em ${(Math.sin(a) * reach + dy).toFixed(4)}em 0 var(--line)`;
    });
  return [...ring(0), ...ring(drop)].join(",");
}
