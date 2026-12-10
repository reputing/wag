import { lazy } from "react";
import { Route, Routes } from "react-router-dom";
import { Layout } from "@/components/shell/Layout";
import Home from "@/routes/Home";
import { ConfigProvider } from "@/lib/config";
import { PaletteProvider } from "@/lib/palette";
import { PrefsProvider } from "@/lib/prefs";
import { ToastProvider } from "@/lib/toast";

// the front page ships in the first bundle; everything else loads when it is visited
const Commands = lazy(() => import("@/routes/Commands"));
const Premium = lazy(() => import("@/routes/Premium"));
const Status = lazy(() => import("@/routes/Status"));
const Legal = lazy(() => import("@/routes/Legal"));
const NotFound = lazy(() => import("@/routes/NotFound"));

export default function App() {
  return (
    <PrefsProvider>
      <ConfigProvider>
        <ToastProvider>
          <PaletteProvider>
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<Home />} />
                <Route path="commands" element={<Commands />} />
                <Route path="premium" element={<Premium />} />
                <Route path="status" element={<Status />} />
                <Route path="terms" element={<Legal kind="terms" />} />
                <Route path="privacy" element={<Legal kind="privacy" />} />
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </PaletteProvider>
        </ToastProvider>
      </ConfigProvider>
    </PrefsProvider>
  );
}
