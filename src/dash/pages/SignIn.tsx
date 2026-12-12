import { motion } from "framer-motion";
import { DiscordLogoIcon } from "@phosphor-icons/react";
import { useDashTitle } from "@/dash/DashShell";
import { Callout } from "@/dash/kit/layout";
import { useDash } from "@/dash/store";
import { useConfig } from "@/lib/config";

/** the front door: sign in with discord, and pup lists the servers you look after */
export default function SignIn() {
  useDashTitle("sign in");
  const { status, configured } = useDash();
  const { invite } = useConfig();
  const failed = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("signin") === "failed";

  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 260, damping: 24 }} className="mx-auto max-w-2xl pb-7 pt-6 text-center sm:pt-12">
      <h1 className="m-0 text-[clamp(2.4rem,6vw,4.4rem)]">look after your server.</h1>
      <p className="mx-auto mb-0 mt-4 max-w-[34rem] text-[1.12rem] text-ink-soft">sign in with discord and pup lists every server where you can manage things. every setting pup has is in here.</p>

      {failed && (
        <Callout tone="peach" className="mx-auto mt-6 text-left">
          <span className="font-extrabold">that did not work.</span> try signing in again.
        </Callout>
      )}
      {status === "error" && (
        <Callout tone="peach" className="mx-auto mt-6 text-left">
          <span className="font-extrabold">pup could not be reached.</span> check the status page, then try again.
        </Callout>
      )}

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        {status === "loading" ? (
          <p className="m-0 font-bold text-ink-soft">checking...</p>
        ) : configured ? (
          <a href="/api/auth/login" className="btn btn-sky">
            <DiscordLogoIcon size={20} weight="fill" />
            sign in with discord
          </a>
        ) : (
          <p className="m-0 font-bold text-ink-soft">sign in is not open yet.</p>
        )}
        {invite && (
          <a href="/invite" className="btn">
            add pup to a server
          </a>
        )}
      </div>
    </motion.div>
  );
}
