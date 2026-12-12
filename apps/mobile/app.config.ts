import type { ExpoConfig } from 'expo/config';

const allowLocalHttp = process.env.ALLOW_INSECURE_LOCAL_HTTP === 'true';
const config: ExpoConfig = {
  name: 'Personal Finance',
  slug: 'personal-finance',
  version: '0.1.0',
  scheme: 'personalfinance',
  platforms: ['android', 'ios'],
  android: { package: 'com.example.personalfinance' },
  ios: {
    bundleIdentifier: 'com.example.personalfinance',
    ...(allowLocalHttp ? { infoPlist: { NSAppTransportSecurity: { NSAllowsLocalNetworking: true } } } : {}),
  },
  plugins: [
    'expo-router',
    ['expo-build-properties', { android: { usesCleartextTraffic: allowLocalHttp } }],
  ],
};
export default config;
