import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
  {
    // The stage renderer and scroll director own imperative three.js /
    // worker lifecycles that legitimately mutate engine objects and mount
    // through effects. The newer react-hooks strict rules (immutability,
    // refs-in-render, setState-in-effect) flag these standard R3F idioms.
    files: ["components/StageCanvas.tsx", "components/PortfolioExperience.tsx"],
    rules: {
      "react-hooks/immutability": "off",
      "react-hooks/refs": "off",
      "react-hooks/set-state-in-effect": "off",
    },
  },
]);

export default eslintConfig;
