module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      ['babel-preset-expo', { jsxImportSource: 'nativewind' }],
      'nativewind/babel',
    ],
    plugins: [
      // Drizzle: import .sql migration files as strings.
      ['inline-import', { extensions: ['.sql'] }],
      // Reanimated v4 worklets — MUST be the last plugin in the list.
      'react-native-worklets/plugin',
    ],
  };
};
