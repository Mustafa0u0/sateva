import { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Icon, useTheme } from 'react-native-paper';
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
  palette
}: {
  item: TabItem<T>;
  active: boolean;
  onPress: () => void;
  palette: AppTheme['custom']['palette'];
}) => {
  const scale = useRef(new Animated.Value(1)).current;
  const pillOpacity = useRef(new Animated.Value(active ? 1 : 0)).current;
  const labelOpacity = useRef(new Animated.Value(active ? 1 : 0.55)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(pillOpacity, {
        toValue: active ? 1 : 0,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true
      }),
      Animated.timing(labelOpacity, {
        toValue: active ? 1 : 0.55,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true
      })
    ]).start();
  }, [active, pillOpacity, labelOpacity]);

  const handlePressIn = () => {
    Animated.spring(scale, {
      toValue: 0.9,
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

  const activePillColor = palette.mode === 'dark' ? palette.primary : '#0E2544';
  const iconColor = active ? '#FFFFFF' : palette.textMuted;
  const labelColor = active ? (palette.mode === 'dark' ? palette.primary : '#0E2544') : palette.textMuted;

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
        <View style={styles.tabContent}>
          <View style={styles.pillWrap}>
            <Animated.View
              style={[
                StyleSheet.absoluteFillObject,
                styles.pill,
                { backgroundColor: activePillColor, opacity: pillOpacity }
              ]}
            />
            <Icon source={item.icon} size={20} color={iconColor} />
          </View>
          <Animated.Text
            numberOfLines={1}
            style={[
              styles.label,
              { color: labelColor, opacity: labelOpacity },
              active ? styles.labelActive : styles.labelInactive
            ]}
          >
            {item.label}
          </Animated.Text>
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
          backgroundColor:
            palette.mode === 'dark'
              ? 'rgba(10, 27, 46, 0.94)'
              : 'rgba(255, 255, 255, 0.97)',
          borderColor:
            palette.mode === 'dark'
              ? 'rgba(110, 166, 228, 0.11)'
              : 'rgba(14, 37, 68, 0.06)',
          ...Platform.select({
            ios: {
              shadowColor: palette.mode === 'dark' ? '#000000' : '#0E2544',
              shadowOpacity: palette.mode === 'dark' ? 0.55 : 0.13,
              shadowRadius: 28,
              shadowOffset: { width: 0, height: -8 }
            },
            android: { elevation: 16 }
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
    overflow: 'hidden'
  },
  tabContent: {
    minHeight: 54,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 2,
    paddingVertical: 7
  },
  pillWrap: {
    width: 48,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden'
  },
  pill: {
    borderRadius: 15
  },
  label: {
    fontSize: 10,
    textAlign: 'center'
  },
  labelActive: {
    fontWeight: '700',
    letterSpacing: 0.1
  },
  labelInactive: {
    fontWeight: '500'
  }
});
