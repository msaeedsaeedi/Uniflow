import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/*
 * Colours come from the design tokens (docs ch. 5, ADR-041): bg-success, text-destructive,
 * border-input, ... A raw Tailwind palette class (bg-amber-50, text-emerald-800) skips the
 * tokens, so it ignores the scheme and the contrast checks.
 */
const RAW_PALETTE =
  /\b(bg|text|border|ring|fill|stroke|from|to|via|outline|decoration|divide|shadow|accent|caret)-(red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone)-\d{2,3}\b/;
const uniflow = {
  rules: {
    "no-raw-palette": {
      meta: {
        type: "suggestion",
        messages: { raw: "Use a semantic colour token (bg-success, text-destructive, border-input, ...) instead of a raw palette colour: docs ch. 5, design system." },
      },
      create(context) {
        const check = (node, text) => RAW_PALETTE.test(text) && context.report({ node, messageId: "raw" });
        return {
          Literal: (node) => typeof node.value === "string" && check(node, node.value),
          TemplateElement: (node) => check(node, node.value.raw),
        };
      },
    },
  },
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // A transaction holds one connection, and pg@9 drops its queue for concurrent queries on one
  // client: run queries on `tx` one after another (issue #95, docs ch. 7). Promise.all on `db`
  // is fine, since the pool spreads it over connections.
  {
    files: ["src/**/*.ts", "src/**/*.tsx"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "CallExpression[callee.object.name='Promise'][callee.property.name=/^(all|allSettled|any|race)$/] Identifier[name='tx']",
          message: "Don't run queries on a transaction client concurrently: await them one after another (issue #95, docs ch. 7).",
        },
      ],
    },
  },
  {
    files: ["src/**/*.ts", "src/**/*.tsx"],
    plugins: { uniflow },
    rules: { "uniflow/no-raw-palette": "error" },
  },
  // Screens not yet moved to the design system (#58): each slice takes its files off this list.
  {
    files: [
      "src/app/(app)/admin/page.tsx",
      "src/app/(app)/courses/[[]courseId]/assignments/[[]assignmentId]/page.tsx",
      "src/app/(app)/courses/[[]courseId]/manage/assignments/assignment-form.tsx",
      "src/app/(app)/courses/[[]courseId]/manage/assignments/[[]assignmentId]/availability-planner.tsx",
      "src/app/(app)/courses/[[]courseId]/manage/assignments/[[]assignmentId]/evaluate/[[]studentId]/page.tsx",
      "src/app/(app)/courses/[[]courseId]/manage/assignments/[[]assignmentId]/mark/marking-sheet.tsx",
      "src/app/(app)/courses/[[]courseId]/manage/assignments/[[]assignmentId]/page.tsx",
      "src/app/(app)/courses/[[]courseId]/manage/assignments/[[]assignmentId]/slot-table.tsx",
      "src/app/(app)/courses/[[]courseId]/manage/page.tsx",
      "src/app/(app)/courses/[[]courseId]/manage/review/page.tsx",
      "src/app/(app)/error.tsx",
      "src/app/(app)/notifications/page.tsx",
      "src/app/(app)/platform/insights/page.tsx",
      "src/components/booking-stage.tsx",
      "src/components/demo-day.tsx",
    ],
    rules: { "uniflow/no-raw-palette": "off" },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    ".next-e2e/**",
    // Generated from src/sw (#188).
    "public/sw.js",
    "test-results/**",
    "playwright-report/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "src/generated/**",
  ]),
]);

export default eslintConfig;
