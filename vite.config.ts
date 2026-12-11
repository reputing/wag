import { fileURLToPath, URL } from "node:url";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, type Plugin } from "vite";

/**
 * Fonts are named inside the CSS, so the browser only finds out about them after it has
 * downloaded and parsed the stylesheet, and the text first paints in a fallback face and
 * then reflows when the real one lands. A preload in the HTML starts the three fonts that
 * every page uses at the same moment as the stylesheet. Their file names carry a content
 * hash, so the tags are written at build time from what was actually emitted.
 */
function preloadFonts(): Plugin {
  return {
    name: "pup-preload-fonts",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      handler(_html, ctx) {
        const files = Object.keys(ctx.bundle ?? {}).filter((f) => /(mochiy-pop-p-one|zen-maru-gothic)-latin-(400|500|700)-normal.*\.woff2$/.test(f));
        return files.map((f) => ({
          tag: "link",
          attrs: { rel: "preload", as: "font", type: "font/woff2", href: `/${f}`, crossorigin: "" },
          injectTo: "head" as const,
        }));
      },
    },
  };
}

// The site is a static bundle served by Cloudflare Workers Static Assets.
// worker/index.ts only runs for /api/*, /invite and /support (see wrangler.jsonc),
// so a visit to the page itself never costs a Worker invocation.
export default defineConfig({
  plugins: [react(), tailwindcss(), preloadFonts()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  build: {
    target: "es2022",
    sourcemap: false,
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        // keep the big, rarely changing libraries in their own files so a copy
        // change on the site does not invalidate them in anyone's cache
        manualChunks(id) {
          if (!id.includes("node_modules")) return undefined;
          if (id.includes("framer-motion") || id.includes("/motion-")) return "motion";
          if (id.includes("@phosphor-icons")) return "icons";
          if (id.includes("radix-ui") || id.includes("@radix-ui") || id.includes("cmdk")) return "radix";
          if (id.includes("react-router") || id.includes("react-dom") || id.includes("/react/") || id.includes("scheduler")) return "react";
          return undefined;
        },
      },
    },
  },
});
