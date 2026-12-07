// Lint rules for the frontend and the e2e tests: the recommended TypeScript set everywhere,
// the React Hooks and accessibility sets on the React code, and a cap on cyclomatic complexity.
// Prettier owns formatting, so its clashing rules are off.
import js from "@eslint/js";
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";
import jsxA11y from "eslint-plugin-jsx-a11y";
import prettier from "eslint-config-prettier";
import globals from "globals";

const reactFiles = ["frontend/src/**/*.{ts,tsx}"];

export default tseslint.config(
  { ignores: ["**/node_modules/", "frontend/dist/", "frontend/coverage/", "frontend/src/lib/api-types.ts"] },
  js.configs.recommended,
  tseslint.configs.recommended,
  { ...reactHooks.configs.flat.recommended, files: reactFiles },
  { ...jsxA11y.flatConfigs.recommended, files: reactFiles },
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: { complexity: ["error", 15] },
  },
  {
    // Playwright requires an object pattern, even `{}`, as a fixture's first parameter.
    files: ["e2e/**/*.ts"],
    rules: { "no-empty-pattern": ["error", { allowObjectPatternsAsParameters: true }] },
  },
  prettier,
);
