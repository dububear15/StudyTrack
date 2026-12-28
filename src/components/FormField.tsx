import React from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { useTheme } from '@/context/ThemeContext';

export interface FormFieldProps extends TextInputProps {
  label: string;
  optional?: boolean;
  error?: string;
}

export default function FormField({
  label,
  optional = false,
  error,
  style,
  ...inputProps
}: FormFieldProps) {
  const { palette } = useTheme();
  return (
    <View>
      <Text style={[styles.label, { color: palette.text }]}>
        {label}
        {optional && <Text style={[styles.optional, { color: palette.muted }]}> (optional)</Text>}
      </Text>
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: palette.surface,
            borderColor: error ? palette.red : palette.border,
            color: palette.text,
          },
          style,
        ]}
        placeholderTextColor={palette.muted}
        {...inputProps}
      />
      {!!error && (
        <Text accessibilityRole="alert" style={[styles.error, { color: palette.red }]}>
          {error}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 7,
    marginTop: 12,
  },
  optional: {
    fontWeight: '400',
  },
  input: {
    height: 43,
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 12,
    fontSize: 12,
  },
  error: {
    fontSize: 11,
    lineHeight: 15,
    marginTop: 4,
  },
});
