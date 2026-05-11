import * as SecureStore from 'expo-secure-store';

const PENDING_PAYPAL_ORDER_KEY = 'sateva-mobile-pending-paypal-order';

export const loadPendingPayPalOrderId = async (): Promise<string | null> => {
  return SecureStore.getItemAsync(PENDING_PAYPAL_ORDER_KEY);
};

export const savePendingPayPalOrderId = async (providerOrderId: string): Promise<void> => {
  await SecureStore.setItemAsync(PENDING_PAYPAL_ORDER_KEY, providerOrderId);
};

export const clearPendingPayPalOrderId = async (): Promise<void> => {
  await SecureStore.deleteItemAsync(PENDING_PAYPAL_ORDER_KEY);
};
