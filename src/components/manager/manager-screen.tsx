import type { ReactNode } from 'react';
import { ActivityIndicator, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ManagerScreenProps = {
  title: string;
  subtitle?: string;
  addLabel?: string;
  onAdd?: () => void;
  loading?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  error?: string | null;
  children: ReactNode;
};

export function ManagerScreen({
  title,
  subtitle,
  addLabel = 'Ajouter',
  onAdd,
  loading = false,
  refreshing = false,
  onRefresh,
  error,
  children,
}: ManagerScreenProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const topPadding = Platform.select({ web: Spacing.six, default: insets.top + Spacing.four }) ?? Spacing.four;

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.contentContainer}
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.text}
            colors={[theme.text]}
          />
        ) : undefined
      }>
      <View
        style={[
          styles.container,
          { paddingTop: topPadding, paddingBottom: insets.bottom + BottomTabInset + Spacing.three },
        ]}>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <ThemedText type="subtitle">{title}</ThemedText>
            {subtitle ? (
              <ThemedText type="small" themeColor="textSecondary">
                {subtitle}
              </ThemedText>
            ) : null}
          </View>
          {onAdd ? (
            <Pressable
              onPress={onAdd}
              style={({ pressed }) => [
                styles.addButton,
                { backgroundColor: theme.backgroundElement },
                pressed && styles.pressed,
              ]}>
              <ThemedText type="smallBold">{addLabel}</ThemedText>
            </Pressable>
          ) : null}
        </View>

        {error ? (
          <View style={[styles.errorBanner, { backgroundColor: theme.backgroundElement }]}>
            <ThemedText type="small" style={styles.errorText}>
              {error}
            </ThemedText>
          </View>
        ) : null}

        {loading ? (
          <ActivityIndicator style={styles.loader} color={theme.text} />
        ) : (
          <View style={styles.list}>{children}</View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contentContainer: {
    alignItems: 'center',
  },
  container: {
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingHorizontal: Spacing.four,
    gap: Spacing.three,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.three,
  },
  headerText: {
    flex: 1,
    gap: Spacing.one,
  },
  addButton: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.three,
  },
  list: {
    gap: Spacing.three,
  },
  loader: {
    marginTop: Spacing.six,
  },
  errorBanner: {
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  errorText: {
    color: '#D14343',
  },
  pressed: {
    opacity: 0.7,
  },
});
