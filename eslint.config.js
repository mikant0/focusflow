// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'coverage/*', '.expo/*'],
  },
  {
    rules: {
      // NFR-05: fonksiyon başına McCabe karmaşıklığı en fazla 10.
      complexity: ['error', 10],
    },
  },
]);
