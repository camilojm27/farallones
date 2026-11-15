const { defineConfig, globalIgnores } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

// A plain semantic token is an accent, not a surface: filling a box with it
// leaves its own text at ~2.5:1. Fills take the *Subtle variant and their
// text takes *Text.
const semanticFill = {
  selector:
    'Property[key.name="backgroundColor"] > MemberExpression[object.name="c"][property.name=/^(danger|success|warning)$/]',
  message:
    'Fill with c.dangerSubtle / c.successSubtle / c.warningSubtle and set the text to the matching *Text token.',
};

// Screens and components take every color from the theme (useTheme /
// useThemedStyles), so light and dark stay in step. theme/__tests__ also
// scans for these.
const colorLiteralMessage = 'No color literals here: add or reuse a role in theme/tokens.ts and read it from useTheme().';
const colorLiterals = [
  { selector: 'Literal[value=/^#([0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/]', message: colorLiteralMessage },
  { selector: 'Literal[value=/rgba?\\(|hsla?\\(/]', message: colorLiteralMessage },
  { selector: 'TemplateElement[value.raw=/#[0-9a-fA-F]{6}\\b|rgba?\\(|hsla?\\(/]', message: colorLiteralMessage },
];

module.exports = defineConfig([
  globalIgnores(['dist/*', '.expo/*']),
  expoConfig,
  {
    rules: {
      // Colors belong to the active theme, never to a module-level constant:
      // a frozen value cannot follow the light/dark mode.
      'no-restricted-syntax': ['error', semanticFill],
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/constants/Colors', '**/constants/theme'],
              message:
                'Use useTheme() for inline colors and useThemedStyles(makeStyles) for StyleSheets.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['app/**/*.{ts,tsx}', 'components/**/*.{ts,tsx}'],
    ignores: ['**/__tests__/**'],
    rules: {
      'no-restricted-syntax': ['error', semanticFill, ...colorLiterals],
    },
  },
]);
