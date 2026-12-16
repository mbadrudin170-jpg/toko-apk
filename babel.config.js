module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [['./babel-plugin-lokasi-log', { projectRoot: process.cwd() }]],
  };
};
