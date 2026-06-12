import { ExpoConfig, ConfigContext } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Sakina',
  slug: 'sakina',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'sakina',
  userInterfaceStyle: 'dark',
  ios: {
    supportsTablet: false,
    bundleIdentifier: 'com.sakina.app',
    infoPlist: {
      NSLocationWhenInUseUsageDescription:
        'نحتاج لموقعك لحساب أوقات الصلاة والقبلة بدقة',
      NSLocationAlwaysUsageDescription:
        'نحتاج لموقعك لإرسال إشعارات أوقات الصلاة',
    },
  },
  android: {
    adaptiveIcon: {
      foregroundImage: './assets/images/android-icon-foreground.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
      backgroundColor: '#0A1628',
    },
    predictiveBackGestureEnabled: false,
    package: 'com.sakina.app',
    permissions: [
      'ACCESS_FINE_LOCATION',
      'ACCESS_COARSE_LOCATION',
      'RECEIVE_BOOT_COMPLETED',
      'VIBRATE',
      'SCHEDULE_EXACT_ALARM',
    ],
  },
  web: {
    output: 'static',
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
    [
      'expo-splash-screen',
      {
        backgroundColor: '#0A1628',
        android: {
          image: './assets/images/splash-icon.png',
          imageWidth: 76,
        },
      },
    ],
    [
      'expo-notifications',
      {
        // Accent color for the notification small-icon tint on Android
        color: '#20B2AA',
        // Bundles the athan sounds into android/app/src/main/res/raw so
        // notification `sound: "<name>.m4a"` resolves in dev/prod builds.
        sounds: [
          './assets/sounds/makkah.m4a',
          './assets/sounds/madinah.m4a',
          './assets/sounds/fajr_special.m4a',
        ],
      },
    ],
    [
      'expo-location',
      {
        locationAlwaysAndWhenInUsePermission:
          'نحتاج لموقعك لحساب أوقات الصلاة والقبلة',
      },
    ],
    [
      'expo-audio',
      {
        microphonePermission: false,
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
  extra: {
    eas: {
      projectId: '0451d538-9c64-451f-bb83-f8541ec6ce1a',
    },
  },
});
