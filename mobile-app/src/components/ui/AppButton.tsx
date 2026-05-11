import React from 'react';
import { StyleSheet, ViewStyle } from 'react-native';
import { Button, useTheme } from 'react-native-paper';
import { AppTheme } from '../../theme/paperTheme';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

type AppButtonProps = {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  icon?: string;
  loading?: boolean;
  disabled?: boolean;
  compact?: boolean;
  style?: ViewStyle;
};

export const AppButton = ({
  label,
  onPress,
  variant = 'primary',
  icon,
  loading = false,
  disabled = false,
  compact = false,
  style
}: AppButtonProps) => {
  const theme = useTheme<AppTheme>();
  const { palette, radii } = theme.custom;

  const buttonColor =
    variant === 'primary'
      ? palette.primary
      : variant === 'secondary'
        ? palette.primarySoft
        : variant === 'danger'
          ? palette.danger
          : 'transparent';

  const textColor =
    variant === 'primary' || variant === 'danger'
      ? '#FFFFFF'
      : variant === 'secondary'
        ? palette.primary
        : palette.textSecondary;

  const borderColor =
    variant === 'primary'
      ? palette.primary
      : variant === 'secondary'
        ? palette.borderStrong
        : variant === 'danger'
          ? palette.danger
          : 'transparent';

  return (
    <Button
      mode={variant === 'ghost' ? 'text' : 'contained'}
      onPress={onPress}
      loading={loading}
      disabled={disabled}
      icon={icon}
      buttonColor={buttonColor}
      textColor={textColor}
      style={[
        styles.button,
        { borderRadius: radii.pill, borderColor },
        compact && styles.compactButton,
        variant === 'ghost' && styles.ghostButton,
        variant === 'primary' && styles.primaryButton,
        style
      ]}
      contentStyle={[styles.content, compact && styles.compactContent]}
      labelStyle={styles.label}
      rippleColor={palette.primarySoft}
    >
      {label}
    </Button>
  );
};

const styles = StyleSheet.create({
  button: {
    borderWidth: 1
  },
  primaryButton: {
    shadowColor: '#2F78C8',
    shadowOpacity: 0.14,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 5
  },
  compactButton: {
    minWidth: 0
  },
  ghostButton: {
    borderWidth: 0
  },
  content: {
    minHeight: 54,
    paddingHorizontal: 10
  },
  compactContent: {
    minHeight: 44,
    paddingHorizontal: 2
  },
  label: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.1
  }
});
