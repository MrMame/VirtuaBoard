import js from "@eslint/js";
import globals from "globals";

export default [
  {
    // frontend/ ist TypeScript und wird über die Angular-CLI geprüft. Ausnahmen sind der
    // Webserver in frontend/server/ und die Browser-Tests (Playwright).
    ignores: [
      "node_modules/",
      "dist/",
      "coverage/",
      "frontend/*",
      "!frontend/server/",
      "!frontend/e2e/",
      "!frontend/playwright.config.mjs",
      "backend/pb_data/",
      "backend/pb_public/",
    ],
  },
  js.configs.recommended,
  {
    files: ["**/*.{js,mjs,cjs}"],
    languageOptions: {
      ecmaVersion: "latest",
      globals: {
        ...globals.node,
        ...globals.browser,
      },
    },
    rules: {
      // Erzwingt 'function name() {}' statt 'const name = () => {}'
      "func-style": ["error", "declaration", { allowArrowFunctions: false }],
      // Verbietet verschachtelte Funktionsdeklarationen in Blöcken (wie deinem try-Block)
      "no-inner-declarations": ["error", "both"],
    },
  },
  {
    files: ["**/*.js", "**/*.cjs"],
    languageOptions: { sourceType: "commonjs" },
  },
  {
    // PocketBase-Hooks und -Migrationen laufen in der eingebetteten JS-Engine von
    // PocketBase (goja), nicht in Node. Deren Globals ($app, migrate, routerAdd, on…)
    // beschreibt backend/pb_data/types.d.ts; ESLint kennt sie nicht.
    files: ["backend/pb_hooks/**/*.js", "backend/pb_migrations/**/*.js"],
    languageOptions: {
      sourceType: "script",
      globals: { ...globals.es2021 },
    },
    rules: { "no-undef": "off" },
  },
];
