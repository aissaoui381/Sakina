module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      ['babel-preset-expo', { jsxImportSource: 'nativewind' }],
    ],
    plugins: [
      // Required by react-native-reanimated v4 — MUST be listed last.
      'react-native-worklets/plugin',
    ],
  };
};
