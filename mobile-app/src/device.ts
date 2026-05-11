import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as SecureStore from 'expo-secure-store';

const DEVICE_ID_KEY = 'sateva-mobile-device-id';

const generateDeviceId = () => {
  const seed = Device.osInternalBuildId || Device.modelId || Device.deviceName || Platform.OS;
  const normalizedSeed = seed.replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase();
  const randomPart = Math.random().toString(36).slice(2, 10);
  return `${Platform.OS}-${normalizedSeed}-${randomPart}`;
};

const getOrCreateDeviceId = async () => {
  const existing = await SecureStore.getItemAsync(DEVICE_ID_KEY);
  if (existing) {
    return existing;
  }

  const created = generateDeviceId();
  await SecureStore.setItemAsync(DEVICE_ID_KEY, created);
  return created;
};

export const buildDevicePayload = async () => ({
  external_device_id: await getOrCreateDeviceId(),
  device_name: Device.deviceName || null,
  manufacturer: Device.manufacturer || null,
  model: Device.modelName || 'Unknown Device',
  platform: Platform.OS,
  os_version: Device.osVersion || Platform.Version?.toString() || 'unknown',
  app_version: '1.0.0',
  push_token: null
});
