module.exports = {
  testEnvironment: 'node',
  testMatch: ['<rootDir>/src/shared/firestore.rules.test.ts'],
  transform: {
    '^.+\\.[jt]sx?$': [
      'babel-jest',
      {
        presets: [[require.resolve('@babel/preset-typescript')]],
        plugins: [[require.resolve('@babel/plugin-transform-modules-commonjs')]],
      },
    ],
  },
};
