import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    rules: {
      // 未定義の変数は TypeScript が型チェックで検出する。
      // ESLint の no-undef は型（React.CSSProperties など）やDOMの型（RequestInit）を誤検出するため使わない
      "no-undef": "off",
      // 型だけの import を誤検出しない TypeScript 版を使う
      "no-unused-vars": "off",
      "@typescript-eslint/no-unused-vars": "error",
      // 日本語のコメントや文字列の全角スペースは意図して使っているので許可する
      "no-irregular-whitespace": ["error", { skipComments: true, skipStrings: true, skipTemplates: true, skipJSXText: true }],
    },
  },
])
