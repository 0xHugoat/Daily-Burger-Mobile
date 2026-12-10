import { useState } from 'react';

import { CardRow, ManagerCard } from '@/components/manager/card';
import { ManagerScreen } from '@/components/manager/manager-screen';
import { RecordEditor, type EditorField } from '@/components/manager/record-editor';
import { ThemedText } from '@/components/themed-text';
import { useAirtableRecords } from '@/hooks/use-airtable-records';
import { createRecord, deleteRecord, updateRecord } from '@/lib/airtable';
import { cleanText, dateValue, display, TABLES, todayFr, type MenuFields } from '@/lib/daily-burger';

const fields: EditorField[] = [
  { key: 'Date', label: 'Date (jj/mm/aaaa)', kind: 'text', placeholder: '10/12/2026' },
  { key: 'Nom_Burger_A', label: 'Burger A — nom', kind: 'text' },
  { key: 'Description_A', label: 'Burger A — description', kind: 'multiline' },
  { key: 'Image_A', label: 'Burger A — URL de l’image', kind: 'url' },
  { key: 'Nom_Burger_B', label: 'Burger B — nom', kind: 'text' },
  { key: 'Description_B', label: 'Burger B — description', kind: 'multiline' },
  { key: 'Image_B', label: 'Burger B — URL de l’image', kind: 'url' },
];

function toValues(record?: MenuFields): Record<string, string> {
  if (!record) {
    const empty = Object.fromEntries(fields.map((field) => [field.key, '']));
    return { ...empty, Date: todayFr() };
  }
  return Object.fromEntries(fields.map((field) => [field.key, display(record[field.key as keyof MenuFields])]));
}

export default function MenusScreen() {
  const { records, loading, refreshing, error, refresh } = useAirtableRecords<MenuFields>(TABLES.menus);
  const [editing, setEditing] = useState<{ id: string | null; values: Record<string, string> } | null>(
    null,
  );
  const editingId = editing?.id ?? null;

  const menus = [...records].sort((a, b) => dateValue(b.fields.Date) - dateValue(a.fields.Date));

  return (
    <ManagerScreen
      title="Menus"
      subtitle="Les burgers du jour, enregistrés dans Airtable."
      addLabel="+ Menu"
      onAdd={() => setEditing({ id: null, values: toValues() })}
      loading={loading}
      refreshing={refreshing}
      onRefresh={refresh}
      error={error}>
      {menus.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          Aucun menu enregistré.
        </ThemedText>
      ) : null}

      {menus.map((record) => (
        <ManagerCard
          key={record.id}
          onPress={() => setEditing({ id: record.id, values: toValues(record.fields) })}>
          <ThemedText type="smallBold">{display(record.fields.Date) || 'Sans date'}</ThemedText>
          <CardRow label="Burger A" value={display(record.fields.Nom_Burger_A) || '—'} />
          <CardRow label="Burger B" value={display(record.fields.Nom_Burger_B) || '—'} />
        </ManagerCard>
      ))}

      <RecordEditor
        visible={editing !== null}
        title={editingId ? 'Modifier le menu' : 'Nouveau menu'}
        fields={fields}
        initialValues={editing?.values ?? {}}
        onClose={() => setEditing(null)}
        onSave={async (values) => {
          const payload = Object.fromEntries(
            fields.map((field) => [field.key, cleanText(values[field.key])]),
          ) as MenuFields;

          if (editingId) await updateRecord<MenuFields>(TABLES.menus, editingId, payload);
          else await createRecord<MenuFields>(TABLES.menus, payload);

          setEditing(null);
          await refresh();
        }}
        onDelete={
          editingId
            ? async () => {
                await deleteRecord(TABLES.menus, editingId);
                setEditing(null);
                await refresh();
              }
            : undefined
        }
      />
    </ManagerScreen>
  );
}
