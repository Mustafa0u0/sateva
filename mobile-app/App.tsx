import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  View,
  useColorScheme
} from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import {
  ActivityIndicator,
  Checkbox,
  Divider,
  Icon,
  Modal,
  PaperProvider,
  Portal,
  Snackbar,
  Text,
  TextInput
} from 'react-native-paper';
import {
  ApiError,
  MobileDevice,
  MobileSession,
  PackageItem,
  PurchaseItem,
  UsageSession,
  mobileApi
} from './src/api/client';
import { buildDevicePayload } from './src/device';
import { SupportedLanguage, getTranslations, languageLocales, languageOptions } from './src/i18n';
import { ResolvedLocation, captureResolvedLocation, formatLocationLabel } from './src/location';
import {
  clearPendingPayPalOrderId,
  loadPendingPayPalOrderId,
  savePendingPayPalOrderId
} from './src/storage/pendingPayment';
import { clearSession, loadSession, saveSession } from './src/storage/session';
import {
  LoginFormState,
  RegisterFormState,
  validateLoginForm,
  validateProfileForm,
  validateRegisterForm
} from './src/validation';
import { AppButton } from './src/components/ui/AppButton';
import { AppCard } from './src/components/ui/AppCard';
import { AppTextField } from './src/components/ui/AppTextField';
import { AppTabs, TabItem } from './src/components/ui/AppTabs';
import { EmptyState } from './src/components/ui/EmptyState';
import { InfoModal } from './src/components/ui/InfoModal';
import { LoadingSkeleton, SkeletonCard } from './src/components/ui/LoadingSkeleton';
import { MetricCard } from './src/components/ui/MetricCard';
import { StatusBadge } from './src/components/ui/StatusBadge';
import { AppTheme, createAppTheme } from './src/theme/paperTheme';
import { ThemeMode, radii, spacing, typography } from './src/theme/tokens';

type AuthScreen = 'welcome' | 'login' | 'register';
type AppTab = 'home' | 'packages' | 'vpn' | 'usage' | 'profile';
type FeedbackTone = 'success' | 'error' | 'info';
type PackageFilter = 'all' | 'free' | 'paid';

type DialogState = {
  visible: boolean;
  title: string;
  body: string;
  primaryLabel: string;
  onPrimary: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
};

const initialRegisterForm: RegisterFormState = {
  fullName: '',
  phone: '',
  email: '',
  pin: '',
  confirmPin: '',
  acceptTerms: false,
  acceptPrivacy: false,
  acceptLocation: false
};

const initialLoginForm: LoginFormState = {
  phone: '',
  pin: ''
};

const logoSource = require('./assets/sateva-logo.jpg');
const PAYPAL_RETURN_URL = 'satevamobile://payments/paypal/return';
const PAYPAL_CANCEL_URL = 'satevamobile://payments/paypal/cancel';

WebBrowser.maybeCompleteAuthSession();

const formatBytes = (bytes?: number | null) => {
  if (bytes === null || bytes === undefined || bytes <= 0) {
    return '0 B';
  }

  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** index;
  return `${value.toFixed(value >= 10 || index === 0 ? 0 : 1)} ${units[index]}`;
};

const formatDuration = (seconds: number) => {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  return [hrs, mins, secs].map((part) => String(part).padStart(2, '0')).join(':');
};

const mapDeviceLocation = (device?: MobileDevice | null): ResolvedLocation | null => {
  if (!device) {
    return null;
  }

  const label = formatLocationLabel({
    city: device.location_city,
    region: device.location_region,
    country: device.location_country,
    label: device.location_label
  });

  if (!label) {
    return null;
  }

  return {
    city: device.location_city,
    region: device.location_region,
    country: device.location_country,
    label
  };
};

const toAuthLocationPayload = (location?: ResolvedLocation | null) => {
  if (!location || location.latitude === undefined || location.longitude === undefined) {
    return null;
  }

  return {
    latitude: location.latitude,
    longitude: location.longitude,
    accuracy: location.accuracy,
    city: location.city,
    region: location.region,
    country: location.country,
    label: location.label
  };
};

const getStatusTone = (status?: string) => {
  const normalized = status?.toLowerCase() || '';

  if (normalized.includes('active')) {
    return 'success' as const;
  }

  if (normalized.includes('captured') || normalized.includes('paid') || normalized.includes('complete')) {
    return 'accent' as const;
  }

  if (normalized.includes('pending') || normalized.includes('created')) {
    return 'warning' as const;
  }

  if (normalized.includes('failed') || normalized.includes('cancel')) {
    return 'danger' as const;
  }

  return 'neutral' as const;
};

const translatePurchaseStatus = (
  status: string | undefined,
  t: ReturnType<typeof getTranslations>
) => {
  const normalized = status?.toLowerCase() || '';

  if (normalized === 'pending_approval') {
    return t.statusPendingApproval;
  }

  if (normalized === 'captured' || normalized === 'paid') {
    return t.statusCaptured;
  }

  if (normalized === 'activated' || normalized === 'active') {
    return t.statusActivated;
  }

  if (normalized === 'created') {
    return t.statusCreated;
  }

  if (normalized === 'failed') {
    return t.statusFailed;
  }

  if (normalized === 'cancelled' || normalized === 'canceled') {
    return t.statusCancelled;
  }

  return status || t.statusLabel;
};

const formatLocalizedDateTime = (value: string, language: SupportedLanguage) => {
  try {
    return new Date(value).toLocaleString(languageLocales[language] || 'en-US');
  } catch (error) {
    return new Date(value).toLocaleString();
  }
};

const extractQueryParam = (url: string, key: string) => {
  try {
    return new URL(url).searchParams.get(key);
  } catch (error) {
    const match = url.match(new RegExp(`[?&]${key}=([^&#]+)`));
    return match ? decodeURIComponent(match[1]) : null;
  }
};

const BackgroundScene = ({
  theme,
  floatValue,
  pulseValue
}: {
  theme: AppTheme;
  floatValue: Animated.Value;
  pulseValue: Animated.Value;
}) => {
  const topLift = floatValue.interpolate({
    inputRange: [0, 1],
    outputRange: [-10, 10]
  });
  const bottomLift = floatValue.interpolate({
    inputRange: [0, 1],
    outputRange: [8, -8]
  });
  const beamOpacity = pulseValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0.18, 0.44]
  });

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFillObject}>
      <LinearGradient
        colors={[...theme.custom.palette.heroGradient]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />
      <Animated.View
        style={[
          styles.backdropOrb,
          styles.backdropOrbTop,
          {
            backgroundColor:
              theme.custom.mode === 'dark' ? 'rgba(110, 166, 228, 0.12)' : 'rgba(47, 120, 200, 0.1)',
            borderColor: theme.custom.palette.borderStrong,
            transform: [{ translateY: topLift }]
          }
        ]}
      />
      <Animated.View
        style={[
          styles.backdropOrb,
          styles.backdropOrbBottom,
          {
            backgroundColor:
              theme.custom.mode === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.78)',
            borderColor: theme.custom.palette.border,
            transform: [{ translateY: bottomLift }]
          }
        ]}
      />
      <Animated.View
        style={[
          styles.backdropBeam,
          {
            backgroundColor:
              theme.custom.mode === 'dark' ? 'rgba(110, 166, 228, 0.28)' : 'rgba(47, 120, 200, 0.16)',
            opacity: beamOpacity
          }
        ]}
      />
      <View
        style={[
          styles.backdropFrame,
          {
            borderColor: theme.custom.mode === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.05)',
            backgroundColor: theme.custom.mode === 'dark' ? 'rgba(8, 18, 34, 0.08)' : 'rgba(255,255,255,0.18)'
          }
        ]}
      />
    </View>
  );
};

const AuthBadge = ({ theme, label }: { theme: AppTheme; label: string }) => (
  <View style={[styles.authBadge, { backgroundColor: theme.custom.palette.primarySoft }]}>
    <Text style={[styles.authBadgeText, { color: theme.custom.palette.primary }]}>{label}</Text>
  </View>
);

const ThemeToggle = ({
  theme,
  value,
  onChange,
  lightLabel,
  darkLabel
}: {
  theme: AppTheme;
  value: ThemeMode;
  onChange: (next: ThemeMode) => void;
  lightLabel: string;
  darkLabel: string;
}) => {
  const isDark = value === 'dark';

  return (
    <Pressable
      onPress={() => onChange(isDark ? 'light' : 'dark')}
      style={[
        styles.cornerControl,
        {
          backgroundColor: theme.custom.palette.glass,
          borderColor: theme.custom.palette.borderStrong
        }
      ]}
      accessibilityLabel={isDark ? darkLabel : lightLabel}
    >
      <Icon
        source={isDark ? 'weather-night' : 'white-balance-sunny'}
        size={18}
        color={isDark ? theme.custom.palette.primary : theme.custom.palette.info}
      />
    </Pressable>
  );
};

const LanguageButton = ({
  theme,
  value,
  onPress,
  label
}: {
  theme: AppTheme;
  value: SupportedLanguage;
  onPress: () => void;
  label: string;
}) => (
  <Pressable
    onPress={onPress}
    style={[
      styles.cornerControl,
      {
        backgroundColor: theme.custom.palette.glass,
        borderColor: theme.custom.palette.borderStrong
      }
    ]}
    accessibilityLabel={label}
  >
    <Icon source="translate" size={18} color={theme.custom.palette.primary} />
    <Text style={[styles.cornerControlLabel, { color: theme.custom.palette.textSecondary }]}>
      {value.toUpperCase()}
    </Text>
  </Pressable>
);

const LanguageDialog = ({
  theme,
  visible,
  value,
  onDismiss,
  onChange,
  title
}: {
  theme: AppTheme;
  visible: boolean;
  value: SupportedLanguage;
  onDismiss: () => void;
  onChange: (language: SupportedLanguage) => void;
  title: string;
}) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!visible) {
      setQuery('');
    }
  }, [visible]);

  const filteredOptions = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    if (!normalizedQuery) {
      return languageOptions;
    }

    return languageOptions.filter((option) => (
      option.label.toLowerCase().includes(normalizedQuery)
      || option.code.toLowerCase().includes(normalizedQuery)
    ));
  }, [query]);

  return (
    <Portal>
      <Modal visible={visible} onDismiss={onDismiss} dismissable contentContainerStyle={styles.languageModalWrap}>
        <AppCard variant="default" style={styles.languageModalCard}>
          <View style={styles.languageModalHeader}>
            <Text variant="titleLarge">{title}</Text>
            <Pressable onPress={onDismiss} style={styles.languageCloseButton}>
              <Icon source="close" size={18} color={theme.custom.palette.textSecondary} />
            </Pressable>
          </View>

          <TextInput
            mode="outlined"
            dense
            value={query}
            onChangeText={setQuery}
            placeholder="Search language"
            left={<TextInput.Icon icon="magnify" />}
            textColor={theme.custom.palette.textPrimary}
            outlineColor={theme.custom.palette.border}
            activeOutlineColor={theme.custom.palette.primary}
            placeholderTextColor={theme.custom.palette.textMuted}
            style={[styles.languageSearchInput, { backgroundColor: theme.custom.palette.surfaceMuted }]}
          />

          <FlatList
            data={filteredOptions}
            keyExtractor={(option) => option.code}
            style={styles.languageListScroll}
            contentContainerStyle={styles.languageModalList}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item: option }) => {
              const selected = option.code === value;

              return (
                <Pressable
                  key={option.code}
                  onPress={() => {
                    onChange(option.code);
                    onDismiss();
                  }}
                  style={[
                    styles.languageOption,
                    {
                      backgroundColor: selected ? theme.custom.palette.primarySoft : theme.custom.palette.surface,
                      borderColor: selected ? theme.custom.palette.borderStrong : theme.custom.palette.border
                    }
                  ]}
                >
                  <View style={styles.languageOptionText}>
                    <Text variant="titleMedium">{option.label}</Text>
                    <Text variant="bodySmall" style={{ color: theme.custom.palette.textMuted }}>
                      {option.code.toUpperCase()}
                    </Text>
                  </View>
                  {selected ? <Icon source="check-circle" size={20} color={theme.custom.palette.primary} /> : null}
                  </Pressable>
              );
            }}
            ListEmptyComponent={(
              <View style={styles.languageEmptyState}>
                <Text variant="bodyMedium" style={{ color: theme.custom.palette.textSecondary }}>
                  No languages found
                </Text>
              </View>
            )}
          />
        </AppCard>
      </Modal>
    </Portal>
  );
};

const SectionHeader = ({
  theme,
  title,
  body,
  action
}: {
  theme: AppTheme;
  title: string;
  body?: string;
  action?: React.ReactNode;
}) => (
  <View style={styles.sectionHeader}>
    <View style={styles.sectionHeaderText}>
      <Text variant="titleLarge">{title}</Text>
      {body ? (
        <Text variant="bodyMedium" style={{ color: theme.custom.palette.textSecondary }}>
          {body}
        </Text>
      ) : null}
    </View>
    {action}
  </View>
);

const DetailRow = ({
  theme,
  label,
  value
}: {
  theme: AppTheme;
  label: string;
  value: string;
}) => (
  <View style={styles.detailRow}>
    <Text variant="bodySmall" style={{ color: theme.custom.palette.textMuted }}>
      {label}
    </Text>
    <Text variant="bodyMedium" style={styles.detailValue}>
      {value}
    </Text>
  </View>
);

const ConsentRow = ({
  theme,
  label,
  checked,
  onPress,
  error
}: {
  theme: AppTheme;
  label: string;
  checked: boolean;
  onPress: () => void;
  error?: string;
}) => (
  <View>
    <Pressable
      onPress={onPress}
      style={[
        styles.consentRow,
        {
          backgroundColor: theme.custom.palette.surfaceMuted,
          borderColor: error ? theme.custom.palette.danger : theme.custom.palette.border
        }
      ]}
    >
      <Checkbox status={checked ? 'checked' : 'unchecked'} onPress={onPress} color={theme.custom.palette.primary} />
      <Text variant="bodyMedium" style={styles.consentLabel}>
        {label}
      </Text>
    </Pressable>
    {error ? <Text style={[styles.errorText, { color: theme.custom.palette.danger }]}>{error}</Text> : null}
  </View>
);

const BusyOverlay = ({ theme, message }: { theme: AppTheme; message: string }) => (
  <View style={[styles.overlay, { backgroundColor: theme.custom.palette.overlay }]}>
    <AppCard variant="hero" style={styles.overlayCard}>
      <ActivityIndicator animating color={theme.custom.palette.primary} />
      <Text variant="titleMedium" style={styles.overlayTitle}>
        {message}
      </Text>
    </AppCard>
  </View>
);

const BootScreen = ({
  theme,
  logoBob,
  appName,
  body
}: {
  theme: AppTheme;
  logoBob: Animated.Value;
  appName: string;
  body: string;
}) => {
  const translateY = logoBob.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -10]
  });

  return (
    <View style={styles.bootWrap}>
      <Animated.View style={{ transform: [{ translateY }] }}>
        <AppCard variant="hero" style={styles.bootCard}>
          <LinearGradient
            colors={[...theme.custom.palette.accentGradient]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.bootLogoRing}
          >
            <View style={[styles.bootLogoInner, { backgroundColor: theme.custom.palette.surface }]}>
              <Image source={logoSource} style={styles.bootLogo} />
            </View>
          </LinearGradient>
          <Text variant="headlineSmall" style={styles.bootTitle}>
            {appName}
          </Text>
          <Text variant="bodyMedium" style={[styles.bootBody, { color: theme.custom.palette.textSecondary }]}>
            {body}
          </Text>
          <View style={styles.bootSkeletons}>
            <LoadingSkeleton height={14} width="56%" />
            <LoadingSkeleton height={14} width="72%" style={{ marginTop: 12 }} />
            <LoadingSkeleton height={48} style={{ marginTop: 22 }} />
          </View>
        </AppCard>
      </Animated.View>
    </View>
  );
};

const App = () => {
  const systemScheme = useColorScheme();
  const [booting, setBooting] = useState(true);
  const [busy, setBusy] = useState(false);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [authScreen, setAuthScreen] = useState<AuthScreen>('welcome');
  const [language, setLanguage] = useState<SupportedLanguage>('en');
  const [themeMode, setThemeMode] = useState<ThemeMode>(systemScheme === 'light' ? 'light' : 'dark');
  const [session, setSession] = useState<MobileSession | null>(null);
  const [selectedTab, setSelectedTab] = useState<AppTab>('home');
  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [purchases, setPurchases] = useState<PurchaseItem[]>([]);
  const [usage, setUsage] = useState<Record<string, UsageSession>>({});
  const [registerForm, setRegisterForm] = useState<RegisterFormState>(initialRegisterForm);
  const [loginForm, setLoginForm] = useState<LoginFormState>(initialLoginForm);
  const [profileDraft, setProfileDraft] = useState({ fullName: '', email: '' });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [statusMessage, setStatusMessage] = useState('');
  const [pendingProviderOrderId, setPendingProviderOrderId] = useState<string | null>(null);
  const [lastLocation, setLastLocation] = useState<ResolvedLocation | null>(null);
  const [languageDialogVisible, setLanguageDialogVisible] = useState(false);
  const [packageSearch, setPackageSearch] = useState('');
  const [packageFilter, setPackageFilter] = useState<PackageFilter>('all');
  const [packageSortAsc, setPackageSortAsc] = useState(true);
  const [feedback, setFeedback] = useState<{ visible: boolean; message: string; tone: FeedbackTone }>({
    visible: false,
    message: '',
    tone: 'info'
  });
  const [dialog, setDialog] = useState<DialogState>({
    visible: false,
    title: '',
    body: '',
    primaryLabel: 'OK',
    onPrimary: () => undefined
  });

  const theme = useMemo(() => createAppTheme(themeMode), [themeMode]);
  const t = useMemo(() => getTranslations(language), [language]);

  const floatValue = useRef(new Animated.Value(0)).current;
  const pulseValue = useRef(new Animated.Value(0)).current;
  const logoBob = useRef(new Animated.Value(0)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const contentTranslateY = useRef(new Animated.Value(16)).current;

  const sortedPurchases = useMemo(
    () =>
      [...purchases].sort(
        (left, right) => new Date(right.created_at).getTime() - new Date(left.created_at).getTime()
      ),
    [purchases]
  );

  const locationLabel =
    formatLocationLabel(lastLocation) || mapDeviceLocation(session?.device)?.label || t.locationMissing;
  const activeUsageCount = Object.keys(usage).length;
  const hasVpnProfile = Boolean(session?.device.wireguard_ip_cidr);
  const setupProgress = [Boolean(session), sortedPurchases.length > 0, hasVpnProfile, activeUsageCount > 0].filter(Boolean)
    .length;
  const pendingApprovalPurchases = useMemo(
    () => sortedPurchases.filter((purchase) => purchase.status === 'pending_approval'),
    [sortedPurchases]
  );
  const vpnReadyPurchases = useMemo(
    () => sortedPurchases.filter((purchase) => purchase.status === 'captured' || purchase.status === 'activated'),
    [sortedPurchases]
  );
  const usageReadyPurchases = useMemo(
    () => sortedPurchases.filter((purchase) => purchase.status === 'activated'),
    [sortedPurchases]
  );

  const tabItems = useMemo<Array<TabItem<AppTab>>>(
    () => [
      { key: 'home', label: t.home, icon: 'view-dashboard-outline' },
      { key: 'packages', label: t.packages, icon: 'wallet-outline' },
      { key: 'vpn', label: t.vpn, icon: 'shield-lock-outline' },
      { key: 'usage', label: t.usage, icon: 'chart-box-outline' },
      { key: 'profile', label: t.profile, icon: 'account-circle-outline' }
    ],
    [t.home, t.packages, t.profile, t.usage, t.vpn]
  );

  const filteredPackages = useMemo(() => {
    let result = [...packages];
    const query = packageSearch.trim().toLowerCase();

    if (query) {
      result = result.filter(
        (pkg) =>
          pkg.name.toLowerCase().includes(query) ||
          (pkg.description || '').toLowerCase().includes(query) ||
          pkg.code.toLowerCase().includes(query)
      );
    }

    if (packageFilter === 'free') {
      result = result.filter((pkg) => pkg.price <= 0);
    } else if (packageFilter === 'paid') {
      result = result.filter((pkg) => pkg.price > 0);
    }

    result.sort((a, b) => (packageSortAsc ? a.price - b.price : b.price - a.price));
    return result;
  }, [packages, packageSearch, packageFilter, packageSortAsc]);

  useEffect(() => {
    const floatAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(floatValue, {
          toValue: 1,
          duration: 5200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true
        }),
        Animated.timing(floatValue, {
          toValue: 0,
          duration: 5200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true
        })
      ])
    );

    const pulseAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseValue, {
          toValue: 1,
          duration: 3600,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true
        }),
        Animated.timing(pulseValue, {
          toValue: 0,
          duration: 3600,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true
        })
      ])
    );

    const logoAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(logoBob, {
          toValue: 1,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true
        }),
        Animated.timing(logoBob, {
          toValue: 0,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true
        })
      ])
    );

    floatAnimation.start();
    pulseAnimation.start();
    logoAnimation.start();

    return () => {
      floatAnimation.stop();
      pulseAnimation.stop();
      logoAnimation.stop();
    };
  }, [floatValue, logoBob, pulseValue]);

  useEffect(() => {
    contentOpacity.setValue(0);
    contentTranslateY.setValue(16);
    Animated.parallel([
      Animated.timing(contentOpacity, {
        toValue: 1,
        duration: 320,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true
      }),
      Animated.timing(contentTranslateY, {
        toValue: 0,
        duration: 320,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true
      })
    ]).start();
  }, [authScreen, contentOpacity, contentTranslateY, selectedTab, session]);

  useEffect(() => {
    const bootstrap = async () => {
      try {
        const [stored, pendingOrderId] = await Promise.all([loadSession(), loadPendingPayPalOrderId()]);
        if (pendingOrderId) {
          setPendingProviderOrderId(pendingOrderId);
        }

        if (!stored) {
          setAuthScreen('welcome');
          return;
        }

        let activeSession = stored;
        let profile;

        try {
          profile = await mobileApi.me(activeSession.access_token);
        } catch (error) {
          if (!(error instanceof ApiError) || error.status !== 401) {
            throw error;
          }

          activeSession = await mobileApi.refresh(activeSession.refresh_token);
          await saveSession(activeSession);
          profile = await mobileApi.me(activeSession.access_token);
        }

        const hydrated: MobileSession = {
          ...activeSession,
          user: profile.user,
          device: profile.device
        };
        setSession(hydrated);
        setSelectedTab('home');
        setLanguage((profile.user.preferred_language as SupportedLanguage) || 'en');
        setProfileDraft({
          fullName: profile.user.full_name,
          email: profile.user.email || ''
        });
        setLastLocation(mapDeviceLocation(profile.device));
        await saveSession(hydrated);
      } catch (error) {
        await clearSession();
        await clearPendingPayPalOrderId();
        setAuthScreen('welcome');
      } finally {
        setBooting(false);
      }
    };

    bootstrap();
  }, []);

  useEffect(() => {
    if (!session) {
      return;
    }

    const loadData = async () => {
      await refreshCatalogAndPurchases();
    };

    void loadData();
  }, [session]);

  const showFeedback = (message: string, tone: FeedbackTone = 'info') => {
    setFeedback({ visible: true, message, tone });
  };

  const showDialog = (next: Omit<DialogState, 'visible'>) => {
    setDialog({ visible: true, ...next });
  };

  const closeDialog = () => {
    setDialog((current) => ({ ...current, visible: false }));
  };

  const handleError = (error: unknown) => {
    if (error instanceof ApiError) {
      if (error.fields) {
        setFieldErrors(error.fields);
      }
      showFeedback(error.message, 'error');
      return;
    }

    showFeedback(t.unexpectedError, 'error');
  };

  const clearErrors = () => setFieldErrors({});

  const resetAuthenticatedState = async (nextAuthScreen: AuthScreen = 'welcome') => {
    await Promise.all([clearSession(), clearPendingPayPalOrderId()]);
    setSession(null);
    setSelectedTab('home');
    setPackages([]);
    setPurchases([]);
    setUsage({});
    setFieldErrors({});
    setStatusMessage('');
    setAuthScreen(nextAuthScreen);
    setProfileDraft({ fullName: '', email: '' });
    setRegisterForm(initialRegisterForm);
    setLoginForm(initialLoginForm);
    setPendingProviderOrderId(null);
    setLastLocation(null);
  };

  const updateStoredSession = async (next: MobileSession) => {
    setSession(next);
    setLanguage((next.user.preferred_language as SupportedLanguage) || language);
    setProfileDraft({
      fullName: next.user.full_name,
      email: next.user.email || ''
    });
    setLastLocation(mapDeviceLocation(next.device));
    await saveSession(next);
  };

  const syncPendingOrderState = async (nextPurchases: PurchaseItem[], preferredOrderId?: string | null) => {
    const pendingOrderIds = nextPurchases
      .filter((purchase) => purchase.status === 'pending_approval' && purchase.provider_order_id)
      .map((purchase) => purchase.provider_order_id as string);

    const recoveredPendingOrderId =
      (preferredOrderId && pendingOrderIds.includes(preferredOrderId) ? preferredOrderId : null) ||
      pendingOrderIds[0] ||
      null;

    setPendingProviderOrderId(recoveredPendingOrderId);
    if (recoveredPendingOrderId) {
      await savePendingPayPalOrderId(recoveredPendingOrderId);
      return;
    }

    await clearPendingPayPalOrderId();
  };

  const refreshAccessSession = async (currentSession: MobileSession) => {
    const refreshedSession = await mobileApi.refresh(currentSession.refresh_token);
    await updateStoredSession(refreshedSession);
    return refreshedSession;
  };

  const runAuthenticatedRequest = async <T,>(requestFactory: (accessToken: string) => Promise<T>) => {
    let activeSession = session || (await loadSession());
    if (!activeSession) {
      await resetAuthenticatedState('login');
      throw new ApiError(t.validationLogin, 401, null);
    }

    try {
      return await requestFactory(activeSession.access_token);
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401 || !activeSession.refresh_token) {
        throw error;
      }

      try {
        activeSession = await refreshAccessSession(activeSession);
        return await requestFactory(activeSession.access_token);
      } catch (refreshError) {
        await resetAuthenticatedState('login');
        throw refreshError;
      }
    }
  };

  const refreshProfileSession = async () => {
    if (!session) {
      return;
    }

    const profile = await runAuthenticatedRequest((accessToken) => mobileApi.me(accessToken));
    const next: MobileSession = {
      ...session,
      user: profile.user,
      device: profile.device
    };
    await updateStoredSession(next);
  };

  const refreshCatalogAndPurchases = async () => {
    if (!session) {
      return;
    }

    setCatalogLoading(true);
    try {
      const { catalogResponse, purchasesResponse } = await runAuthenticatedRequest(async (accessToken) => {
        const [nextCatalogResponse, nextPurchasesResponse] = await Promise.all([
          mobileApi.listPackages(accessToken),
          mobileApi.listPurchases(accessToken)
        ]);

        return {
          catalogResponse: nextCatalogResponse,
          purchasesResponse: nextPurchasesResponse
        };
      });

      setPackages(catalogResponse.packages);
      setPurchases(purchasesResponse.purchases);
      await syncPendingOrderState(purchasesResponse.purchases, pendingProviderOrderId);
    } catch (error) {
      handleError(error);
    } finally {
      setCatalogLoading(false);
    }
  };

  const captureLocation = async () => {
    const location = await captureResolvedLocation();

    if (!location) {
      showFeedback(t.gpsHint, 'error');
      return null;
    }

    setLastLocation(location);
    return location;
  };

  const handleDeepLink = useCallback((url: string) => {
    if (!url) {
      return;
    }

    if (url.includes('/paypal/cancel')) {
      setPendingProviderOrderId(null);
      void clearPendingPayPalOrderId();
      showFeedback(t.statusCancelled, 'info');
      return;
    }

    if (url.includes('/paypal/return')) {
      void capturePendingPayment(extractQueryParam(url, 'token'));
    }
  }, [pendingProviderOrderId, session, t.statusCancelled]);

  useEffect(() => {
    const subscription = Linking.addEventListener('url', ({ url }) => {
      handleDeepLink(url);
    });

    Linking.getInitialURL().then((url) => {
      if (url) handleDeepLink(url);
    });

    return () => {
      subscription.remove();
    };
  }, [handleDeepLink]);

  const handleRegister = async () => {
    clearErrors();
    const errors = validateRegisterForm(registerForm, language);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setBusy(true);
    setStatusMessage(t.registerButton);

    try {
      const device = await buildDevicePayload();
      let location = null;

      if (registerForm.acceptLocation) {
        location = toAuthLocationPayload(lastLocation);
        if (!location) {
          const capturedLocation = await captureLocation();
          location = toAuthLocationPayload(capturedLocation);
        }
      }

      const registeredPhone = registerForm.phone.trim();
      const response = await mobileApi.register({
        full_name: registerForm.fullName.trim(),
        phone: registeredPhone,
        email: registerForm.email.trim(),
        pin: registerForm.pin.trim(),
        preferred_language: language,
        consents: {
          terms_accepted: registerForm.acceptTerms,
          privacy_accepted: registerForm.acceptPrivacy,
          location_accepted: registerForm.acceptLocation
        },
        device,
        location
      });

      setRegisterForm(initialRegisterForm);
      setLoginForm({ phone: registeredPhone, pin: '' });
      setLastLocation(mapDeviceLocation(response.device) || location);
      setAuthScreen('login');
      showDialog({
        title: t.registered,
        body: t.registeredBody,
        primaryLabel: t.loginButton,
        onPrimary: closeDialog
      });
    } catch (error) {
      handleError(error);
    } finally {
      setBusy(false);
    }
  };

  const handleLogin = async () => {
    clearErrors();
    const errors = validateLoginForm(loginForm, language);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setBusy(true);
    setStatusMessage(t.loginButton);

    try {
      const device = await buildDevicePayload();
      const createdSession = await mobileApi.login({
        phone: loginForm.phone.trim(),
        pin: loginForm.pin.trim(),
        device,
        location: toAuthLocationPayload(lastLocation)
      });

      await updateStoredSession(createdSession);
      setLoginForm(initialLoginForm);
      setSelectedTab('home');
      showFeedback(t.signedIn, 'success');
    } catch (error) {
      handleError(error);
    } finally {
      setBusy(false);
    }
  };

  const startPayPalPurchase = async (pkg: PackageItem) => {
    setBusy(true);
    setStatusMessage(`${t.buyWithPayPal} • ${pkg.name}`);
    try {
      const response = await runAuthenticatedRequest((accessToken) =>
        mobileApi.createPayPalOrder(accessToken, pkg.id, {
          return_url: PAYPAL_RETURN_URL,
          cancel_url: PAYPAL_CANCEL_URL
        })
      );

      setPendingProviderOrderId(response.order.provider_order_id);
      await savePendingPayPalOrderId(response.order.provider_order_id);

      const authResult = await WebBrowser.openAuthSessionAsync(response.order.approval_url, PAYPAL_RETURN_URL);

      if (authResult.type === 'success' && authResult.url) {
        if (authResult.url.includes('/paypal/cancel')) {
          setPendingProviderOrderId(null);
          await clearPendingPayPalOrderId();
          showFeedback(t.statusCancelled, 'info');
          return;
        }

        if (authResult.url.includes('/paypal/return')) {
          await capturePendingPayment(extractQueryParam(authResult.url, 'token'));
          return;
        }

        return;
      }

      await refreshCatalogAndPurchases();
      setSelectedTab('packages');
      showFeedback(t.confirmPayment, 'info');
    } catch (error) {
      handleError(error);
    } finally {
      setBusy(false);
    }
  };

  const capturePendingPayment = async (providerOrderIdFromUrl?: string | null) => {
    const providerOrderId = providerOrderIdFromUrl || pendingProviderOrderId || (await loadPendingPayPalOrderId());
    if (!providerOrderId) {
      await refreshCatalogAndPurchases();
      return;
    }

    setBusy(true);
    setStatusMessage(t.confirmPayment);
    try {
      await runAuthenticatedRequest((accessToken) => mobileApi.capturePayPalOrder(accessToken, providerOrderId));
      setPendingProviderOrderId(null);
      await clearPendingPayPalOrderId();
      await refreshCatalogAndPurchases();
      showFeedback(t.confirmPayment, 'success');
      setSelectedTab('vpn');
    } catch (error) {
      handleError(error);
    } finally {
      setBusy(false);
    }
  };

  const provisionVpn = async (orderId: string) => {
    setBusy(true);
    setStatusMessage(t.configureVpn);
    try {
      const response = await runAuthenticatedRequest((accessToken) =>
        mobileApi.provisionVpnProfile(accessToken, orderId)
      );
      const canOpen = await Linking.canOpenURL('wireguard://');
      if (!canOpen) {
        showDialog({
          title: t.vpnMissing,
          body: t.vpnMissingBody,
          primaryLabel: t.ok,
          onPrimary: closeDialog
        });
        return;
      }

      await Linking.openURL(response.profile.wireguard_deeplink);
      await refreshProfileSession();
      await refreshCatalogAndPurchases();
      showFeedback(t.configureVpn, 'success');
    } catch (error) {
      handleError(error);
    } finally {
      setBusy(false);
    }
  };

  const activateInternet = async (orderId: string) => {
    setBusy(true);
    setStatusMessage(t.activateInternet);
    try {
      const response = await runAuthenticatedRequest((accessToken) =>
        mobileApi.activatePurchase(accessToken, orderId)
      );
      setUsage((current) => ({
        ...current,
        [orderId]: response.session
      }));
      await refreshCatalogAndPurchases();
      setSelectedTab('usage');
      showFeedback(t.activateInternet, 'success');
    } catch (error) {
      handleError(error);
    } finally {
      setBusy(false);
    }
  };

  const refreshUsage = async (orderId: string) => {
    setBusy(true);
    setStatusMessage(t.refreshUsage);
    try {
      const response = await runAuthenticatedRequest((accessToken) => mobileApi.getUsage(accessToken, orderId));
      setUsage((current) => ({
        ...current,
        [orderId]: response.session
      }));
    } catch (error) {
      handleError(error);
    } finally {
      setBusy(false);
    }
  };

  const updateProfile = async () => {
    if (!session) {
      return;
    }

    clearErrors();
    const errors = validateProfileForm(profileDraft, language);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setBusy(true);
    setStatusMessage(t.saveProfile);
    try {
      const response = await runAuthenticatedRequest((accessToken) =>
        mobileApi.updateProfile(accessToken, {
          full_name: profileDraft.fullName.trim(),
          email: profileDraft.email.trim(),
          preferred_language: language
        })
      );

      const next: MobileSession = {
        ...session,
        user: {
          ...session.user,
          ...response.user
        }
      };

      await updateStoredSession(next);
      showFeedback(t.profileSaved, 'success');
    } catch (error) {
      handleError(error);
    } finally {
      setBusy(false);
    }
  };

  const updateCurrentLocation = async () => {
    const currentSession = session;
    if (!currentSession) {
      return;
    }

    setBusy(true);
    setStatusMessage(t.refreshLocation);
    try {
      const location = await captureLocation();
      if (!location || location.latitude === undefined || location.longitude === undefined) {
        return;
      }

      const { latitude, longitude, accuracy, city, region, country, label } = location;
      const response = await runAuthenticatedRequest((accessToken) =>
        mobileApi.updateLocation(accessToken, {
          latitude,
          longitude,
          accuracy,
          city,
          region,
          country,
          label
        })
      );
      const next: MobileSession = {
        ...currentSession,
        device: {
          ...currentSession.device,
          ...response.device
        }
      };
      await updateStoredSession(next);
      showFeedback(t.locationUpdated, 'success');
    } catch (error) {
      handleError(error);
    } finally {
      setBusy(false);
    }
  };

  const logout = async () => {
    await resetAuthenticatedState('welcome');
  };

  const requestLogout = () => {
    showDialog({
      title: t.logoutTitle,
      body: t.logoutBody,
      primaryLabel: t.logout,
      secondaryLabel: t.cancel,
      onPrimary: () => {
        void logout();
      },
      onSecondary: closeDialog
    });
  };

  const renderWelcomeScreen = () => (
    <View style={styles.authScreenWrap}>
      <AppCard variant="hero" style={styles.authSimpleCard}>
        <LinearGradient
          colors={[...theme.custom.palette.heroGradient]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.authSimpleGradient}
        >
          <View style={styles.cornerControls}>
            <LanguageButton
              theme={theme}
              value={language}
              onPress={() => setLanguageDialogVisible(true)}
              label={t.preferredLanguage}
            />
            <ThemeToggle theme={theme} value={themeMode} onChange={setThemeMode} lightLabel={t.lightMode} darkLabel={t.darkMode} />
          </View>
          <View style={styles.authSimpleBrand}>
            <Animated.View
              style={[
                styles.heroLogoWrap,
                {
                  transform: [
                    {
                      translateY: logoBob.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, -6]
                      })
                    }
                  ]
                }
              ]}
            >
              <Image source={logoSource} style={styles.heroLogo} />
            </Animated.View>
          </View>
          <AuthBadge theme={theme} label={t.authEyebrow} />
          <Text variant="titleLarge" style={styles.portalName}>
            {t.appName}
          </Text>
          <Text variant="displayMedium" style={[styles.heroTitle, styles.centerText]}>
            {t.welcomeTitle}
          </Text>
          <Text variant="bodyLarge" style={[styles.heroBody, styles.centerText, { color: theme.custom.palette.textSecondary }]}>
            {t.welcomeBody}
          </Text>
          <View style={[styles.heroSignalRow, styles.centeredStatusRow]}>
            <StatusBadge label={t.clearFlowTitle} tone="accent" />
          </View>
          <View style={styles.authSimpleActions}>
            <AppButton label={t.signIn} onPress={() => setAuthScreen('login')} />
            <AppButton label={t.createAccount} onPress={() => setAuthScreen('register')} variant="secondary" />
          </View>
        </LinearGradient>
      </AppCard>
    </View>
  );

  const renderLoginScreen = () => (
    <View style={styles.authScreenWrap}>
      <AppCard variant="hero" style={styles.authSimpleCard}>
        <LinearGradient
          colors={[...theme.custom.palette.heroGradient]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.authSimpleGradient}
        >
          <View style={styles.cornerControls}>
            <LanguageButton
              theme={theme}
              value={language}
              onPress={() => setLanguageDialogVisible(true)}
              label={t.preferredLanguage}
            />
            <ThemeToggle theme={theme} value={themeMode} onChange={setThemeMode} lightLabel={t.lightMode} darkLabel={t.darkMode} />
          </View>
          <View style={styles.authSimpleBrand}>
            <View style={styles.authLogoWrap}>
              <Image source={logoSource} style={styles.authLogo} />
            </View>
          </View>
          <Text variant="titleLarge" style={styles.portalName}>
            {t.appName}
          </Text>
          <Text variant="displayMedium" style={[styles.authTitle, styles.centerText]}>
            {t.loginTitle}
          </Text>
          <Text variant="bodyLarge" style={[styles.authBody, styles.centerText, { color: theme.custom.palette.textSecondary }]}>
            {t.loginBody}
          </Text>
          <View style={styles.authFormWrap}>
            <AppTextField
              label={t.phone}
              value={loginForm.phone}
              onChangeText={(value) => {
                clearErrors();
                setLoginForm((current) => ({ ...current, phone: value }));
              }}
              keyboardType="phone-pad"
              error={fieldErrors.phone}
            />
            <AppTextField
              label={t.pin}
              value={loginForm.pin}
              onChangeText={(value) => {
                clearErrors();
                setLoginForm((current) => ({ ...current, pin: value }));
              }}
              keyboardType="numeric"
              secureTextEntry
              error={fieldErrors.pin || fieldErrors.form}
            />
            <View style={styles.formActions}>
              <AppButton label={t.loginButton} onPress={handleLogin} />
              <AppButton label={t.back} onPress={() => setAuthScreen('welcome')} variant="ghost" />
            </View>
          </View>
        </LinearGradient>
      </AppCard>

      <Pressable onPress={() => setAuthScreen('register')} style={styles.textLinkWrap}>
        <Text variant="bodyMedium" style={{ color: theme.custom.palette.textSecondary }}>
          {`${t.needAccount} ${t.createAccount}`}
        </Text>
      </Pressable>
    </View>
  );

  const renderRegisterScreen = () => (
    <View style={styles.pageStack}>
      <AppCard variant="hero" style={styles.authPanel}>
        <LinearGradient
          colors={[...theme.custom.palette.heroGradient]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.authGradient}
        >
          <View style={styles.authHeaderRow}>
            <AuthBadge theme={theme} label={t.authEyebrow} />
            <View style={styles.cornerControls}>
              <LanguageButton
                theme={theme}
                value={language}
                onPress={() => setLanguageDialogVisible(true)}
                label={t.preferredLanguage}
              />
              <ThemeToggle theme={theme} value={themeMode} onChange={setThemeMode} lightLabel={t.lightMode} darkLabel={t.darkMode} />
            </View>
          </View>
          <View style={styles.authBrandRow}>
            <View style={styles.authLogoWrap}>
              <Image source={logoSource} style={styles.authLogo} />
            </View>
            <View style={styles.authBrandText}>
              <Text variant="titleMedium" style={[styles.heroBrandKicker, { color: theme.custom.palette.primary }]}>
                {t.appName}
              </Text>
              <Text variant="displayMedium" style={styles.authTitle}>
                {t.registerTitle}
              </Text>
            </View>
          </View>
          <Text variant="bodyLarge" style={[styles.authBody, { color: theme.custom.palette.textSecondary }]}>
            {t.registerBody}
          </Text>
        </LinearGradient>
      </AppCard>

      <AppCard variant="default">
        <SectionHeader theme={theme} title={t.accountInfo} body={t.deviceLinked} />
        <AppTextField
          label={t.fullName}
          value={registerForm.fullName}
          onChangeText={(value) => {
            clearErrors();
            setRegisterForm((current) => ({ ...current, fullName: value }));
          }}
          error={fieldErrors.full_name}
          autoCapitalize="words"
        />
        <AppTextField
          label={t.phone}
          value={registerForm.phone}
          onChangeText={(value) => {
            clearErrors();
            setRegisterForm((current) => ({ ...current, phone: value }));
          }}
          keyboardType="phone-pad"
          error={fieldErrors.phone}
        />
        <AppTextField
          label={t.email}
          value={registerForm.email}
          onChangeText={(value) => {
            clearErrors();
            setRegisterForm((current) => ({ ...current, email: value }));
          }}
          keyboardType="email-address"
          error={fieldErrors.email}
        />
        <AppTextField
          label={t.pin}
          value={registerForm.pin}
          onChangeText={(value) => {
            clearErrors();
            setRegisterForm((current) => ({ ...current, pin: value }));
          }}
          keyboardType="numeric"
          secureTextEntry
          error={fieldErrors.pin}
        />
        <AppTextField
          label={t.confirmPin}
          value={registerForm.confirmPin}
          onChangeText={(value) => {
            clearErrors();
            setRegisterForm((current) => ({ ...current, confirmPin: value }));
          }}
          keyboardType="numeric"
          secureTextEntry
          error={fieldErrors.confirm_pin}
        />
        <Divider style={styles.divider} />
        <SectionHeader theme={theme} title={t.preferredLanguage} body={t.profileBody} />
        <DetailRow theme={theme} label={t.preferredLanguage} value={language.toUpperCase()} />
      </AppCard>

      <AppCard variant="subtle">
        <SectionHeader theme={theme} title={t.gpsTitle} body={t.gpsHint} />
        <View
          style={[
            styles.locationPanel,
            {
              backgroundColor: theme.custom.palette.surface,
              borderColor: theme.custom.palette.border
            }
          ]}
        >
          <Text variant="bodySmall" style={{ color: theme.custom.palette.textMuted }}>
            {t.currentLocation}
          </Text>
          <Text variant="titleMedium" style={styles.locationValue}>
            {locationLabel}
          </Text>
        </View>
        <AppButton
          label={lastLocation ? t.refreshLocation : t.captureLocation}
          onPress={async () => {
            const location = await captureLocation();
            if (location) {
              setRegisterForm((current) => ({ ...current, acceptLocation: true }));
            }
          }}
          variant="secondary"
        />
      </AppCard>

      <AppCard variant="default">
        <SectionHeader theme={theme} title={t.terms} body={t.clearFlowBody} />
        <View style={styles.consentStack}>
          <ConsentRow
            theme={theme}
            label={t.terms}
            checked={registerForm.acceptTerms}
            onPress={() => setRegisterForm((current) => ({ ...current, acceptTerms: !current.acceptTerms }))}
            error={fieldErrors.terms}
          />
          <ConsentRow
            theme={theme}
            label={t.privacy}
            checked={registerForm.acceptPrivacy}
            onPress={() => setRegisterForm((current) => ({ ...current, acceptPrivacy: !current.acceptPrivacy }))}
            error={fieldErrors.privacy}
          />
          <ConsentRow
            theme={theme}
            label={t.locationConsent}
            checked={registerForm.acceptLocation}
            onPress={() => setRegisterForm((current) => ({ ...current, acceptLocation: !current.acceptLocation }))}
          />
        </View>
        <View style={styles.formActions}>
          <AppButton label={t.registerButton} onPress={handleRegister} />
          <AppButton label={t.back} onPress={() => setAuthScreen('welcome')} variant="ghost" />
        </View>
      </AppCard>

      <Pressable onPress={() => setAuthScreen('login')} style={styles.textLinkWrap}>
        <Text variant="bodyMedium" style={{ color: theme.custom.palette.textSecondary }}>
          {`${t.alreadyHaveAccount} ${t.signIn}`}
        </Text>
      </Pressable>
    </View>
  );

  const renderHome = () => (
    <View style={styles.pageStack}>
      <AppCard variant="hero" style={styles.heroCard}>
        <LinearGradient
          colors={[...theme.custom.palette.heroGradient]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroGradient}
        >
          <View style={styles.dashboardHeader}>
            <View style={styles.dashboardIdentity}>
              <Text variant="bodySmall" style={{ color: theme.custom.palette.textMuted }} numberOfLines={1}>
                {t.home}
              </Text>
              <Text variant="titleLarge" numberOfLines={1}>
                {session?.user.full_name}
              </Text>
            </View>
            <View style={styles.heroLogoMiniWrap}>
              <Image source={logoSource} style={styles.heroLogoMini} />
            </View>
          </View>
          <View style={styles.metricsRow}>
            <MetricCard icon="wifi" label={t.packages} value={String(packages.length)} />
            <MetricCard icon="shield-lock-outline" label={t.vpn} value={hasVpnProfile ? '1' : '0'} />
            <MetricCard icon="chart-box-outline" label={t.usage} value={String(activeUsageCount)} />
          </View>
          <View style={[styles.heroSummaryPanel, { backgroundColor: theme.custom.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.82)' }]}>
            <View style={styles.heroSummaryBlock}>
              <Text variant="bodySmall" style={{ color: theme.custom.palette.textMuted }}>
                {t.currentLocation}
              </Text>
              <Text variant="titleMedium" numberOfLines={2} style={styles.heroSummaryValue}>
                {locationLabel}
              </Text>
            </View>
            <View style={[styles.heroProgressBadge, { backgroundColor: theme.custom.palette.primarySoft }]}>
              <Text variant="bodySmall" style={{ color: theme.custom.palette.textMuted }}>
                {t.clearFlowTitle}
              </Text>
              <Text variant="titleMedium" style={{ color: theme.custom.palette.primary }}>
                {`${setupProgress}/4`}
              </Text>
            </View>
          </View>
        </LinearGradient>
      </AppCard>

      <AppCard variant="default">
        <SectionHeader
          theme={theme}
          title={t.quickActions}
          action={<AppButton label={t.syncCatalog} onPress={refreshCatalogAndPurchases} variant="secondary" compact />}
        />
        <View style={styles.quickActionStack}>
          <AppButton label={t.openPackages} onPress={() => setSelectedTab('packages')} />
          {pendingProviderOrderId || pendingApprovalPurchases.length ? (
            <AppButton label={t.confirmPayment} onPress={capturePendingPayment} variant="secondary" />
          ) : null}
        </View>
      </AppCard>

      <AppCard variant="subtle">
        <SectionHeader theme={theme} title={t.latestOrders} />
        {sortedPurchases.length ? (
          sortedPurchases.slice(0, 2).map((purchase) => (
            <View key={purchase.id} style={styles.purchasePreview}>
              <View style={styles.purchasePreviewHeader}>
                <View style={styles.purchasePreviewText}>
                  <Text variant="titleMedium">{purchase.package_name}</Text>
                  <Text variant="bodySmall" style={{ color: theme.custom.palette.textMuted }}>
                    {formatLocalizedDateTime(purchase.created_at, language)}
                  </Text>
                </View>
                <StatusBadge label={translatePurchaseStatus(purchase.status, t)} tone={getStatusTone(purchase.status)} />
              </View>
              <Text variant="bodyMedium" style={{ color: theme.custom.palette.textSecondary }}>
                {purchase.voucher_code || t.pendingLabel}
              </Text>
            </View>
          ))
        ) : (
          <EmptyState
            icon="wallet-outline"
            title={t.noPurchases}
            body={t.packagesBody}
            actionLabel={t.openPackages}
            onAction={() => setSelectedTab('packages')}
          />
        )}
      </AppCard>
    </View>
  );

  const renderPackages = () => {
    const filterOptions: Array<{ key: PackageFilter; label: string }> = [
      { key: 'all', label: t.filterAll },
      { key: 'free', label: t.filterFree },
      { key: 'paid', label: t.filterPaid }
    ];

    return (
      <View style={styles.pageStack}>
        <AppCard variant="hero" style={styles.catalogHeroCard}>
          <LinearGradient
            colors={[...theme.custom.palette.heroGradient]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.catalogHeroGradient}
          >
            <View style={styles.catalogHeroHeader}>
              <View style={styles.catalogHeroText}>
                <Text variant="displayMedium">{t.packagesTitle}</Text>
                <Text variant="bodyLarge" style={{ color: theme.custom.palette.textSecondary }}>
                  {t.packagesBody}
                </Text>
              </View>
              <Pressable
                onPress={refreshCatalogAndPurchases}
                style={[styles.catalogRefreshButton, { backgroundColor: theme.custom.palette.primarySoft, borderColor: theme.custom.palette.borderStrong }]}
              >
                <Icon source="refresh" size={20} color={theme.custom.palette.primary} />
              </Pressable>
            </View>

            <View style={[styles.catalogSearchWrap, { backgroundColor: theme.custom.palette.surface, borderColor: theme.custom.palette.border }]}>
              <Icon source="magnify" size={20} color={theme.custom.palette.textMuted} />
              <TextInput
                mode="flat"
                dense
                value={packageSearch}
                onChangeText={setPackageSearch}
                placeholder={t.searchPackages}
                underlineColor="transparent"
                activeUnderlineColor="transparent"
                textColor={theme.custom.palette.textPrimary}
                placeholderTextColor={theme.custom.palette.textMuted}
                style={[styles.catalogSearchInput, { backgroundColor: 'transparent' }]}
                contentStyle={styles.catalogSearchContent}
              />
            </View>

            <View style={styles.catalogControls}>
              <View style={styles.catalogFilterRow}>
                {filterOptions.map((option) => {
                  const active = option.key === packageFilter;
                  return (
                    <Pressable
                      key={option.key}
                      onPress={() => setPackageFilter(option.key)}
                      style={[
                        styles.catalogFilterChip,
                        {
                          backgroundColor: active ? theme.custom.palette.primary : theme.custom.palette.surfaceMuted,
                          borderColor: active ? theme.custom.palette.primary : theme.custom.palette.border
                        }
                      ]}
                    >
                      <Text
                        variant="labelLarge"
                        style={{ color: active ? '#FFFFFF' : theme.custom.palette.textSecondary }}
                      >
                        {option.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <Pressable
                onPress={() => setPackageSortAsc((prev) => !prev)}
                style={[styles.catalogSortButton, { backgroundColor: theme.custom.palette.surfaceMuted, borderColor: theme.custom.palette.border }]}
              >
                <Icon source={packageSortAsc ? 'sort-ascending' : 'sort-descending'} size={16} color={theme.custom.palette.primary} />
                <Text variant="labelMedium" style={{ color: theme.custom.palette.primary }}>
                  {t.sortByPrice}
                </Text>
              </Pressable>
            </View>

            <View style={styles.catalogCountRow}>
              <Text variant="bodySmall" style={{ color: theme.custom.palette.textMuted }}>
                {`${filteredPackages.length} / ${packages.length}`}
              </Text>
            </View>
          </LinearGradient>
        </AppCard>

        {catalogLoading ? (
          [0, 1, 2].map((item) => (
            <AppCard key={item} variant="default">
              <SkeletonCard />
            </AppCard>
          ))
        ) : filteredPackages.length ? (
          filteredPackages.map((pkg) => (
            <AppCard key={pkg.id} variant="default">
              <View style={styles.pkgCardTop}>
                <View style={[styles.pkgIconWrap, { backgroundColor: theme.custom.palette.primarySoft }]}>
                  <Icon source="wifi" size={22} color={theme.custom.palette.primary} />
                </View>
                <View style={styles.pkgCardTitle}>
                  <Text variant="titleLarge" numberOfLines={1}>{pkg.name}</Text>
                  <Text variant="bodySmall" style={{ color: theme.custom.palette.textMuted }} numberOfLines={1}>
                    {pkg.description || `${pkg.up_mbps} / ${pkg.down_mbps} Mbps`}
                  </Text>
                </View>
                <View style={[styles.pkgPriceBadge, { backgroundColor: pkg.price <= 0 ? `${theme.custom.palette.success}18` : theme.custom.palette.primarySoft }]}>
                  <Text variant="labelMedium" style={{ color: pkg.price <= 0 ? theme.custom.palette.success : theme.custom.palette.primary }}>
                    {pkg.price <= 0 ? t.filterFree : `${pkg.currency} ${pkg.price.toFixed(2)}`}
                  </Text>
                </View>
              </View>

              <View style={[styles.pkgStatsRow, { borderColor: theme.custom.palette.border }]}>
                <View style={styles.pkgStat}>
                  <Icon source="speedometer" size={16} color={theme.custom.palette.info} />
                  <Text variant="bodySmall" style={{ color: theme.custom.palette.textSecondary }}>
                    {`${pkg.up_mbps}/${pkg.down_mbps}`}
                  </Text>
                  <Text variant="labelMedium">Mbps</Text>
                </View>
                <View style={[styles.pkgStatDivider, { backgroundColor: theme.custom.palette.border }]} />
                <View style={styles.pkgStat}>
                  <Icon source="clock-outline" size={16} color={theme.custom.palette.warning} />
                  <Text variant="bodySmall" style={{ color: theme.custom.palette.textSecondary }}>
                    {Math.round(pkg.validity_seconds / 3600)}
                  </Text>
                  <Text variant="labelMedium">h</Text>
                </View>
                <View style={[styles.pkgStatDivider, { backgroundColor: theme.custom.palette.border }]} />
                <View style={styles.pkgStat}>
                  <Icon source="database-outline" size={16} color={theme.custom.palette.success} />
                  <Text variant="labelMedium">
                    {pkg.bytes_quota ? formatBytes(pkg.bytes_quota) : t.unlimitedLabel}
                  </Text>
                </View>
              </View>

              <AppButton label={t.buyWithPayPal} onPress={() => startPayPalPurchase(pkg)} icon="paypal" />
            </AppCard>
          ))
        ) : packages.length ? (
          <EmptyState
            icon="magnify"
            title={t.noPackagesTitle}
            body={t.searchPackages}
            actionLabel={t.filterAll}
            onAction={() => {
              setPackageSearch('');
              setPackageFilter('all');
            }}
          />
        ) : (
          <EmptyState
            icon="package-variant-closed"
            title={t.noPackagesTitle}
            body={t.noPackagesBody}
            actionLabel={t.syncCatalog}
            onAction={refreshCatalogAndPurchases}
          />
        )}
      </View>
    );
  };

  const renderVpn = () => (
    <View style={styles.pageStack}>
      <AppCard variant="default">
        <SectionHeader theme={theme} title={t.vpnTitle} body={t.vpnBody} />
        <View style={styles.deviceStatusRow}>
          <StatusBadge label={session?.device.wireguard_ip_cidr || t.notConfigured} tone={hasVpnProfile ? 'success' : 'neutral'} />
        </View>
      </AppCard>

      {sortedPurchases.length ? (
        <>
          {pendingApprovalPurchases.map((purchase) => (
            <AppCard key={purchase.id} variant="default">
              <View style={styles.purchasePreviewHeader}>
                <View style={styles.purchasePreviewText}>
                  <Text variant="titleLarge">{purchase.package_name}</Text>
                  <Text variant="bodySmall" style={{ color: theme.custom.palette.textMuted }}>
                    {formatLocalizedDateTime(purchase.created_at, language)}
                  </Text>
                </View>
                <StatusBadge label={translatePurchaseStatus(purchase.status, t)} tone={getStatusTone(purchase.status)} />
              </View>
              <View style={styles.actionRow}>
                <AppButton label={t.confirmPayment} onPress={capturePendingPayment} />
              </View>
            </AppCard>
          ))}

          {vpnReadyPurchases.map((purchase) => (
            <AppCard key={purchase.id} variant="default">
              <View style={styles.purchasePreviewHeader}>
                <View style={styles.purchasePreviewText}>
                  <Text variant="titleLarge">{purchase.package_name}</Text>
                  <Text variant="bodySmall" style={{ color: theme.custom.palette.textMuted }}>
                    {`${t.voucherLabel}: ${purchase.voucher_code || t.pendingLabel}`}
                  </Text>
                </View>
                <StatusBadge label={translatePurchaseStatus(purchase.status, t)} tone={getStatusTone(purchase.status)} />
              </View>
              <View style={styles.actionRow}>
                <AppButton label={t.configureVpn} onPress={() => provisionVpn(purchase.id)} />
                <AppButton label={t.activateInternet} onPress={() => activateInternet(purchase.id)} variant="secondary" />
              </View>
            </AppCard>
          ))}
        </>
      ) : (
        <EmptyState
          icon="shield-lock-outline"
          title={t.noPurchases}
          body={t.vpnBody}
          actionLabel={t.openPackages}
          onAction={() => setSelectedTab('packages')}
        />
      )}
    </View>
  );

  const renderUsage = () => (
    <View style={styles.pageStack}>
      <AppCard variant="default">
        <SectionHeader theme={theme} title={t.usageTitle} body={t.usageBody} />
      </AppCard>

      {usageReadyPurchases.length ? (
        usageReadyPurchases.map((purchase) => {
          const currentUsage = usage[purchase.id];
          return (
            <AppCard key={purchase.id} variant="default">
              <View style={styles.purchasePreviewHeader}>
                <View style={styles.purchasePreviewText}>
                  <Text variant="titleLarge">{purchase.package_name}</Text>
                  <Text variant="bodySmall" style={{ color: theme.custom.palette.textMuted }}>
                    {purchase.voucher_code || t.pendingLabel}
                  </Text>
                </View>
                <StatusBadge label={translatePurchaseStatus(purchase.status, t)} tone={getStatusTone(purchase.status)} />
              </View>

              {currentUsage ? (
                <>
                  <View style={styles.metricsRow}>
                    <MetricCard icon="clock-outline" label={t.remainingLabel} value={formatDuration(currentUsage.remaining_time)} />
                    <MetricCard
                      icon="database-outline"
                      label={t.packageData}
                      value={formatBytes(currentUsage.bytes_quota)}
                      accent={theme.custom.palette.info}
                    />
                  </View>
                  <View style={styles.spacer12} />
                  <DetailRow theme={theme} label={t.usedLabel} value={formatBytes(currentUsage.bytes_used)} />
                  <DetailRow theme={theme} label={t.remainingLabel} value={formatBytes(currentUsage.remaining_bytes)} />
                </>
              ) : (
                <EmptyState
                  icon="chart-box-outline"
                  title={t.noUsageTitle}
                  body={t.noUsageBody}
                  actionLabel={t.refreshUsage}
                  onAction={() => refreshUsage(purchase.id)}
                />
              )}

              {currentUsage ? (
                <View style={styles.spacer16}>
                  <AppButton label={t.refreshUsage} onPress={() => refreshUsage(purchase.id)} variant="secondary" />
                </View>
              ) : null}
            </AppCard>
          );
        })
      ) : sortedPurchases.length ? (
        <EmptyState
          icon="chart-box-outline"
          title={t.noUsageTitle}
          body={t.noUsageBody}
          actionLabel={t.vpn}
          onAction={() => setSelectedTab('vpn')}
        />
      ) : (
        <EmptyState
          icon="chart-box-outline"
          title={t.noUsageTitle}
          body={t.noUsageBody}
          actionLabel={t.openPackages}
          onAction={() => setSelectedTab('packages')}
        />
      )}
    </View>
  );

  const renderProfile = () => (
    <View style={styles.pageStack}>
      <AppCard variant="default">
        <SectionHeader theme={theme} title={t.profileTitle} body={t.profileBody} />
        <AppTextField
          label={t.fullName}
          value={profileDraft.fullName}
          onChangeText={(value) => {
            clearErrors();
            setProfileDraft((current) => ({ ...current, fullName: value }));
          }}
          error={fieldErrors.full_name}
          autoCapitalize="words"
        />
        <AppTextField
          label={t.email}
          value={profileDraft.email}
          onChangeText={(value) => {
            clearErrors();
            setProfileDraft((current) => ({ ...current, email: value }));
          }}
          keyboardType="email-address"
          error={fieldErrors.email}
        />
        <View style={styles.readonlyNotice}>
          <Text variant="bodySmall" style={{ color: theme.custom.palette.textMuted }}>
            {`${t.phone}: ${session?.user.phone || '-'}`}
          </Text>
          <Text variant="bodySmall" style={{ color: theme.custom.palette.textMuted }}>
            {t.phoneReadOnly}
          </Text>
        </View>
        <View style={styles.spacer16}>
          <AppButton label={t.saveProfile} onPress={updateProfile} />
        </View>
      </AppCard>

      <AppCard variant="subtle">
        <SectionHeader theme={theme} title={t.deviceInfo} body={t.deviceLinked} />
        <DetailRow theme={theme} label={t.modelLabel} value={session?.device.model || '-'} />
        <DetailRow
          theme={theme}
          label={t.platformLabel}
          value={`${session?.device.platform || '-'} • ${session?.device.os_version || '-'}`}
        />
        <DetailRow theme={theme} label={t.currentLocation} value={locationLabel} />
        <View style={styles.spacer16}>
          <AppButton
            label={lastLocation ? t.refreshLocation : t.captureLocation}
            onPress={updateCurrentLocation}
            variant="secondary"
          />
        </View>
      </AppCard>

      <AppCard variant="default">
        <SectionHeader theme={theme} title={t.appearance} body={t.profileBody} />
        <DetailRow
          theme={theme}
          label={t.lightMode}
          value={themeMode === 'light' ? t.lightMode : t.darkMode}
        />
        <DetailRow theme={theme} label={t.preferredLanguage} value={language.toUpperCase()} />
        <View style={styles.spacer16}>
          <Text variant="bodySmall" style={{ color: theme.custom.palette.textMuted }}>
            {`${t.appearance}: ${t.lightMode}/${t.darkMode} • ${t.preferredLanguage}`}
          </Text>
        </View>
      </AppCard>

      <AppButton label={t.logout} onPress={requestLogout} variant="danger" />
    </View>
  );

  const renderAuth = () => (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.flexFill}
    >
      <ScrollView
        contentContainerStyle={[styles.scrollContent, styles.authScrollContent]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={{
            opacity: contentOpacity,
            transform: [{ translateY: contentTranslateY }]
          }}
        >
          {authScreen === 'welcome'
            ? renderWelcomeScreen()
            : authScreen === 'login'
              ? renderLoginScreen()
              : renderRegisterScreen()}
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );

  const renderAppShell = () => (
    <View style={styles.appShell}>
      <View style={styles.appHeader}>
        <View style={styles.appHeaderBrand}>
          <View style={styles.appHeaderLogoWrap}>
            <Image source={logoSource} style={styles.appHeaderLogo} />
          </View>
          <View style={styles.appHeaderText}>
            <Text variant="bodySmall" numberOfLines={1} style={{ color: theme.custom.palette.textMuted }}>
              {t.appName}
            </Text>
            <Text variant="titleLarge" numberOfLines={1} style={styles.appHeaderTitle}>
              {tabItems.find((tab) => tab.key === selectedTab)?.label || t.home}
            </Text>
          </View>
        </View>
        <View style={styles.headerRight}>
          <View style={styles.cornerControls}>
            <LanguageButton
              theme={theme}
              value={language}
              onPress={() => setLanguageDialogVisible(true)}
              label={t.preferredLanguage}
            />
            <ThemeToggle theme={theme} value={themeMode} onChange={setThemeMode} lightLabel={t.lightMode} darkLabel={t.darkMode} />
          </View>
        </View>
      </View>

      <Animated.View
        style={[
          styles.flexFill,
          {
            opacity: contentOpacity,
            transform: [{ translateY: contentTranslateY }]
          }
        ]}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {selectedTab === 'home'
            ? renderHome()
            : selectedTab === 'packages'
              ? renderPackages()
              : selectedTab === 'vpn'
                ? renderVpn()
                : selectedTab === 'usage'
                  ? renderUsage()
                  : renderProfile()}
        </ScrollView>
      </Animated.View>

      <View style={styles.tabsWrap}>
        <AppTabs items={tabItems} value={selectedTab} onChange={setSelectedTab} />
      </View>
    </View>
  );

  return (
    <PaperProvider theme={theme}>
      <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.custom.palette.background }]}>
        <StatusBar style={themeMode === 'dark' ? 'light' : 'dark'} />
        <View style={styles.root}>
          <BackgroundScene theme={theme} floatValue={floatValue} pulseValue={pulseValue} />
          {booting ? (
            <BootScreen theme={theme} logoBob={logoBob} appName={t.appName} body={t.preparingWorkspace} />
          ) : session ? (
            renderAppShell()
          ) : (
            renderAuth()
          )}
          <InfoModal
            visible={dialog.visible}
            title={dialog.title}
            body={dialog.body}
            primaryLabel={dialog.primaryLabel}
            onPrimary={() => {
              const action = dialog.onPrimary;
              closeDialog();
              action();
            }}
            secondaryLabel={dialog.secondaryLabel}
            onSecondary={
              dialog.onSecondary
                ? () => {
                    const action = dialog.onSecondary;
                    closeDialog();
                    if (action) {
                      action();
                    }
                  }
                : undefined
            }
          />
          <LanguageDialog
            theme={theme}
            visible={languageDialogVisible}
            value={language}
            title={t.preferredLanguage}
            onDismiss={() => setLanguageDialogVisible(false)}
            onChange={setLanguage}
          />
          <Snackbar
            visible={feedback.visible}
            onDismiss={() => setFeedback((current) => ({ ...current, visible: false }))}
            duration={2600}
            style={{
              backgroundColor:
                feedback.tone === 'error'
                  ? theme.custom.palette.danger
                  : feedback.tone === 'success'
                    ? theme.custom.palette.success
                    : theme.custom.palette.surfaceStrong
            }}
          >
            {feedback.message}
          </Snackbar>
          {busy ? <BusyOverlay theme={theme} message={statusMessage} /> : null}
        </View>
      </SafeAreaView>
    </PaperProvider>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1
  },
  root: {
    flex: 1
  },
  flexFill: {
    flex: 1
  },
  scrollContent: {
    paddingHorizontal: spacing[3],
    paddingTop: spacing[2],
    paddingBottom: 140
  },
  authScrollContent: {
    flexGrow: 1,
    justifyContent: 'center'
  },
  pageStack: {
    gap: spacing[3]
  },
  authScreenWrap: {
    alignItems: 'center',
    justifyContent: 'center'
  },
  appShell: {
    flex: 1
  },
  appHeader: {
    paddingHorizontal: spacing[3],
    paddingTop: spacing[2],
    paddingBottom: spacing[1],
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12
  },
  appHeaderBrand: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  appHeaderLogoWrap: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.88)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(47,120,200,0.12)'
  },
  appHeaderLogo: {
    width: 28,
    height: 28,
    borderRadius: 8
  },
  appHeaderText: {
    flex: 1,
    gap: 2
  },
  headerRight: {
    alignItems: 'flex-end'
  },
  appHeaderTitle: {
    flex: 1,
    marginRight: 12
  },
  cornerControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  cornerControl: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.pill,
    borderWidth: 1,
    minHeight: 38,
    paddingHorizontal: 12,
    justifyContent: 'center',
    gap: 6
  },
  cornerControlLabel: {
    fontSize: typography.label,
    fontWeight: '700'
  },
  heroCard: {
    padding: 0
  },
  heroGradient: {
    padding: spacing[3],
    gap: spacing[2]
  },
  authPanel: {
    padding: 0
  },
  authSimpleCard: {
    width: '100%',
    maxWidth: 520,
    padding: 0
  },
  authSimpleGradient: {
    padding: spacing[3],
    gap: spacing[2],
    alignItems: 'center'
  },
  authSimpleBrand: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing[1]
  },
  authFormWrap: {
    width: '100%',
    gap: spacing[1],
    marginTop: spacing[1]
  },
  authSimpleActions: {
    width: '100%',
    gap: spacing[2],
    marginTop: spacing[1]
  },
  authGradient: {
    padding: spacing[3],
    gap: spacing[2]
  },
  portalName: {
    textAlign: 'center'
  },
  centerText: {
    textAlign: 'center'
  },
  authBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill
  },
  authBadgeText: {
    fontSize: typography.label,
    fontWeight: '700'
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  heroBrandRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'center',
    gap: 16
  },
  heroBrandText: {
    flex: 1,
    gap: 4
  },
  authHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  authBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16
  },
  authBrandText: {
    flex: 1,
    gap: 4
  },
  heroLogoWrap: {
    width: 82,
    height: 82,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.94)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(47,120,200,0.12)'
  },
  heroLogo: {
    width: 52,
    height: 52,
    borderRadius: 16
  },
  authLogoWrap: {
    width: 62,
    height: 62,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(47,120,200,0.12)'
  },
  authLogo: {
    width: 38,
    height: 38,
    borderRadius: 12
  },
  heroLogoMiniWrap: {
    width: 56,
    height: 56,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center'
  },
  heroLogoMini: {
    width: 34,
    height: 34,
    borderRadius: 10
  },
  heroTitle: {
    maxWidth: '100%'
  },
  heroBody: {
    maxWidth: '92%'
  },
  heroBrandKicker: {
    letterSpacing: 0.3
  },
  heroSignalRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10
  },
  centeredStatusRow: {
    justifyContent: 'center'
  },
  heroButtonRow: {
    gap: spacing[2],
    marginTop: spacing[1]
  },
  authTitle: {
    maxWidth: '100%'
  },
  authBody: {
    maxWidth: '92%'
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: spacing[2]
  },
  sectionHeaderText: {
    flex: 1,
    gap: 4
  },
  stepStack: {
    gap: spacing[2]
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingVertical: 14
  },
  stepBadge: {
    width: 30,
    height: 30,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  stepBadgeText: {
    color: '#FFFFFF',
    fontWeight: '700'
  },
  chipRow: {
    paddingVertical: 2,
    gap: 10
  },
  languageChip: {
    borderWidth: StyleSheet.hairlineWidth
  },
  formActions: {
    gap: spacing[1],
    marginTop: spacing[1]
  },
  textLinkWrap: {
    alignItems: 'center',
    paddingBottom: spacing[2]
  },
  divider: {
    marginVertical: spacing[2]
  },
  locationPanel: {
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing[2],
    marginBottom: spacing[2],
    gap: 6
  },
  locationValue: {
    lineHeight: 24
  },
  consentStack: {
    gap: spacing[1]
  },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    paddingRight: spacing[2]
  },
  consentLabel: {
    flex: 1,
    paddingVertical: 12
  },
  errorText: {
    marginTop: 6,
    marginLeft: 6,
    fontSize: typography.label
  },
  metricsRow: {
    flexDirection: 'row',
    gap: spacing[1]
  },
  quickActionStack: {
    gap: spacing[1]
  },
  purchasePreview: {
    gap: 8
  },
  purchasePreviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12
  },
  purchasePreviewText: {
    flex: 1,
    gap: 2
  },
  packageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 14
  },
  packageTitleWrap: {
    flex: 1,
    gap: 6
  },
  packageMetaWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: spacing[2],
    marginBottom: spacing[1]
  },
  detailRow: {
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(148,163,184,0.14)',
    gap: 4
  },
  detailValue: {
    lineHeight: 22
  },
  spacer12: {
    height: 12
  },
  spacer16: {
    marginTop: 16
  },
  actionRow: {
    gap: spacing[1],
    marginTop: spacing[2]
  },
  deviceStatusRow: {
    flexDirection: 'row'
  },
  readonlyNotice: {
    gap: 6,
    marginTop: 4
  },
  tabsWrap: {
    position: 'absolute',
    left: spacing[2],
    right: spacing[2],
    bottom: spacing[2]
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing[4]
  },
  overlayCard: {
    width: '100%',
    maxWidth: 320,
    alignItems: 'center',
    gap: 14
  },
  overlayTitle: {
    textAlign: 'center'
  },
  bootWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing[3]
  },
  bootCard: {
    alignItems: 'center',
    paddingVertical: spacing[5]
  },
  bootLogoRing: {
    width: 110,
    height: 110,
    borderRadius: 36,
    padding: 4,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[3]
  },
  bootLogoInner: {
    width: '100%',
    height: '100%',
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center'
  },
  bootLogo: {
    width: 56,
    height: 56,
    borderRadius: 18
  },
  bootTitle: {
    marginBottom: 10
  },
  bootBody: {
    textAlign: 'center',
    marginBottom: spacing[3]
  },
  bootSkeletons: {
    width: '100%'
  },
  dashboardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  dashboardIdentity: {
    flex: 1,
    marginRight: 12,
    gap: 4
  },
  heroSummaryPanel: {
    marginTop: spacing[1],
    borderRadius: radii.lg,
    padding: spacing[2],
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start'
  },
  heroSummaryBlock: {
    flex: 1,
    gap: 4
  },
  heroSummaryValue: {
    lineHeight: 22
  },
  heroProgressBadge: {
    minWidth: 88,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 2,
    alignItems: 'center'
  },
  languageModalWrap: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[4],
    justifyContent: 'center'
  },
  languageModalCard: {
    width: '100%',
    maxWidth: 340,
    alignSelf: 'center',
    padding: spacing[3],
    shadowColor: '#173A5E',
    shadowOpacity: 0.16,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 8
  },
  languageModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12
  },
  languageCloseButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center'
  },
  languageSearchInput: {
    marginTop: spacing[2]
  },
  languageListScroll: {
    marginTop: spacing[2],
    maxHeight: 220
  },
  languageModalList: {
    gap: 8,
    paddingBottom: 4
  },
  languageOption: {
    borderWidth: 1,
    borderRadius: radii.lg,
    paddingHorizontal: spacing[2],
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12
  },
  languageOptionText: {
    gap: 2
  },
  languageEmptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing[4]
  },
  backdropOrb: {
    position: 'absolute',
    borderRadius: 999,
    borderWidth: 1
  },
  backdropOrbTop: {
    width: 280,
    height: 280,
    top: -70,
    right: -90
  },
  backdropOrbBottom: {
    width: 220,
    height: 220,
    left: -40,
    bottom: 150
  },
  backdropBeam: {
    position: 'absolute',
    top: 110,
    left: 28,
    right: 28,
    height: 1
  },
  backdropFrame: {
    position: 'absolute',
    top: 156,
    left: 24,
    right: 24,
    bottom: 64,
    borderRadius: 42,
    borderWidth: StyleSheet.hairlineWidth
  },
  catalogHeroCard: {
    overflow: 'hidden',
    padding: 0
  },
  catalogHeroGradient: {
    padding: 22,
    gap: 16
  },
  catalogHeroHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12
  },
  catalogHeroText: {
    flex: 1,
    gap: 6
  },
  catalogRefreshButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1
  },
  catalogSearchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.lg,
    paddingHorizontal: 14,
    borderWidth: 1,
    gap: 8
  },
  catalogSearchInput: {
    flex: 1,
    height: 44,
    fontSize: 14
  },
  catalogSearchContent: {
    paddingLeft: 0
  },
  catalogControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8
  },
  catalogFilterRow: {
    flexDirection: 'row',
    gap: 6,
    flexShrink: 1
  },
  catalogFilterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1
  },
  catalogSortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1
  },
  catalogCountRow: {
    alignItems: 'flex-end'
  },
  pkgCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16
  },
  pkgIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center'
  },
  pkgCardTitle: {
    flex: 1,
    gap: 2
  },
  pkgPriceBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.pill
  },
  pkgStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    paddingVertical: 14,
    marginBottom: 16
  },
  pkgStat: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4
  },
  pkgStatDivider: {
    width: 1,
    height: 20
  }
});

export default App;
