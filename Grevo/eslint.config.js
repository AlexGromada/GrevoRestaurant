import js from "@eslint/js";
import globals from "globals";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import jsxA11y from "eslint-plugin-jsx-a11y";
import prettierConfig from "eslint-config-prettier/flat";
import { defineConfig, globalIgnores } from "eslint/config";

// The plugin reports most accessibility problems as errors. Show them as warnings
// until the existing ones are fixed, keeping each rule's options.
const a11yRulesAsWarnings = {};
for (const [name, config] of Object.entries(jsxA11y.flatConfigs.recommended.rules)) {
    // A rule is either "error" or ["error", options]
    const [severity, ...options] = Array.isArray(config) ? config : [config];
    a11yRulesAsWarnings[name] = severity === "off" ? "off" : ["warn", ...options];
}

export default defineConfig([
    globalIgnores(["dist"]),
    {
        files: ["**/*.{js,jsx}"],
        extends: [
            js.configs.recommended,
            react.configs.flat.recommended,
            react.configs.flat["jsx-runtime"],
            reactHooks.configs.flat.recommended,
            reactRefresh.configs.vite,
            jsxA11y.flatConfigs.recommended,
        ],
        languageOptions: {
            ecmaVersion: 2020,
            globals: globals.browser,
            parserOptions: {
                ecmaVersion: "latest",
                ecmaFeatures: { jsx: true },
                sourceType: "module",
            },
        },
        settings: {
            react: { version: "detect" },
        },
        rules: {
            ...a11yRulesAsWarnings,
            "no-unused-vars": ["error", { varsIgnorePattern: "^[A-Z_]", argsIgnorePattern: "^_" }],
            // React 19 ignores propTypes, so requiring them has no effect
            "react/prop-types": "off",
            // Allow quotes and apostrophes in text, but catch a stray > or }
            "react/no-unescaped-entities": ["error", { forbid: [">", "}"] }],
        },
    },
    // Must stay last: turns off rules that could conflict with Prettier
    prettierConfig,
]);
