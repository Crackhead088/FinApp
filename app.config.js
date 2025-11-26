module.exports = function (config) {
  return {
    ...config,
    plugins: [
      ...(config.plugins || []),
      [
        'expo-build-properties',
        {
          ios: {
            useFrameworks: 'static',
          },
        },
      ],
    ],
  };
};

