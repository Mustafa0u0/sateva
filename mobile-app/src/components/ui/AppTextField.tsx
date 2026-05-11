import React from 'react';
import { KeyboardTypeOptions, StyleSheet, View } from 'react-native';
import { HelperText, TextInput, useTheme } from 'react-native-paper';
import { AppTheme } from '../../theme/paperTheme';

type AppTextFieldProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  secureTextEntry?: boolean;
  keyboardType?: KeyboardTypeOptions;
  error?: string;
  disabled?: boolean;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
};

export const AppTextField = ({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry = false,
  keyboardType = 'default',
  error,
  disabled = false,
  autoCapitalize = 'none'
}: AppTextFieldProps) => {
  const theme = useTheme<AppTheme>();
  const { palette, radii } = theme.custom;

  return (
    <View style={styles.wrap}>
      <TextInput
        label={label}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        disabled={disabled}
        autoCapitalize={autoCapitalize}
        autoCorrect={false}
        mode="outlined"
        textColor={palette.textPrimary}
        outlineColor={palette.border}
        activeOutlineColor={error ? palette.danger : palette.primary}
        placeholderTextColor={palette.textMuted}
        style={[styles.input, { backgroundColor: palette.surfaceMuted }]}
        outlineStyle={{ borderRadius: radii.md }}
        contentStyle={styles.content}
      />
      <HelperText type="error" visible={Boolean(error)} style={styles.helper}>
        {error || ' '}
      </HelperText>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    marginBottom: 4
  },
  input: {
    fontSize: 15,
    minHeight: 58
  },
  content: {
    paddingHorizontal: 8
  },
  helper: {
    marginTop: 0,
    marginBottom: 0
  }
});
