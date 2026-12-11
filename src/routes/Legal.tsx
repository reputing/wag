import { PageHead } from "@/components/ui/PageHead";
import { Reveal } from "@/components/ui/Reveal";
import { useConfig } from "@/lib/config";
import { useTitle } from "@/lib/title";

interface Section {
  title: string;
  body: string[];
}

const UPDATED = "december 10, 2026";

const TERMS: readonly Section[] = [
  {
    title: "the short version",
    body: ["pup is a discord bot. if you add it to a server or use its commands, you agree to these terms. if you do not agree, please do not use it. you can remove pup from your server at any time."],
  },
  {
    title: "who is responsible for what",
    body: [
      "discord’s own terms and community guidelines apply to everything you do with pup, and they come first if they ever disagree with these.",
      "people who add pup to a server decide how it is set up there. they are responsible for how pup is used in that server, including telling their members what it does.",
    ],
  },
  {
    title: "what you can not do",
    body: [
      "do not use pup to harass people, to dodge a ban or a mute from discord or from a server, or to break discord’s rules.",
      "do not try to overload pup, take it apart, or find ways around its limits. if you find a security problem, please tell us in the support server before telling anyone else.",
    ],
  },
  {
    title: "pup+ and payments",
    body: [
      "pup+ is a paid upgrade for one server. the price and what you get are shown at checkout, before you pay.",
      "payments are handled by stripe. pup does not see or keep your card details.",
    ],
  },
  {
    title: "things change",
    body: [
      "pup keeps growing. features can be added, changed or removed, and pup can be down for a while. it comes as it is, without promises that it will always be there or always be perfect.",
      "if someone breaks these terms we may remove pup from their servers or stop it answering them.",
    ],
  },
  {
    title: "changes to these terms",
    body: ["if these terms change in a way that matters, the date at the top changes too. using pup after that means you are fine with the new version."],
  },
];

const PRIVACY: readonly Section[] = [
  {
    title: "the short version",
    body: ["pup keeps what it needs to do the things you switch on, and nothing more. it does not sell data and it does not show ads."],
  },
  {
    title: "what pup keeps",
    body: [
      "discord ids for servers, channels, roles and members, because commands and features need to point at them.",
      "the settings you save for your server.",
      "records that features create when you turn them on, like moderation cases, logs, levels, tickets and their transcripts.",
      "if you pay for pup+, the payment itself lives with stripe. pup only keeps which server has it.",
    ],
  },
  {
    title: "what pup reads",
    body: ["pup reads messages only to run the features a server has turned on, like filters, levels, logs and autoresponders. it keeps what a feature needs and nothing else."],
  },
  {
    title: "this website",
    body: [
      "wag.moe uses cloudflare’s analytics to count visits and page speed. it sets no cookies and shows no ads.",
      "the choices you make here, like night mode, are saved in your own browser and never sent anywhere.",
    ],
  },
  {
    title: "who else is involved",
    body: [
      "server staff can see the records their own server’s features create.",
      "the people who run pup can see data when it is needed to keep the bot working or to fix a problem.",
      "discord, cloudflare (which serves this site) and stripe handle data to provide their part of the service, under their own policies.",
    ],
  },
  {
    title: "your choices",
    body: [
      "removing pup from a server stops it collecting anything new there.",
      "to have a server’s data or your own records deleted, ask in the support server and we will sort it out.",
      "discord asks that people are at least 13, or older where the law says so. pup follows that.",
    ],
  },
  {
    title: "changes",
    body: ["if this changes in a way that matters, the date at the top changes too."],
  },
];

export default function Legal({ kind }: { kind: "terms" | "privacy" }) {
  const terms = kind === "terms";
  useTitle(terms ? "terms" : "privacy", {
    description: terms ? "the rules for using pup, in plain words." : "what pup keeps, why it keeps it, and how to have it removed.",
  });
  const { support } = useConfig();
  const sections = terms ? TERMS : PRIVACY;

  return (
    <>
      <PageHead title={terms ? "the rules of the yard." : "what pup keeps."}>
        <p className="m-0">{terms ? "plain words about using pup." : "plain words about your data."}</p>
        <p className="label mt-3">last updated {UPDATED}</p>
      </PageHead>

      <section aria-label={terms ? "terms" : "privacy"} className="pb-28 lg:pb-32">
        <div className="wrap [--w:46rem]">
          <Reveal className="sticker px-6 py-8 sm:px-10 sm:py-10">
            {sections.map((s, i) => (
              <div key={s.title} className={i ? "mt-9" : undefined}>
                <h2 className="m-0 text-[1.55rem]">{s.title}</h2>
                {s.body.map((p) => (
                  <p key={p} className="mb-0 mt-3 text-[1.05rem] leading-[1.7]">
                    {p}
                  </p>
                ))}
              </div>
            ))}
            <p className="mb-0 mt-10 border-t-[3px] border-dotted border-line/30 pt-6 text-[1.05rem] font-bold">
              {support ? (
                <>
                  questions? <a href="/support" className="underline decoration-[3px] underline-offset-4">ask in the support server</a>.
                </>
              ) : (
                "questions? the support server link lands here when it opens."
              )}
            </p>
          </Reveal>
        </div>
      </section>
    </>
  );
}
