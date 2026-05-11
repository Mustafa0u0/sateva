import React, { PropsWithChildren } from 'react';
import { StyleProp, StyleSheet, ViewStyle } from 'react-native';
import { Surface, useTheme } from 'react-native-paper';
import { AppTheme } from '../../theme/paperTheme';

type CardVariant = 'default' | 'subtle' | 'hero' | 'outlined';

type AppCardProps = PropsWithChildren<{
  variant?: CardVariant;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
}>;

export const AppCard = ({ children, variant = 'default', style, padded = true }: AppCardProps) => {
  const theme = useTheme<AppTheme>();
  const { palette, radii, shadows } = theme.custom;

  const backgroundColor =
    variant === 'hero'
      ? palette.glass
      : variant === 'subtle'
        ? palette.backgroundSecondary
        : palette.surface;

  return (
    <Surface
      style={[
        styles.card,
        {
          backgroundColor,
          borderRadius: variant === 'hero' ? radii.xl : radii.lg,
          borderColor: variant === 'outlined' || variant === 'hero' ? palette.borderStrong : palette.border
        },
        variant === 'hero' ? shadows.hero : shadows.card,
        padded && styles.padded,
        style
      ]}
      elevation={0}
    >
      {children}
    </Surface>
  );
};

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    overflow: 'hidden'
  },
  padded: {
    padding: 22
  }
});
