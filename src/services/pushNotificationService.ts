import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { apiClient } from '../api/client';
import { navigationRef } from '../navigation/navigationRef';

let handlerConfigured = false;
let registeredThisSession = false;

function ensureNotificationHandler() {
  if (handlerConfigured) return;
  handlerConfigured = true;
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
      }),
    });
  } catch {
    // Ignore in environments without native notification module
  }
}

export async function registerDriverPushToken(): Promise<string | null> {
  if (registeredThisSession) return null;
  ensureNotificationHandler();

  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('vigil-dispatch', {
        name: 'Vigil Dispatch & Tour Alerts',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#E8732A',
      });
    }

    if (!Device.isDevice) {
      return null;
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      return null;
    }

    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ||
      Constants.easConfig?.projectId ||
      'c999d55d-9da3-4bfc-a214-2b2bc55726d7';

    const tokenData = await Notifications.getExpoPushTokenAsync({ projectId });
    const pushToken = tokenData.data;

    if (pushToken) {
      await apiClient.post('/driver/push-token', { pushToken });
      registeredThisSession = true;
      return pushToken;
    }
  } catch (err) {
    console.warn('[Push] Failed to register Expo push token:', err);
  }
  return null;
}

export async function unregisterDriverPushToken(): Promise<void> {
  registeredThisSession = false;
  try {
    await apiClient.post('/driver/push-token', { pushToken: null });
  } catch {
    // Best effort on sign-out
  }
}

export function setupPushNotificationListeners(): () => void {
  ensureNotificationHandler();
  let sub: { remove: () => void } | null = null;

  try {
    sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data as { bookingId?: string } | undefined;
      if (!navigationRef.isReady()) return;

      if (data?.bookingId && typeof data.bookingId === 'string') {
        navigationRef.navigate('ActiveTour', { bookingId: data.bookingId });
      } else {
        navigationRef.navigate('Dashboard');
      }
    });
  } catch {
    // Ignore when native module unavailable
  }

  return () => {
    try {
      sub?.remove();
    } catch {
      // Ignore cleanup error
    }
  };
}
