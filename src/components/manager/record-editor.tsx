import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type EditorField = {
  key: string;
  label: string;
  kind: 'text' | 'url' | 'number' | 'multiline' | 'select';
  options?: { value: string; label: string }[];
  placeholder?: string;
};

type RecordEditorProps = {
  visible: boolean;
  title: string;
  fields: EditorField[];
  initialValues: Record<string, string>;
  onClose: () => void;
  onSave: (values: Record<string, string>) => Promise<void>;
  onDelete?: () => Promise<void>;
  deleteLabel?: string;
};

export function RecordEditor({
  visible,
  title,
  fields,
  initialValues,
  onClose,
  onSave,
  onDelete,
  deleteLabel = 'Supprimer',
}: RecordEditorProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [values, setValues] = useState<Record<string, string>>(initialValues);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const wasVisible = useRef(false);

  useEffect(() => {
    if (visible && !wasVisible.current) {
      setValues(initialValues);
      setError(null);
      setConfirmDelete(false);
    }
    wasVisible.current = visible;
  }, [visible, initialValues]);

  async function run(action: () => Promise<void>) {
    setSaving(true);
    setError(null);
    try {
      await action();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setSaving(false);
    }
  }

  function setValue(key: string, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[styles.flex, { backgroundColor: theme.background }]}>
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingTop: insets.top + Spacing.four, paddingBottom: insets.bottom + Spacing.six },
          ]}
          keyboardShouldPersistTaps="handled">
          <ThemedText type="subtitle">{title}</ThemedText>

          {fields.map((field) => (
            <View key={field.key} style={styles.field}>
              <ThemedText type="small" themeColor="textSecondary">
                {field.label}
              </ThemedText>

              {field.kind === 'select' ? (
                <View style={styles.chips}>
                  {(field.options ?? []).map((option) => {
                    const selected = values[field.key] === option.value;
                    return (
                      <Pressable
                        key={option.value}
                        onPress={() => setValue(field.key, selected ? '' : option.value)}
                        style={({ pressed }) => [
                          styles.chip,
                          {
                            backgroundColor: selected
                              ? theme.backgroundSelected
                              : theme.backgroundElement,
                            borderColor: selected ? theme.text : 'transparent',
                          },
                          pressed && styles.pressed,
                        ]}>
                        <ThemedText type="small">{option.label}</ThemedText>
                      </Pressable>
                    );
                  })}
                </View>
              ) : (
                <TextInput
                  value={values[field.key] ?? ''}
                  onChangeText={(text) => setValue(field.key, text)}
                  placeholder={field.placeholder}
                  placeholderTextColor={theme.textSecondary}
                  keyboardType={
                    field.kind === 'number' ? 'numeric' : field.kind === 'url' ? 'url' : 'default'
                  }
                  autoCapitalize={field.kind === 'url' ? 'none' : 'sentences'}
                  autoCorrect={field.kind !== 'url'}
                  multiline={field.kind === 'multiline'}
                  style={[
                    styles.input,
                    field.kind === 'multiline' && styles.multiline,
                    { backgroundColor: theme.backgroundElement, color: theme.text },
                  ]}
                />
              )}
            </View>
          ))}

          {error ? (
            <ThemedText type="small" style={styles.error}>
              {error}
            </ThemedText>
          ) : null}

          <Pressable
            onPress={() => run(() => onSave(values))}
            disabled={saving}
            style={({ pressed }) => [
              styles.primaryButton,
              { backgroundColor: theme.backgroundSelected },
              (pressed || saving) && styles.pressed,
            ]}>
            {saving ? (
              <ActivityIndicator color={theme.text} />
            ) : (
              <ThemedText type="smallBold">Enregistrer</ThemedText>
            )}
          </Pressable>

          <Pressable
            onPress={onClose}
            disabled={saving}
            style={({ pressed }) => [
              styles.secondaryButton,
              { backgroundColor: theme.backgroundElement },
              pressed && styles.pressed,
            ]}>
            <ThemedText type="small">Annuler</ThemedText>
          </Pressable>

          {onDelete ? (
            <Pressable
              disabled={saving}
              onPress={() => {
                if (!confirmDelete) {
                  setConfirmDelete(true);
                  return;
                }
                void run(async () => {
                  await onDelete();
                  setConfirmDelete(false);
                });
              }}
              style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]}>
              <ThemedText type="small" style={styles.error}>
                {confirmDelete ? 'Confirmer la suppression' : deleteLabel}
              </ThemedText>
            </Pressable>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.four,
    gap: Spacing.three,
    maxWidth: 800,
    width: '100%',
    alignSelf: 'center',
  },
  field: {
    gap: Spacing.one,
  },
  input: {
    borderRadius: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    minHeight: 44,
    fontSize: 16,
  },
  multiline: {
    minHeight: 96,
    textAlignVertical: 'top',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  chip: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.five,
    borderWidth: 1,
  },
  primaryButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    borderRadius: Spacing.three,
    marginTop: Spacing.two,
  },
  secondaryButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    borderRadius: Spacing.three,
  },
  deleteButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  error: {
    color: '#D14343',
  },
  pressed: {
    opacity: 0.7,
  },
});
