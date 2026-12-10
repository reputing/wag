/** things about wag that do not change with a deploy */
export const site = {
  name: "wag",
  domain: "wag.moe",
  url: "https://wag.moe",
  tagline: "your server’s best friend",
  description:
    "wag is an all-in-one discord bot: moderation, security, logging, tickets, levels, welcomes and a toy box of extras. soft on the outside, serious about keeping your server safe.",
  /** shown until /api/config answers; the Worker is the source of truth */
  defaultPrefix: ",",
} as const;
