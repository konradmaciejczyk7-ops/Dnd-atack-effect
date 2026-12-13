import { defineConfig, type Plugin } from "vite";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

// Na GitHub Pages strona dziala pod /<nazwa-repo>/, lokalnie pod /.
// BASE_PATH ustawia workflow GitHub Actions.
const base = process.env.BASE_PATH ?? "/";

/** Przepisuje sciezki w manifest.json (ikona, popover), zeby zawieraly base. */
function manifestBase(): Plugin {
  return {
    name: "manifest-base",
    apply: "build",
    closeBundle() {
      const file = resolve(process.cwd(), "dist/manifest.json");
      const m = JSON.parse(readFileSync(file, "utf8"));
      const fix = (p: string) => (p.startsWith("/") ? base + p.slice(1) : p);
      if (m.background_url) m.background_url = fix(m.background_url);
      if (m.action) {
        m.action.icon = fix(m.action.icon);
        m.action.popover = fix(m.action.popover);
      }
      writeFileSync(file, JSON.stringify(m, null, 2));
    },
  };
}

export default defineConfig({
  base,
  plugins: [manifestBase()],
  build: {
    rollupOptions: {
      input: {
        popover: resolve(process.cwd(), "popover.html"),
        background: resolve(process.cwd(), "background.html"),
      },
    },
  },
  server: {
    port: 5175,
    strictPort: true,
    // Owlbear laduje rozszerzenie w iframe z https://www.owlbear.rodeo.
    cors: { origin: "https://www.owlbear.rodeo" },
  },
});
