import { cp, mkdir } from "node:fs/promises";

await mkdir("dist/vendor", { recursive: true });
await cp("cloudflare/public", "dist", { recursive: true });
await cp("node_modules/pdfjs-dist/build/pdf.mjs", "dist/vendor/pdf.mjs");
await cp("node_modules/pdfjs-dist/build/pdf.worker.mjs", "dist/vendor/pdf.worker.mjs");
for (const name of ["cmaps", "standard_fonts", "wasm"]) {
  await cp(`node_modules/pdfjs-dist/${name}`, `dist/vendor/${name}`, { recursive: true });
}
