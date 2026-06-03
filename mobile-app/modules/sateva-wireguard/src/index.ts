import { NativeModule, requireOptionalNativeModule } from 'expo-modules-core';

export type WireGuardState =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'disconnecting'
  | 'error';

interface SatevaWireGuardNative extends NativeModule {
  configure(configContent: string): Promise<void>;
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  getState(): Promise<WireGuardState>;
}

const Native = requireOptionalNativeModule<SatevaWireGuardNative>('SatevaWireGuard');

const notAvailable = (): Promise<never> =>
  Promise.reject(new Error('SatevaWireGuard native module not available — use a dev/production build'));

export const WireGuard = {
  configure: (configContent: string): Promise<void> =>
    Native ? Native.configure(configContent) : notAvailable(),

  connect: (): Promise<void> =>
    Native ? Native.connect() : notAvailable(),

  disconnect: (): Promise<void> =>
    Native ? Native.disconnect() : notAvailable(),

  getState: (): Promise<WireGuardState> =>
    Native ? Native.getState() : notAvailable(),

  isAvailable: (): boolean => Native !== null,
};
