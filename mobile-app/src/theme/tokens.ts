export type ThemeMode = 'dark' | 'light';

const spacingBase = 8;

export const spacing = {
  0: 0,
  1: spacingBase,
  2: spacingBase * 2,
  3: spacingBase * 3,
  4: spacingBase * 4,
  5: spacingBase * 5,
  6: spacingBase * 6,
  7: spacingBase * 7,
  8: spacingBase * 8,
  9: spacingBase * 9
} as const;

export const radii = {
  xs: 10,
  sm: 14,
  md: 18,
  lg: 22,
  xl: 28,
  pill: 999
} as const;

export const typography = {
  display: 38,
  h1: 32,
  h2: 26,
  h3: 22,
  title: 18,
  body: 15,
  bodyLarge: 16,
  label: 13,
  micro: 11
} as const;

export const shadows = {
  soft: {
    shadowColor: '#173A5E',
    shadowOpacity: 0.1,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5
  },
  card: {
    shadowColor: '#173A5E',
    shadowOpacity: 0.12,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 8
  },
  hero: {
    shadowColor: '#2F78C8',
    shadowOpacity: 0.16,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 14 },
    elevation: 10
  }
} as const;

export const getPalette = (mode: ThemeMode) => {
  if (mode === 'light') {
    return {
      mode,
      primary: '#2F78C8',
      primarySoft: '#E7F1FB',
      secondary: '#173A5E',
      background: '#F8FBFF',
      backgroundSecondary: '#EEF6FD',
      surface: '#FFFFFF',
      surfaceElevated: 'rgba(255,255,255,0.96)',
      surfaceMuted: '#E7F1FB',
      surfaceStrong: '#D6E6F7',
      textPrimary: '#173A5E',
      textSecondary: '#4C6D8F',
      textMuted: '#6F89A4',
      border: 'rgba(23, 58, 94, 0.08)',
      borderStrong: 'rgba(47, 120, 200, 0.2)',
      success: '#169B67',
      warning: '#C8841A',
      danger: '#C84F5D',
      info: '#2F78C8',
      heroGradient: ['#FFFFFF', '#F6FBFF', '#E7F1FB'] as const,
      accentGradient: ['#2F78C8', '#5A9BDF'] as const,
      glass: 'rgba(255,255,255,0.76)',
      overlay: 'rgba(23, 58, 94, 0.28)'
    };
  }

  return {
    mode,
    primary: '#6EA6E4',
    primarySoft: 'rgba(110, 166, 228, 0.18)',
    secondary: '#DCEBFA',
    background: '#0B2038',
    backgroundSecondary: '#102B49',
    surface: '#102842',
    surfaceElevated: 'rgba(16, 40, 66, 0.88)',
    surfaceMuted: '#143252',
    surfaceStrong: '#173A5E',
    textPrimary: '#F4F8FD',
    textSecondary: '#B4C7DC',
    textMuted: '#8BA5C1',
    border: 'rgba(255,255,255,0.08)',
    borderStrong: 'rgba(110, 166, 228, 0.24)',
    success: '#3CC58E',
    warning: '#F0B24E',
    danger: '#FF9AA3',
    info: '#79B6F0',
    heroGradient: ['#0E2742', '#173A5E', '#0B2038'] as const,
    accentGradient: ['#2F78C8', '#6EA6E4'] as const,
    glass: 'rgba(16, 40, 66, 0.7)',
    overlay: 'rgba(4, 9, 18, 0.58)'
  };
};

export type AppPalette = ReturnType<typeof getPalette>;
