import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '@/context/ThemeContext';
import PrimaryButton from './PrimaryButton';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

export interface StatusViewProps {
  mode?: 'loading' | 'error' | 'empty';
  icon?: IconName;
  title?: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean;
}

export default function StatusView({
  mode = 'empty',
  icon,
  title,
  message,
  actionLabel,
  onAction,
  compact = false,
}: StatusViewProps) {
  const { isDark, palette } = useTheme();
  const isError = mode === 'error';
  const isLoading = mode === 'loading';
  const iconName: IconName = icon || (isError ? 'cloud-off-outline' : 'notebook-outline');

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: isError ? (isDark ? '#2D1A1F' : '#FFF8F8') : palette.surface,
          borderColor: isError ? (isDark ? '#7F2E3D' : '#F3C7CB') : palette.border,
        },
        compact && styles.compact,
      ]}
      accessibilityRole={isError ? 'alert' : undefined}
    >
      {isLoading ? (
        <ActivityIndicator size={compact ? 'small' : 'large'} color={palette.primary} />
      ) : (
        <MaterialCommunityIcons
          name={iconName}
          size={compact ? 24 : 32}
          color={isError ? palette.red : palette.primary}
        />
      )}

      {!!title && (
        <Text style={[styles.title, { color: isError ? palette.red : palette.text }]}>
          {title}
        </Text>
      )}

      {!!message && (
        <Text style={[styles.message, { color: palette.muted }]}>{message}</Text>
      )}

      {!!actionLabel && !!onAction && !isLoading && (
        <PrimaryButton
          title={actionLabel}
          onPress={onAction}
          outline={isError}
          style={styles.button}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 26,
    marginVertical: 6,
  },
  compact: {
    paddingVertical: 16,
    paddingHorizontal: 14,
  },
  title: {
    fontSize: 14,
    fontWeight: '800',
    marginTop: 10,
    textAlign: 'center',
  },
  message: {
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
    marginTop: 6,
  },
  button: {
    marginTop: 14,
    minHeight: 40,
    paddingHorizontal: 18,
    paddingVertical: 8,
  },
});
