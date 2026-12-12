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

// @ceraph/npm-install-staging-blocklist
{
// Explicit manual integration: preserve the existing export's lifecycle.
const ceraphOriginalExport = module.exports;
const ceraphApplyConfig = (config) => {
  if (!config || typeof config !== "object" || Array.isArray(config)) {
    throw new TypeError("Ceraph Metro integration requires a configuration object.");
  }
  let ceraphResolved = config;
const ceraphMetroConfig = ceraphResolved;
const ceraphInstallStaging =
  /(?:^|[\\/])node_modules[\\/]@ceraph[\\/]\.react-native-mcp-[^\\/]+(?:[\\/]|$)/;
const ceraphRuntimeErrors = /(?:^|[\\/])\.rn-errors\.json$/;
const ceraphRecordedRuns = /(?:^|[\\/])\.ceraph[\\/]recorded-runs(?:[\\/]|$)/;
const ceraphExistingResolver = ceraphMetroConfig.resolver || {};
const ceraphExistingBlockList = ceraphExistingResolver.blockList;
ceraphResolved = {
  ...ceraphMetroConfig,
  resolver: {
    ...ceraphExistingResolver,
    blockList: [
  ...(Array.isArray(ceraphExistingBlockList)
    ? ceraphExistingBlockList
    : ceraphExistingBlockList
      ? [ceraphExistingBlockList]
      : []),
  ceraphInstallStaging,
  ceraphRuntimeErrors,
  ceraphRecordedRuns,
    ],
  },
};
ceraphResolved = require("@ceraph/react-native-mcp/metro-config").withCeraphMetroConfig(ceraphResolved, ceraphResolved.projectRoot ?? __dirname);
  return ceraphResolved;
};
const ceraphResolveConfig = (config) =>
  config && typeof config.then === "function"
    ? Promise.resolve(config).then(ceraphApplyConfig)
    : ceraphApplyConfig(config);
module.exports = typeof ceraphOriginalExport === "function"
  ? function (...args) { return ceraphResolveConfig(Reflect.apply(ceraphOriginalExport, this, args)); }
  : ceraphResolveConfig(ceraphOriginalExport);
}
// @ceraph/end-npm-install-staging-blocklist
