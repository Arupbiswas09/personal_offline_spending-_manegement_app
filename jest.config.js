/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  // Only *.test/*.spec files are tests; helper modules in __tests__ are ignored.
  testMatch: ['**/?(*.)+(spec|test).[jt]s?(x)'],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@unimodules/.*|unimodules|sentry-expo|native-base|react-native-svg|nativewind|react-native-css-interop|drizzle-orm|@shopify/.*|react-native-reanimated|react-native-worklets|@bottom-tabs/.*|react-native-bottom-tabs|react-native-gesture-handler|react-native-mmkv))',
  ],
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/**/__tests__/**',
    '!src/**/*.types.ts',
  ],
  // Coverage thresholds are enforced only when running with --coverage.
  coverageThreshold: {
    './src/lib/': {
      branches: 85,
      functions: 90,
      lines: 90,
      statements: 90,
    },
  },
};
