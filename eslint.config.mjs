import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import betterTailwind from 'eslint-plugin-better-tailwindcss';
import { isPropertyReadonlyInType } from 'ts-api-utils';
import tseslint from 'typescript-eslint';

const readonlyComponentProps = {
  meta: {
    type: 'problem',
    schema: [],
    messages: { mutable: 'Mark component props as readonly or wrap their type in Readonly.' },
  },
  create(context) {
    const { program, esTreeNodeToTSNodeMap } = context.sourceCode.parserServices;
    const checker = program.getTypeChecker();

    const checkProps = (node) => {
      const name = node.id?.name ?? node.parent.id?.name;
      const [props] = node.params;
      if (!/^[A-Z]/.test(name ?? '') || !props) return;

      const type = checker.getTypeAtLocation(esTreeNodeToTSNodeMap.get(props));
      const variants = type.isUnion() ? type.types : [type];
      const hasMutableProps = variants.some((variant) =>
        checker
          .getPropertiesOfType(variant)
          .some((property) => !isPropertyReadonlyInType(variant, property.escapedName, checker)),
      );
      if (hasMutableProps) context.report({ node: props, messageId: 'mutable' });
    };

    return {
      FunctionDeclaration: checkProps,
      'VariableDeclarator > :matches(ArrowFunctionExpression, FunctionExpression)': checkProps,
    };
  },
};

export default defineConfig([
  globalIgnores(['dist/**', 'node_modules/**', 'build/**', 'coverage/**']),
  js.configs.recommended,
  ...tseslint.configs.recommended,
  reactHooks.configs.flat.recommended,
  {
    files: ['**/*.tsx'],
    languageOptions: {
      parserOptions: { projectService: true },
    },
    plugins: { tessera: { rules: { 'readonly-component-props': readonlyComponentProps } } },
    rules: {
      'tessera/readonly-component-props': 'error',
    },
  },
  {
    files: ['**/*.{ts,tsx,js,jsx}'],
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    plugins: {
      'better-tailwindcss': betterTailwind,
    },
    settings: {
      'better-tailwindcss': {
        entryPoint: 'src/globals.css',
      },
    },
    rules: {
      'better-tailwindcss/enforce-shorthand-classes': 'warn',
      'better-tailwindcss/no-duplicate-classes': 'warn',
    },
  },
]);
