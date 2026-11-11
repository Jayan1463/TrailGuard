const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');
const config = getDefaultConfig(__dirname);
// GeoTIFF's Node entry imports worker_threads/fs. The bundled browser decoder
// supports ArrayBuffer inputs without Node or workers; readRasters uses no Pool.
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'geotiff') {
    return { type: 'sourceFile', filePath: path.join(__dirname, 'node_modules/geotiff/dist-browser/geotiff.js') };
  }
  return context.resolveRequest(context, moduleName, platform);
};
module.exports = config;
