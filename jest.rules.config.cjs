module.exports = {
  testEnvironment: 'node',
  maxWorkers: 1,
  testMatch: [
    '<rootDir>/src/shared/firestore.rules.test.ts',
    '<rootDir>/src/**/*.emulator.test.ts',
  ],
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
