import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import PrimaryButton from './PrimaryButton';
import colors from '@/constants/colors';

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
  const isError = mode === 'error';
  const isLoading = mode === 'loading';
  const iconName: IconName = icon || (isError ? 'cloud-off-outline' : 'notebook-outline');

  return (
    <View
      style={[styles.card, isError && styles.errorCard, compact && styles.compact]}
      accessibilityRole={isError ? 'alert' : undefined}
    >
      {isLoading ? (
        <ActivityIndicator size={compact ? 'small' : 'large'} color={colors.primary} />
      ) : (
        <MaterialCommunityIcons
          name={iconName}
          size={compact ? 24 : 32}
          color={isError ? colors.red : colors.primary}
        />
      )}

      {!!title && (
        <Text style={[styles.title, isError && styles.errorTitle]}>
          {title}
        </Text>
      )}

      {!!message && (
        <Text style={styles.message}>{message}</Text>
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
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 26,
    marginVertical: 6,
  },
  errorCard: {
    borderColor: '#F3C7CB',
    backgroundColor: '#FFF8F8',
  },
  compact: {
    paddingVertical: 16,
    paddingHorizontal: 14,
  },
  title: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '800',
    marginTop: 10,
    textAlign: 'center',
  },
  errorTitle: {
    color: colors.red,
  },
  message: {
    color: colors.muted,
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
