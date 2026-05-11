import { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Icon, Text, useTheme } from 'react-native-paper';
import { AppTheme } from '../../theme/paperTheme';

export type TabItem<T extends string> = {
  key: T;
  label: string;
  icon: string;
};

type AppTabsProps<T extends string> = {
  items: Array<TabItem<T>>;
  value: T;
  onChange: (value: T) => void;
};

const TabButton = <T extends string>({
  item,
  active,
  onPress,
  palette,
  borderRadius
}: {
  item: TabItem<T>;
  active: boolean;
  onPress: () => void;
  palette: AppTheme['custom']['palette'];
  borderRadius: number;
}) => {
  const scale = useRef(new Animated.Value(1)).current;
  const bgOpacity = useRef(new Animated.Value(active ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(bgOpacity, {
      toValue: active ? 1 : 0,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true
    }).start();
  }, [active, bgOpacity]);

  const handlePressIn = () => {
    Animated.spring(scale, {
      toValue: 0.88,
      useNativeDriver: true,
      speed: 50,
      bounciness: 4
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 20,
      bounciness: 6
    }).start();
  };

  const iconColor = active ? '#FFFFFF' : palette.textMuted;
  const labelColor = active ? '#FFFFFF' : palette.textSecondary;

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={styles.pressable}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      accessibilityLabel={item.label}
    >
      <Animated.View style={[styles.tabOuter, { transform: [{ scale }] }]}>
        <Animated.View
          style={[
            styles.activeBg,
            {
              borderRadius,
              backgroundColor: palette.primary,
              opacity: bgOpacity
            }
          ]}
        />
        <View style={styles.tabContent}>
          <View style={[styles.iconCircle, active && styles.iconCircleActive]}>
            <Icon source={item.icon} size={20} color={iconColor} />
          </View>
          <Text
            numberOfLines={1}
            style={[styles.label, active ? styles.labelActive : styles.labelInactive, { color: labelColor }]}
          >
            {item.label}
          </Text>
        </View>
      </Animated.View>
    </Pressable>
  );
};

export const AppTabs = <T extends string>({ items, value, onChange }: AppTabsProps<T>) => {
  const theme = useTheme<AppTheme>();
  const { palette, radii } = theme.custom;

  return (
    <View
      style={[
        styles.container,
        {
          borderRadius: radii.xl + 4,
          backgroundColor: palette.mode === 'dark' ? 'rgba(11, 32, 56, 0.82)' : 'rgba(255, 255, 255, 0.85)',
          borderColor: palette.mode === 'dark' ? 'rgba(110, 166, 228, 0.14)' : 'rgba(23, 58, 94, 0.08)',
          ...Platform.select({
            ios: {
              shadowColor: palette.mode === 'dark' ? '#000000' : '#173A5E',
              shadowOpacity: palette.mode === 'dark' ? 0.4 : 0.12,
              shadowRadius: 28,
              shadowOffset: { width: 0, height: -4 }
            },
            android: { elevation: 12 }
          })
        }
      ]}
    >
      <View style={styles.row}>
        {items.map((item) => (
          <TabButton
            key={item.key}
            item={item}
            active={item.key === value}
            onPress={() => onChange(item.key)}
            palette={palette}
            borderRadius={radii.xl - 2}
          />
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 6
  },
  row: {
    flexDirection: 'row',
    gap: 2
  },
  pressable: {
    flex: 1
  },
  tabOuter: {
    position: 'relative',
    overflow: 'hidden'
  },
  activeBg: {
    ...StyleSheet.absoluteFillObject
  },
  tabContent: {
    minHeight: 52,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 2,
    paddingVertical: 6
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center'
  },
  iconCircleActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.18)'
  },
  label: {
    fontSize: 10,
    textAlign: 'center'
  },
  labelActive: {
    fontWeight: '700',
    letterSpacing: 0.2
  },
  labelInactive: {
    fontWeight: '500'
  }
});
