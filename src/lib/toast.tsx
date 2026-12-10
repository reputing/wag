import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircleIcon, PawPrintIcon, WarningCircleIcon } from "@phosphor-icons/react";

type Kind = "ok" | "paw" | "warn";
interface Toast {
  id: number;
  text: string;
  kind: Kind;
}

interface ToastApi {
  toast: (text: string, kind?: Kind) => void;
}

const Ctx = createContext<ToastApi | null>(null);

const ICON = {
  ok: CheckCircleIcon,
  paw: PawPrintIcon,
  warn: WarningCircleIcon,
} as const;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const nextId = useRef(1);

  const toast = useCallback((text: string, kind: Kind = "paw") => {
    const id = nextId.current++;
    // three at a time is plenty; the oldest makes room
    setItems((list) => [...list.slice(-2), { id, text, kind }]);
    window.setTimeout(() => setItems((list) => list.filter((t) => t.id !== id)), 3600);
  }, []);

  const api = useMemo(() => ({ toast }), [toast]);

  return (
    <Ctx.Provider value={api}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-24 z-[80] flex flex-col items-center gap-3 px-4 lg:bottom-8"
        role="region"
        aria-live="polite"
        aria-label="notifications"
      >
        <AnimatePresence initial={false}>
          {items.map((t) => {
            const Icon = ICON[t.kind];
            return (
              <motion.div
                key={t.id}
                layout
                initial={{ opacity: 0, y: 24, scale: 0.9, rotate: -2 }}
                animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
                exit={{ opacity: 0, y: 12, scale: 0.92 }}
                transition={{ type: "spring", stiffness: 480, damping: 26 }}
                className="sticker pointer-events-auto flex max-w-[min(92vw,26rem)] items-center gap-3 px-4 py-3 text-[0.98rem] font-bold"
                style={{ borderRadius: 999, boxShadow: "0 5px 0 var(--line)" }}
              >
                <span
                  className="grid size-8 shrink-0 place-items-center rounded-full border-[2.5px] border-line"
                  style={{ background: t.kind === "warn" ? "var(--sun)" : "var(--cherry)", color: "var(--on-accent)" }}
                >
                  <Icon size={18} weight="bold" />
                </span>
                <span>{t.text}</span>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  );
}

export function useToast(): ToastApi {
  const v = useContext(Ctx);
  if (!v) throw new Error("useToast must be used inside ToastProvider");
  return v;
}
