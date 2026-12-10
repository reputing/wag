export interface Faq {
  q: string;
  a: string;
}

export const FAQ: readonly Faq[] = [
  {
    q: "is wag free?",
    a: "the core of wag is free: moderation, security, logging, tickets, levels and the rest. wag+ is for extras like your own bot name and avatar, higher limits and fancier rank cards. premium opens at launch.",
  },
  {
    q: "when can i add it to my server?",
    a: "wag is still in the doghouse, learning its last tricks. this site goes first so you can see where it is headed. the fetch button turns into the real invite the moment the bot is ready.",
  },
  {
    q: "what permissions does wag need?",
    a: "wag asks for administrator because anti nuke and anti raid have to act fast. you can take permissions away, and wag will tell you exactly which features pause when it cannot do something.",
  },
  {
    q: "does wag read my messages?",
    a: "only to run the features you turn on, like filters, levels or logs. it keeps what a feature needs and nothing else, and you can wipe a feature’s data whenever you like.",
  },
  {
    q: "slash commands or a prefix?",
    a: "both. every command works as a slash command, and the text prefix is yours to change with the prefix command.",
  },
  {
    q: "can i try it before adding it?",
    a: "yes. the chat preview on the home page runs the same commands with sample data, and nothing you type there ever leaves your browser.",
  },
  {
    q: "how do i get help?",
    a: "there will be a support server. its link shows up on this site and inside the help command as soon as it exists.",
  },
];
