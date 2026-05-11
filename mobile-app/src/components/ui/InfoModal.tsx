import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Modal, Portal, Text, useTheme } from 'react-native-paper';
import { AppTheme } from '../../theme/paperTheme';
import { AppButton } from './AppButton';
import { AppCard } from './AppCard';

type InfoModalProps = {
  visible: boolean;
  title: string;
  body: string;
  primaryLabel: string;
  onPrimary: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
};

export const InfoModal = ({
  visible,
  title,
  body,
  primaryLabel,
  onPrimary,
  secondaryLabel,
  onSecondary
}: InfoModalProps) => {
  const theme = useTheme<AppTheme>();
  const { spacing } = theme.custom;

  return (
    <Portal>
      <Modal visible={visible} dismissable onDismiss={onSecondary || onPrimary} contentContainerStyle={styles.modal}>
        <AppCard variant="hero" style={{ padding: spacing[3] }}>
          <Text variant="headlineSmall" style={styles.title}>
            {title}
          </Text>
          <Text variant="bodyMedium" style={styles.body}>
            {body}
          </Text>
          <View style={styles.actions}>
            {secondaryLabel && onSecondary ? (
              <AppButton label={secondaryLabel} onPress={onSecondary} variant="secondary" compact />
            ) : null}
            <AppButton label={primaryLabel} onPress={onPrimary} compact />
          </View>
        </AppCard>
      </Modal>
    </Portal>
  );
};

const styles = StyleSheet.create({
  modal: {
    padding: 24
  },
  title: {
    marginBottom: 10
  },
  body: {
    marginBottom: 20
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10
  }
});
