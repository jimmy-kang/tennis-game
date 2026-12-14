// @ts-check
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: ['**/dist/**', '**/coverage/**', '**/node_modules/**'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  // 程式風格：函式一律用 arrow function。
  // 例外：class 的方法和 constructor（例如 Phaser 場景的 create()）；
  // generator 沒有 arrow 寫法，寫成 const gen = function* () {}
  {
    rules: {
      'func-style': ['error', 'expression'],
      'no-restricted-syntax': [
        'error',
        {
          selector:
            'FunctionExpression[generator=false]:not(MethodDefinition > FunctionExpression):not(Property[method=true] > FunctionExpression)',
          message: '請改用 arrow function。',
        },
      ],
    },
  },
  {
    files: ['*.js', '*.mjs', '*.cjs'],
    languageOptions: {
      globals: globals.node,
    },
  },

  // apps/web
  {
    files: ['apps/web/**/*.{ts,tsx}'],
    languageOptions: {
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
    },
    rules: reactHooks.configs.recommended.rules,
  },
  // 架構原則 9：React 介面不能直接使用 Phaser。
  // 唯一例外是 game/mount（GameCanvas 用它建立和銷毀遊戲）
  {
    files: ['apps/web/src/ui/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [{ name: 'phaser', message: 'React 不能直接使用 Phaser，請透過 store/。' }],
          patterns: [
            {
              regex: '(^|/)game/(?!mount$)',
              message: 'React 不能 import game/，請透過 store/。只有 game/mount 例外。',
            },
          ],
        },
      ],
    },
  },
  // 架構原則 9、10：Phaser 不能使用 React 和路由，也不能 import ui/
  {
    files: ['apps/web/src/game/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'react', message: 'Phaser 不能使用 React，請透過 store/。' },
            { name: 'react-dom', message: 'Phaser 不能使用 React，請透過 store/。' },
            { name: 'react-router', message: 'Phaser 不讀路由，請透過 store/。' },
          ],
          patterns: [{ regex: '(^|/)ui(/|$)', message: 'Phaser 不能 import ui/，請透過 store/。' }],
        },
      ],
    },
  },
  prettier,
);
