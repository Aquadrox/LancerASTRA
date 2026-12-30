import { build } from "vite";
import { readFileSync as file, writeFileSync as save } from "node:fs";
const inline = (src, type) =>
  "data:" + type + ";base64," + file(src).toString("base64");
const result = await build({
  base: "./",
  logLevel: "error",
  publicDir: false,
  define: { "import.meta.env.VITE_PORTABLE": "true" },
  build: {
    write: false,
    modulePreload: false,
    assetsInlineLimit: 1000000,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
const list = result.output;
console.log(list.map((f) => [f.fileName, (f.code || f.source).length]));
let js = list.find((f) => f.type === "chunk").code;
const textures = Object.fromEntries(
  ["stars", "rock", "khepri"].map((name) => [
    name,
    inline("public/" + name + ".webp", "image/webp"),
  ]),
);
for (const key of Object.keys(textures)) {
  const path = '"./' + key + '.webp"';
  if (!js.includes(path)) throw Error(key);
  js = js.replaceAll(path, "KHEPRI_TEXTURES." + key);
}
const css = list.find((f) => f.fileName.endsWith(".css")).source;
let html = file("index.html", "utf8")
  .replace("./mark.svg", inline("public/mark.svg", "image/svg+xml"))
  .replace("</head>", () => "<style>" + css + "</style></head>")
  .replace(
    /<script type="module".*?<\/script>/,
    () =>
      '<script type="module">const KHEPRI_TEXTURES=' +
      JSON.stringify(textures) +
      ";\n" +
      js.replace(/<\/script/gi, "<\\/script") +
      "</script>",
  );
const credits = [
  "@babylonjs/core/license.md",
  "@babylonjs/core/NOTICE.md",
  ...[
    "@fontsource/space-grotesk",
    "@fontsource/ibm-plex-mono",
    "lucide-react",
    "react",
    "react-dom",
    "scheduler",
  ].map((n) => n + "/LICENSE"),
]
  .map((n) => n + "\n" + file("node_modules/" + n, "utf8"))
  .join("\n\n");
html = html.replace(
  "</body>",
  () =>
    "<template>" +
    credits.replaceAll("&", "&amp;").replaceAll("<", "&lt;") +
    "</template></body>",
);
const version = JSON.parse(file("package.json", "utf8")).version;
save("LancerASTRA-" + version + ".html", html);
