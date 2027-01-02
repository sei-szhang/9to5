import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import requireExportDoc from "./tools/eslint/require-export-doc.js";

/** Browser globals that pure domain modules must not touch (doc 10 §2). */
const DOM_GLOBALS = [
  "window",
  "document",
  "navigator",
  "localStorage",
  "sessionStorage",
  "indexedDB",
  "fetch",
  "XMLHttpRequest",
  "Worker",
  "requestAnimationFrame",
  "performance",
].map((name) => ({ name, message: "Domain modules are DOM-free; use a port (doc 02 §4)." }));

/** Nondeterminism sources banned outside core/rng and platform (doc 02 §8). */
const NONDETERMINISM = [
  { object: "Math", property: "random", message: "Use core/rng (NFR-DET-01)." },
  { object: "Date", property: "now", message: "Use ClockPort (doc 02 §8)." },
];

export default tseslint.config(
  {
    ignores: [
      "dist/",
      "coverage/",
      "test-output/",
      "node_modules/",
      "fixtures/",
      "content/",
      "docs/",
    ],
  },
  js.configs.recommended,
  {
    files: ["**/*.{ts,tsx}"],
    extends: [...tseslint.configs.strictTypeChecked, ...tseslint.configs.stylisticTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
      globals: { ...globals.browser },
    },
    plugins: { local: { rules: { "require-export-doc": requireExportDoc } } },
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      "@typescript-eslint/no-floating-promises": "error",
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true }],
      "no-restricted-properties": ["error", ...NONDETERMINISM],
      complexity: ["warn", 15],
      "max-lines-per-function": ["warn", { max: 80, skipBlankLines: true, skipComments: true }],
      "local/require-export-doc": "error",
    },
  },
  {
    files: ["src/{core,plan,world,sim,content,rules}/**/*.ts"],
    rules: { "no-restricted-globals": ["error", ...DOM_GLOBALS] },
  },
  {
    files: ["src/core/rng/**", "src/platform/**"],
    rules: { "no-restricted-properties": "off" },
  },
  {
    files: ["**/*.test.ts", "test/**/*.ts"],
    rules: {
      "max-lines-per-function": "off",
      complexity: "off",
      "local/require-export-doc": "off",
      "@typescript-eslint/no-non-null-assertion": "off",
    },
  },
  {
    files: ["**/*.{js,mjs,cjs}"],
    languageOptions: { globals: { ...globals.node } },
  },
  {
    // The world builder; drawings (art.mjs, props.mjs, pixel.mjs) are long lists of shapes.
    files: ["tools/worlds/*.mjs", "tools/worlds/kit/**"],
    ignores: ["tools/worlds/props.mjs", "tools/worlds/pixel.mjs", "tools/worlds/glb.mjs"],
    rules: {
      complexity: ["warn", 15],
      "max-lines-per-function": ["warn", { max: 80, skipBlankLines: true, skipComments: true }],
    },
  },
);
