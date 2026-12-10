import { defineConfig } from "vitest/config";

// Two builds (see package.json "build"):
//   vite build                -> dist/flipbook.js        ES module, `import { Flipbook } from ...`
//   vite build --mode iife    -> dist/flipbook.iife.js   browser global `Flipbook` (the class itself)
export default defineConfig(({ mode }) => {
  const iife = mode === "iife";
  return {
    build: {
      target: "es2020",
      emptyOutDir: !iife,
      sourcemap: true,
      lib: iife
        ? {
            entry: "src/iife.ts",
            name: "Flipbook",
            formats: ["iife"],
            fileName: () => "flipbook.iife.js",
          }
        : {
            entry: "src/index.ts",
            formats: ["es"],
            fileName: () => "flipbook.js",
          },
      rollupOptions: { output: { exports: iife ? "default" : "named" } },
    },
    test: {
      environment: "node",
      include: ["src/**/*.test.ts", "scripts/**/*.test.mjs"],
    },
  };
});
