import js from "@eslint/js";
import globals from "globals";

export default [
  {
    ignores: ["node_modules/", "dist/", "coverage/"],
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
      'func-style': ['error', 'declaration', { allowArrowFunctions: false }],
      // Verbietet verschachtelte Funktionsdeklarationen in Blöcken (wie deinem try-Block)
      'no-inner-declarations': ['error', 'both'],
    },
  },
  {
    files: ["**/*.js", "**/*.cjs"],
    languageOptions: { sourceType: "commonjs" },
  },
];
