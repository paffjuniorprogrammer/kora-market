module.exports = ({ config }) => {
  const plugins = [...(config.plugins || [])];
  const mapsKey = process.env.GOOGLE_MAPS_API_KEY;

  if (mapsKey) {
    plugins.push(['react-native-maps', { androidGoogleMapsApiKey: mapsKey }]);
  }

  return { ...config, plugins };
};
