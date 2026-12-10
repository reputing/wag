import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { isTyping, useHotkey } from "@/lib/hooks";

interface PaletteApi {
  open: boolean;
  setOpen: (v: boolean) => void;
  toggle: () => void;
}

const Ctx = createContext<PaletteApi | null>(null);

/** the ctrl/cmd+K launcher. The panel itself lives in components/Palette.tsx. */
export function PaletteProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const toggle = useCallback(() => setOpen((o) => !o), []);

  useHotkey(
    (e) => (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !isTyping(e.target) && !e.metaKey && !e.ctrlKey && !e.altKey),
    (e) => {
      e.preventDefault();
      setOpen(true);
    },
  );

  const value = useMemo(() => ({ open, setOpen, toggle }), [open, toggle]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePalette(): PaletteApi {
  const v = useContext(Ctx);
  if (!v) throw new Error("usePalette must be used inside PaletteProvider");
  return v;
}
