import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View, ViewStyle } from 'react-native';
import { useTheme } from 'react-native-paper';
import { AppTheme } from '../../theme/paperTheme';

type LoadingSkeletonProps = {
  height: number;
  width?: number | `${number}%`;
  style?: ViewStyle;
};

export const LoadingSkeleton = ({ height, width = '100%', style }: LoadingSkeletonProps) => {
  const theme = useTheme<AppTheme>();
  const { palette, radii } = theme.custom;
  const opacity = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 700,
          useNativeDriver: true
        }),
        Animated.timing(opacity, {
          toValue: 0.45,
          duration: 700,
          useNativeDriver: true
        })
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        styles.skeleton,
        {
          height,
          width,
          borderRadius: radii.md,
          backgroundColor: palette.surfaceMuted,
          opacity
        },
        style
      ]}
    />
  );
};

export const SkeletonCard = () => (
  <View style={styles.card}>
    <LoadingSkeleton height={20} width="48%" />
    <LoadingSkeleton height={14} style={styles.mt12} />
    <LoadingSkeleton height={14} width="72%" style={styles.mt8} />
    <LoadingSkeleton height={44} style={styles.mt20} />
  </View>
);

const styles = StyleSheet.create({
  skeleton: {
    overflow: 'hidden'
  },
  card: {
    gap: 0
  },
  mt8: {
    marginTop: 8
  },
  mt12: {
    marginTop: 12
  },
  mt20: {
    marginTop: 20
  }
});
