import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import { AppTheme } from '../../theme/paperTheme';

type BadgeTone = 'success' | 'warning' | 'info' | 'neutral' | 'accent' | 'danger';

type StatusBadgeProps = {
  label: string;
  tone?: BadgeTone;
};

export const StatusBadge = ({ label, tone = 'neutral' }: StatusBadgeProps) => {
  const theme = useTheme<AppTheme>();
  const { palette, radii } = theme.custom;

  const backgroundColor =
    tone === 'success'
      ? `${palette.success}1F`
      : tone === 'warning'
        ? `${palette.warning}1F`
        : tone === 'info'
          ? `${palette.info}1F`
          : tone === 'accent'
            ? palette.primarySoft
            : tone === 'danger'
              ? `${palette.danger}1F`
              : palette.surfaceMuted;

  const color =
    tone === 'success'
      ? palette.success
      : tone === 'warning'
        ? palette.warning
        : tone === 'info'
          ? palette.info
          : tone === 'accent'
            ? palette.primary
            : tone === 'danger'
              ? palette.danger
              : palette.textSecondary;

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor,
          borderRadius: radii.pill,
          borderColor: tone === 'neutral' ? palette.border : `${color}22`
        }
      ]}
    >
      <Text style={[styles.label, { color }]}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderWidth: 1
  },
  label: {
    fontSize: 12,
    fontWeight: '700'
  }
});
