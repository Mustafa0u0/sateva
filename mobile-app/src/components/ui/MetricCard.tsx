import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Icon, Text, useTheme } from 'react-native-paper';
import { AppTheme } from '../../theme/paperTheme';
import { AppCard } from './AppCard';

type MetricCardProps = {
  icon: string;
  label: string;
  value: string;
  accent?: string;
};

export const MetricCard = ({ icon, label, value, accent }: MetricCardProps) => {
  const theme = useTheme<AppTheme>();
  const { palette, radii } = theme.custom;
  const color = accent || palette.primary;

  return (
    <AppCard variant="subtle" style={[styles.card, { borderRadius: radii.lg }]}>
      <View style={[styles.iconWrap, { backgroundColor: `${color}18` }]}>
        <Icon source={icon} size={18} color={color} />
      </View>
      <Text variant="titleLarge" style={styles.value}>
        {value}
      </Text>
      <Text variant="bodySmall" style={[styles.label, { color: palette.textSecondary }]}>
        {label}
      </Text>
    </AppCard>
  );
};

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 18
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18
  },
  value: {
    marginBottom: 4
  },
  label: {
    fontSize: 12
  }
});
