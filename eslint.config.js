const { defineConfig, globalIgnores } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  globalIgnores(['dist/*', '.expo/*']),
  expoConfig,
  {
    rules: {
      // Colors belong to the active theme, never to a module-level constant:
      // a frozen palette cannot follow the user's Aventura/Sobrio choice.
      // A plain semantic token is an accent, not a surface: filling a box
      // with it leaves its own text at ~2.5:1. Fills take the *Subtle
      // variant and their text takes *Text.
      'no-restricted-syntax': [
        'error',
        {
          selector:
            'Property[key.name="backgroundColor"] > MemberExpression[object.name="c"][property.name=/^(danger|success|warning)$/]',
          message:
            'Fill with c.dangerSubtle / c.successSubtle / c.warningSubtle and set the text to the matching *Text token.',
        },
      ],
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
]);
