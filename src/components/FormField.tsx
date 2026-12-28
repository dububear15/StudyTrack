import React from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import colors from '@/constants/colors';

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
  return (
    <View>
      <Text style={styles.label}>
        {label}
        {optional && <Text style={styles.optional}> (optional)</Text>}
      </Text>
      <TextInput
        style={[styles.input, !!error && styles.inputError, style]}
        placeholderTextColor={colors.muted}
        {...inputProps}
      />
      {!!error && (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 7,
    marginTop: 12,
  },
  optional: {
    color: colors.muted,
    fontWeight: '400',
  },
  input: {
    height: 43,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 9,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    fontSize: 12,
    color: colors.text,
  },
  inputError: {
    borderColor: colors.red,
  },
  error: {
    color: colors.red,
    fontSize: 11,
    lineHeight: 15,
    marginTop: 4,
  },
});
