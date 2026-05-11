import { Platform } from 'react-native';
import { MD3DarkTheme, MD3LightTheme, MD3Theme } from 'react-native-paper';
import { AppPalette, ThemeMode, getPalette, radii, shadows, spacing } from './tokens';

const displayFontFamily = Platform.select({
  ios: 'Avenir Next',
  android: 'sans-serif-medium',
  default: 'System'
});

const bodyFontFamily = Platform.select({
  ios: 'Avenir Next',
  android: 'sans-serif',
  default: 'System'
});

export type AppTheme = MD3Theme & {
  custom: {
    mode: ThemeMode;
    palette: AppPalette;
    spacing: typeof spacing;
    radii: typeof radii;
    shadows: typeof shadows;
  };
};

export const createAppTheme = (mode: ThemeMode): AppTheme => {
  const palette = getPalette(mode);
  const base = mode === 'dark' ? MD3DarkTheme : MD3LightTheme;

  return {
    ...base,
    dark: mode === 'dark',
    roundness: radii.lg,
    colors: {
      ...base.colors,
      primary: palette.primary,
      secondary: palette.secondary,
      tertiary: palette.info,
      background: palette.background,
      surface: palette.surface,
      surfaceVariant: palette.surfaceMuted,
      surfaceDisabled: palette.surfaceStrong,
      onPrimary: '#FFFFFF',
      onSecondary: '#FFFFFF',
      onBackground: palette.textPrimary,
      onSurface: palette.textPrimary,
      onSurfaceVariant: palette.textSecondary,
      outline: palette.border,
      outlineVariant: palette.borderStrong,
      error: palette.danger,
      onError: '#FFFFFF',
      scrim: palette.overlay,
      backdrop: palette.overlay
    },
    fonts: {
      ...base.fonts,
      displayLarge: {
        ...base.fonts.displayLarge,
        fontFamily: displayFontFamily,
        fontWeight: '700',
        fontSize: 40,
        lineHeight: 44,
        letterSpacing: -1.2
      },
      displayMedium: {
        ...base.fonts.displayMedium,
        fontFamily: displayFontFamily,
        fontWeight: '700',
        fontSize: 32,
        lineHeight: 36,
        letterSpacing: -0.8
      },
      headlineLarge: {
        ...base.fonts.headlineLarge,
        fontFamily: displayFontFamily,
        fontWeight: '700',
        fontSize: 28,
        lineHeight: 32,
        letterSpacing: -0.5
      },
      titleLarge: {
        ...base.fonts.titleLarge,
        fontFamily: displayFontFamily,
        fontWeight: '700',
        fontSize: 19,
        lineHeight: 24,
        letterSpacing: -0.2
      },
      titleMedium: {
        ...base.fonts.titleMedium,
        fontFamily: displayFontFamily,
        fontWeight: '600',
        fontSize: 16,
        lineHeight: 20
      },
      bodyLarge: {
        ...base.fonts.bodyLarge,
        fontFamily: bodyFontFamily,
        fontWeight: '500',
        fontSize: 16,
        lineHeight: 24
      },
      bodyMedium: {
        ...base.fonts.bodyMedium,
        fontFamily: bodyFontFamily,
        fontWeight: '400',
        fontSize: 14,
        lineHeight: 21
      },
      labelLarge: {
        ...base.fonts.labelLarge,
        fontFamily: displayFontFamily,
        fontWeight: '600',
        fontSize: 14,
        lineHeight: 18
      },
      labelMedium: {
        ...base.fonts.labelMedium,
        fontFamily: displayFontFamily,
        fontWeight: '600',
        fontSize: 12,
        lineHeight: 16
      }
    },
    custom: {
      mode,
      palette,
      spacing,
      radii,
      shadows
    }
  };
};
