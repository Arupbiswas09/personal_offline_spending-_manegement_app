const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Allow Drizzle to import generated .sql migration files via metro.
config.resolver.sourceExts.push('sql');

module.exports = withNativeWind(config, { input: './global.css' });
