export const nf = new Intl.NumberFormat("en-US");

/** minutes ago, in words */
export function ago(minutes: number): string {
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${Math.round(minutes)}m ago`;
  if (minutes < 60 * 24) return `${Math.round(minutes / 60)}h ago`;
  return `${Math.round(minutes / 1440)}d ago`;
}

/** the same curve the bot uses: level n starts at n * n * 100 xp */
export function levelFromXp(xp: number): { level: number; into: number; need: number } {
  const level = Math.floor(Math.sqrt(xp / 100));
  const from = level * level * 100;
  const to = (level + 1) * (level + 1) * 100;
  return { level, into: xp - from, need: to - from };
}
