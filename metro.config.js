const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */
const config = {
  resolver: {
    // Native build outputs can overwhelm Metro's Windows directory watcher.
    blockList: [
      /[/\\](?:android|ios)[/\\](?:build|\.gradle|\.cxx|Pods)(?:[/\\].*)?$/,
      /[/\\]android[/\\]app[/\\](?:build|\.cxx)(?:[/\\].*)?$/,
      /[/\\]\.git(?:[/\\].*)?$/,
    ],
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
