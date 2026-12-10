// Optional art slots. Anything placed in src/assets/mascot/ is found at build time,
// so adding the mascot later is "drop a file in a folder" and nothing else.
// With an empty folder this is an empty map and every slot shows its fallback.

const found = import.meta.glob<string>("../assets/mascot/*.{png,webp,avif,svg,gif,jpg,jpeg}", {
  eager: true,
  query: "?url",
  import: "default",
});

export type MascotSlot = "hero" | "logo" | "peek" | "sleep";

const bySlot = new Map<string, string>();
for (const [path, url] of Object.entries(found)) {
  const stem = path.split("/").pop()?.replace(/\.[^.]+$/, "");
  if (stem) bySlot.set(stem, url);
}

/** the url of the art for a slot, or undefined while there is none */
export function mascot(slot: MascotSlot): string | undefined {
  return bySlot.get(slot);
}
