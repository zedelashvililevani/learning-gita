import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiUrl, authenticatedFetch, supabase } from './auth';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Alert, AppState, Linking, Platform } from 'react-native';

async function openNotificationSettings() {
  try {
    const androidPackage = Constants.expoConfig?.android?.package;
    if (Platform.OS === 'android' && androidPackage) {
      await Linking.sendIntent('android.settings.APP_NOTIFICATION_SETTINGS', [
        { key: 'android.provider.extra.APP_PACKAGE', value: androidPackage },
      ]);
      return;
    }
    if (Platform.OS === 'ios') {
      await Linking.openURL('app-settings:notifications');
      return;
    }
  } catch {
    // Some devices only support the general app settings page.
  }
  await Linking.openSettings();
}

function confirmNotificationSettings() {
  Alert.alert('Notifications are off', 'Open settings to enable notifications for this app?', [
    { text: 'No', style: 'cancel' },
    {
      text: 'Yes',
      onPress: () => {
        const subscription = AppState.addEventListener('change', state => {
          if (state !== 'active') return;
          subscription.remove();
          void logPushTokens(false).catch(error => console.warn('Push registration failed:', error));
        });
        void openNotificationSettings().catch(() => {
          subscription.remove();
          Alert.alert('Could not open settings', 'Open your device settings and enable notifications for this app.');
        });
      },
    },
  ]);
}

export async function logPushTokens(promptIfDisabled = true) {
  if (Platform.OS !== 'ios' && Platform.OS !== 'android') return;
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return;

  const notifications = await import('expo-notifications');
  notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false,
    }),
  });
  if (Platform.OS === 'android') {
    await notifications.setNotificationChannelAsync('default', {
      name: 'Default',
      importance: notifications.AndroidImportance.MAX,
    });
  }

  let permission = await notifications.getPermissionsAsync();
  if (!permission.granted && permission.canAskAgain && promptIfDisabled) {
    permission = await notifications.requestPermissionsAsync();
  }
  if (!permission.granted) {
    if (promptIfDisabled) confirmNotificationSettings();
    return;
  }

  const devicePushToken = await notifications.getDevicePushTokenAsync();
  if (Platform.OS === 'android') console.log('FCM device token:', devicePushToken.data);

  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) throw new Error('Missing EAS project ID.');
  const token = await notifications.getExpoPushTokenAsync({ projectId, devicePushToken });
  console.log('Expo push token:', token.data);
  const { data } = await supabase.auth.getSession();
  if (!data.session) return;
  await AsyncStorage.setItem('registered-expo-token', token.data);
  await updatePushDevice('POST', token.data);

}

async function updatePushDevice(method: 'POST' | 'DELETE', token: string) {
  const response = await authenticatedFetch(apiUrl + '/push-device', {
    method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token }),
  });
  if (!response.ok) throw new Error('Could not update this device’s notification registration.');
}

export async function unregisterPushDevice() {
  const token = await AsyncStorage.getItem('registered-expo-token');
  if (token) {
    await updatePushDevice('DELETE', token);
    await AsyncStorage.removeItem('registered-expo-token');
  }
}
