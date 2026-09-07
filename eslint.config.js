const { defineConfig, globalIgnores } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  globalIgnores(['dist/*', '.expo/*']),
  expoConfig,
  {
    rules: {
      // Colors belong to the active theme, never to a module-level constant:
      // a frozen palette cannot follow the user's Aventura/Sobrio choice.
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
