import { readFileSync } from "node:fs";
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
      "func-style": ["error", "declaration", { allowArrowFunctions: false }],
      // Verbietet verschachtelte Funktionsdeklarationen in Blöcken
      "no-inner-declarations": ["error", "both"],
    },
  },
  {
    files: ["**/*.js"],
    languageOptions: { sourceType: jsSourceType() },
  },
  {
    files: ["**/*.cjs"],
    languageOptions: { sourceType: "commonjs" },
  },
];

// Wie Node: .js ist nur bei "type": "module" in package.json ein ES-Modul. Ohne package.json
// (ESLint lädt diese Datei auch direkt aus .claude/templates/) gilt CommonJS.
function jsSourceType() {
  try {
    const url = new URL("./package.json", import.meta.url);
    const { type } = JSON.parse(readFileSync(url, "utf8"));
    return type === "module" ? "module" : "commonjs";
  } catch {
    return "commonjs";
  }
}
