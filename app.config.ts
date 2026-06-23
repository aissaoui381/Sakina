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
      // SCHEDULE_EXACT_ALARM covers API 31–32; on API 33+ it's revocable and not
      // auto-granted. USE_EXACT_ALARM is auto-granted for alarm-clock-class apps
      // (prayer reminders qualify) and is what keeps exact athan alarms firing on
      // Android 14+. Requires the Play Console "exact alarm" use-case declaration.
      'SCHEDULE_EXACT_ALARM',
      'USE_EXACT_ALARM',
      // Reliability: let the device wake to fire the exact athan alarm, show the
      // full-screen athan over the lock screen, post on Android 13+, and keep the
      // playback service alive while the athan sounds.
      'WAKE_LOCK',
      'USE_FULL_SCREEN_INTENT',
      'POST_NOTIFICATIONS',
      'FOREGROUND_SERVICE',
    ],
    // Durably strip permissions some libs (e.g. expo-audio) merge in but we don't
    // use. Expo emits `tools:node="remove"` for each on every prebuild, so these
    // survive `expo prebuild --clean` (unlike hand edits to AndroidManifest.xml).
    // RECORD_AUDIO: playback only, no mic. SYSTEM_ALERT_WINDOW: lock-screen athan
    // uses USE_FULL_SCREEN_INTENT, not draw-over-apps (overlay/clickjacking risk).
    blockedPermissions: [
      'android.permission.RECORD_AUDIO',
      'android.permission.SYSTEM_ALERT_WINDOW',
    ],
  },
  web: {
    output: 'static',
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
    // Midnight/boot backstop: re-extends the rolling 7-day athan schedule even
    // if the user hasn't opened the app in a week. See lib/backgroundReschedule.ts.
    'expo-background-task',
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
