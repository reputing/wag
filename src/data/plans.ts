/** wag+ pricing. Left empty on purpose: prices are decided after launch. Fill these
 *  in and the pricing page, the toggle and the checkout buttons light up by themselves. */
export interface Plan {
  id: "free" | "plus";
  name: string;
  tag: string;
  blurb: string;
  perks: string[];
  /** in whole currency units, or null until it is decided */
  price: { monthly: number | null; yearly: number | null };
  currency: string;
}

export const PLANS: readonly Plan[] = [
  {
    id: "free",
    name: "good dog",
    tag: "free",
    blurb: "everything that keeps a server safe and fun. no trial, no catch.",
    perks: [
      "every moderation, security and logging command",
      "tickets, welcomes, roles, levels and starboard",
      "social feeds, last.fm, voicemaster and utility",
      "slash commands and a prefix of your choice",
    ],
    price: { monthly: 0, yearly: 0 },
    currency: "usd",
  },
  {
    id: "plus",
    name: "best in show",
    tag: "wag+",
    blurb: "for servers that want wag to feel like their own.",
    perks: [
      "your own bot name and avatar with reskin",
      "custom rank card backgrounds and xp boosts",
      "higher limits on feeds, autoresponders and schedules",
      "priority help from the people who build wag",
    ],
    price: { monthly: null, yearly: null },
    currency: "usd",
  },
] as const;

/** true once any paid price is set */
export const PRICES_SET = PLANS.some((p) => p.id !== "free" && (p.price.monthly !== null || p.price.yearly !== null));

/** "$5 a month", or null while the price is still undecided */
export function priceLabel(plan: Plan, per: "monthly" | "yearly" = "monthly"): string | null {
  const v = plan.price[per];
  if (v === null) return null;
  if (v === 0) return "free";
  const money = new Intl.NumberFormat("en", { style: "currency", currency: plan.currency.toUpperCase(), maximumFractionDigits: v % 1 ? 2 : 0 }).format(v);
  return `${money} a ${per === "monthly" ? "month" : "year"}`;
}
