// Shared lint rules (research R12). They turn constitution rules into automatic checks:
// strict types (II), escaped user text and Mongoose-only data access (V), functional
// components, named exports and backend layering (VI).
// ESLint requires a default export here, so this file is exempt from import-x/no-default-export.
import tseslint from 'typescript-eslint';
import importX from 'eslint-plugin-import-x';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

const toolConfigFiles = [
  'eslint.config.js',
  'commitlint.config.js',
  '**/vite.config.ts',
  '**/vitest.config.ts',
];

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/build/**',
      '**/coverage/**',
      'packages/shared/src/api-types.ts',
      '.specify/**',
      '.claude/**',
    ],
  },

  ...tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    files: ['**/*.{js,mjs,cjs}'],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: { globals: globals.node },
  },

  {
    plugins: { 'import-x': importX },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      // Express recognizes an error handler by its four parameters, so unused ones are named `_x`.
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' },
      ],
      'import-x/no-default-export': 'error',
      'no-restricted-imports': [
        'error',
        {
          paths: [{ name: 'mongodb', message: 'Use Mongoose models only (constitution V).' }],
        },
      ],
    },
  },
  {
    files: toolConfigFiles,
    rules: { 'import-x/no-default-export': 'off' },
  },

  {
    files: ['frontend/**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks },
    languageOptions: { globals: globals.browser },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'no-restricted-syntax': [
        'error',
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
          message: 'User text must be escaped (constitution V).',
        },
        {
          selector: 'ClassDeclaration, ClassExpression',
          message: 'Use functional components and plain functions (constitution VI).',
        },
      ],
    },
  },

  {
    files: ['backend/**/*.ts'],
    languageOptions: { globals: globals.node },
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "MemberExpression[object.property.name='connection'][property.name='db']",
          message: 'Do not use the native driver; use Mongoose models (constitution V).',
        },
        {
          selector: "CallExpression[callee.property.name='collection']",
          message: 'Do not use raw collections; use Mongoose models (constitution V).',
        },
      ],
    },
  },
  {
    // Mongoose schema definitions are plain object literals by design; this rule treats them as
    // misused class instances (SchemaTypeOptions), which is a false positive here.
    files: ['backend/src/models/**/*.ts'],
    rules: { '@typescript-eslint/no-unsafe-class-instance-assignment': 'off' },
  },
  {
    files: ['backend/src/routes/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [{ name: 'mongodb', message: 'Use Mongoose models only (constitution V).' }],
          patterns: [
            {
              group: ['**/models/**'],
              message: 'Routes call services, never models (constitution VI).',
            },
          ],
        },
      ],
    },
  },
);
