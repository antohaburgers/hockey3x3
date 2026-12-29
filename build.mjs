import { build } from "vite";
import fs from "node:fs";
await build({
  base: "./",
  build: {
    assetsInlineLimit: 100000,
    rollupOptions: { input: "dev.html" },
    chunkSizeWarningLimit: 800,
  },
});
let html = fs.readFileSync("dist/dev.html", "utf8");
const asset = (path) => fs.readFileSync("dist/" + path, "utf8");
html = html.replace(
  "</body>",
  "<!-- " +
    fs.readFileSync("LICENSES.md", "utf8").replaceAll("--", "—") +
    " --> </body>",
);
html = html
  .replace(
    /<script [^>]*src="([^"]+)"[^>]*><\/script>/,
    (_, path) =>
      '<script type="module">' +
      asset(path).replaceAll("</script", "<\\/script") +
      "</script>",
  )
  .replace(
    /<link rel="stylesheet" [^>]*href="([^"]+)"[^>]*>/,
    (_, path) => "<style>" + asset(path) + "</style>",
  );
if (!html.includes("data:font") || html.length < 600000)
  throw Error("Missing inline assets");
fs.writeFileSync("index.html", html);
fs.writeFileSync("dist/index.html", html);
