import { Suspense, lazy } from "react";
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
const Docs = lazy(() => import("@/routes/Docs"));
const DocsArticle = lazy(() => import("@/routes/DocsArticle"));
const Changelog = lazy(() => import("@/routes/Changelog"));
const Help = lazy(() => import("@/routes/Help"));
const EmbedTool = lazy(() => import("@/routes/EmbedTool"));
const Legal = lazy(() => import("@/routes/Legal"));
const NotFound = lazy(() => import("@/routes/NotFound"));
const DashApp = lazy(() => import("@/dash/DashApp"));

export default function App() {
  return (
    <PrefsProvider>
      <ConfigProvider>
        <ToastProvider>
          <PaletteProvider>
            <Routes>
              {/* the dashboard is an app of its own, with its own frame, so it sits outside the front page layout */}
              <Route
                path="dashboard/*"
                element={
                  <Suspense fallback={<div className="min-h-dvh" aria-busy="true" />}>
                    <DashApp />
                  </Suspense>
                }
              />
              <Route element={<Layout />}>
                <Route index element={<Home />} />
                <Route path="commands" element={<Commands />} />
                <Route path="docs" element={<Docs />} />
                <Route path="docs/:slug" element={<DocsArticle />} />
                <Route path="changelog" element={<Changelog />} />
                <Route path="help" element={<Help />} />
                <Route path="tools/embed" element={<EmbedTool />} />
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
