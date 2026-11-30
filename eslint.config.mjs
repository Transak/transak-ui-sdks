import path from 'node:path';
import { configs as airbnb, helpers as airbnbHelpers } from 'eslint-config-airbnb-extended';
import tseslint from 'typescript-eslint';
import globals from 'globals';
import stylistic from '@stylistic/eslint-plugin';
import importX from 'eslint-plugin-import-x';
import reactPlugin from 'eslint-plugin-react';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';
import promise from 'eslint-plugin-promise';
import testingLibrary from 'eslint-plugin-testing-library';
import vitest from '@vitest/eslint-plugin';
import noRelativeImportPaths from 'eslint-plugin-no-relative-import-paths';
import prettier from 'eslint-config-prettier';
import oxlint from 'eslint-plugin-oxlint';

const tsconfigRootDir = import.meta.dirname;

const TS_FILES = ['**/*.ts', '**/*.tsx', '**/*.cts', '**/*.mts'];
const TEST_FILES = ['**/*.test.js', '**/*.test.jsx', '**/*.test.ts', '**/*.test.tsx'];

const STYLISTIC_RULES = {
  '@stylistic/lines-between-class-members': ['error', 'always'],
  '@stylistic/padding-line-between-statements': [
    'error',
    { blankLine: 'always', prev: ['const', 'let', 'var', 'function'], next: '*' },
    { blankLine: 'any', prev: ['const', 'let', 'var'], next: ['const', 'let', 'var'] },
    { blankLine: 'always', prev: '*', next: ['return', 'if', 'throw', 'function', 'try', 'interface', 'type', 'block-like'] },
  ],
};

const IMPORT_BASE_RULES = {
  'import/no-default-export': 'error',
  'import-x/no-extraneous-dependencies': 'off',
  'import-x/prefer-default-export': 'off',
  'import-x/no-useless-path-segments': ['error', { commonjs: true }],
};

const NO_RELATIVE_RULE = {
  'no-relative-import-paths/no-relative-import-paths': ['error', { allowSameFolder: true }],
};

const REACT_OFF_RULES = {
  'react/prop-types': 'off',
  'react/require-default-props': 'off',
  'react/jsx-uses-react': 'off',
  'react/react-in-jsx-scope': 'off',
  'react-hooks/exhaustive-deps': 'off',
};

const TS_CONSISTENCY_RULES = {
  '@typescript-eslint/consistent-type-definitions': ['error', 'type'],
  '@typescript-eslint/consistent-type-imports': 'error',
  '@typescript-eslint/consistent-type-exports': 'error',
  '@typescript-eslint/no-import-type-side-effects': 'error',
  'import-x/consistent-type-specifier-style': ['error', 'prefer-top-level'],
  '@typescript-eslint/no-floating-promises': 'off',
  '@typescript-eslint/prefer-nullish-coalescing': 'off',
  '@typescript-eslint/lines-between-class-members': 'off',
  '@typescript-eslint/no-throw-literal': 'off',
};

const NEW_RULES_DISABLED_REACT = Object.fromEntries(
  [
    'component-hook-factories',
    'config',
    'error-boundaries',
    'gating',
    'globals',
    'immutability',
    'incompatible-library',
    'preserve-manual-memoization',
    'purity',
    'refs',
    'set-state-in-effect',
    'set-state-in-render',
    'static-components',
    'unsupported-syntax',
    'use-memo',
  ].map((rule) => [`react-hooks/${rule}`, 'off']),
);

const UNUSED_VARS_OPTIONS = {
  vars: 'all',
  args: 'after-used',
  ignoreRestSiblings: true,
  argsIgnorePattern: '^_',
  caughtErrors: 'none',
};

const typeCheckedLayer = [...tseslint.configs.recommendedTypeChecked, ...tseslint.configs.stylisticTypeChecked].map((c) => ({
  ...c,
  files: TS_FILES,
}));

export default [
  {
    ignores: ['**/node_modules/**', '**/lib/**', '**/dist/**', '**/coverage/**', '**/.turbo/**'],
  },
  { name: 'transak/linter-options', linterOptions: { reportUnusedDisableDirectives: 'off' } },
  {
    name: 'transak/plugins',
    plugins: {
      '@stylistic': stylistic,
      'import-x': importX,
      import: importX,
      react: reactPlugin,
      'jsx-a11y': jsxA11y,
      'react-hooks': reactHooks,
      '@typescript-eslint': tseslint.plugin,
      'no-relative-import-paths': noRelativeImportPaths,
    },
  },
  ...airbnb.base.recommended,
  ...airbnb.base.typescript,
  ...airbnb.react.recommended,
  ...airbnb.react.typescript,
  ...typeCheckedLayer,
  {
    name: 'transak/language-options',
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      parserOptions: { ecmaVersion: 'latest', ecmaFeatures: { jsx: true } },
      globals: { ...globals.browser, ...globals.node },
    },
  },
  {
    name: 'transak/ts-language-options',
    files: TS_FILES,
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: { projectService: true, tsconfigRootDir, ecmaFeatures: { jsx: true } },
    },
  },
  {
    name: 'transak/import-resolver',
    settings: { 'import-x/resolver-next': [airbnbHelpers.createAutoTypeScriptImportResolver()] },
  },
  promise.configs['flat/recommended'],
  {
    name: 'transak/rules-common',
    rules: {
      ...REACT_OFF_RULES,
      ...IMPORT_BASE_RULES,
      'import-x/extensions': ['error', 'ignorePackages', { js: 'never', jsx: 'never', ts: 'never', tsx: 'never' }],
      ...NO_RELATIVE_RULE,
      ...STYLISTIC_RULES,
      ...NEW_RULES_DISABLED_REACT,
      'import-x/no-named-as-default-member': 'warn',
      'import-x/no-duplicates': 'warn',
      'import-x/no-named-as-default': 'warn',
      'no-unused-vars': ['error', UNUSED_VARS_OPTIONS],
      'react/jsx-props-no-spreading': ['error', { html: 'enforce', custom: 'enforce', explicitSpread: 'ignore', exceptions: [] }],
    },
  },
  {
    name: 'transak/rules-typescript',
    files: TS_FILES,
    rules: {
      ...TS_CONSISTENCY_RULES,
      'no-unused-vars': 'off',
      '@typescript-eslint/no-redeclare': 'error',
      '@typescript-eslint/no-dupe-class-members': 'error',
      '@typescript-eslint/no-unused-vars': ['error', UNUSED_VARS_OPTIONS],
    },
  },
  { ...vitest.configs.recommended, name: 'transak/vitest', files: TEST_FILES },
  { ...testingLibrary.configs['flat/react'], name: 'transak/testing-library', files: TEST_FILES },
  {
    name: 'transak/test-rules',
    files: TEST_FILES,
    rules: {
      '@typescript-eslint/consistent-type-imports': 'off',
      '@typescript-eslint/unbound-method': 'off',
      'vitest/consistent-test-it': ['error', { fn: 'it', withinDescribe: 'it' }],
      'vitest/no-conditional-expect': 'off',
    },
  },
  {
    name: 'transak/mock-and-dts',
    files: ['**/*.mock.ts', '**/*.d.ts'],
    rules: { '@typescript-eslint/consistent-type-imports': 'off' },
  },
  {
    name: 'transak/config-files',
    files: ['**/*.config.{js,cjs,mjs,ts,cts,mts}', '**/eslint.config.mjs'],
    rules: {
      'import/no-default-export': 'off',
      'no-relative-import-paths/no-relative-import-paths': 'off',
      'import-x/no-relative-packages': 'off',
    },
  },
  prettier,
  ...oxlint.buildFromOxlintConfigFile(path.join(import.meta.dirname, '.oxlintrc.json')),
];
