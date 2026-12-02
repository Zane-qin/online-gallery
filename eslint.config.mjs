import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  globalIgnores([
    "node_modules/**",
    ".build*/**",
    ".next/**",
    ".next-dev/**",
    "out/**",
    "tools/**",
    "docs/**",
    ".deploy/**",
    "playwright-report/**",
    "test-results/**",
  ]),
  {
    // React Three Fiber's frame loop deliberately mutates Three.js objects;
    // React compiler rules for pure UI renders do not apply to this render loop.
    files: ["src/components/GalleryExperience.tsx", "src/components/RopeCollection.tsx"],
    rules: {
      "react-hooks/immutability": "off",
      "react-hooks/purity": "off",
    },
  },
  {
    files: ["scripts/**/*.mjs", "tests/**/*.ts", "playwright.config.ts"],
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
    },
  },
]);
