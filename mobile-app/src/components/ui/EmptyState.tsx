import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Icon, Text, useTheme } from 'react-native-paper';
import { AppTheme } from '../../theme/paperTheme';
import { AppButton } from './AppButton';
import { AppCard } from './AppCard';

type EmptyStateProps = {
  icon: string;
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
};

export const EmptyState = ({ icon, title, body, actionLabel, onAction }: EmptyStateProps) => {
  const theme = useTheme<AppTheme>();
  const { palette, radii } = theme.custom;

  return (
    <AppCard variant="subtle" style={[styles.card, { borderRadius: radii.xl }]}>
      <View style={[styles.iconWrap, { backgroundColor: palette.primarySoft }]}>
        <Icon source={icon} size={26} color={palette.primary} />
      </View>
      <Text variant="titleMedium" style={styles.title}>
        {title}
      </Text>
      <Text variant="bodyMedium" style={[styles.body, { color: palette.textSecondary }]}>
        {body}
      </Text>
      {actionLabel && onAction ? <AppButton label={actionLabel} onPress={onAction} /> : null}
    </AppCard>
  );
};

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    paddingVertical: 28
  },
  iconWrap: {
    width: 54,
    height: 54,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16
  },
  title: {
    textAlign: 'center',
    marginBottom: 8
  },
  body: {
    textAlign: 'center',
    marginBottom: 20
  }
});
