import { useState } from 'react';

import { CardRow, ManagerCard } from '@/components/manager/card';
import { ManagerScreen } from '@/components/manager/manager-screen';
import { RecordEditor, type EditorField } from '@/components/manager/record-editor';
import { ThemedText } from '@/components/themed-text';
import { useAirtableRecords } from '@/hooks/use-airtable-records';
import { deleteRecord, updateRecord } from '@/lib/airtable';
import {
  CHOIX_BURGER,
  cleanText,
  dateValue,
  display,
  TABLES,
  todayFr,
  toOptions,
  type AbonneFields,
  type ChoixFields,
} from '@/lib/daily-burger';

export default function ChoixScreen() {
  const abonnes = useAirtableRecords<AbonneFields>(TABLES.abonnes);
  const choix = useAirtableRecords<ChoixFields>(TABLES.choix);
  const [editing, setEditing] = useState<{ id: string; values: Record<string, string> } | null>(null);
  const editingId = editing?.id ?? null;

  const namesById = new Map(abonnes.records.map((record) => [record.id, display(record.fields.Nom)]));

  const fields: EditorField[] = [
    { key: 'Date_Livraison', label: 'Date de livraison (jj/mm/aaaa)', kind: 'text', placeholder: todayFr() },
    {
      key: 'Abonne',
      label: 'Abonné',
      kind: 'select',
      options: abonnes.records.map((record) => ({
        value: record.id,
        label: display(record.fields.Nom) || record.id,
      })),
    },
    { key: 'Choix', label: 'Choix', kind: 'select', options: toOptions(CHOIX_BURGER) },
  ];

  function toValues(record: ChoixFields): Record<string, string> {
    return {
      Date_Livraison: record.Date_Livraison ?? '',
      Abonne: record.Abonne?.[0] ?? '',
      Choix: record.Choix ?? '',
    };
  }

  const choices = [...choix.records].sort(
    (a, b) => dateValue(b.fields.Date_Livraison) - dateValue(a.fields.Date_Livraison),
  );

  return (
    <ManagerScreen
      title="Choix"
      subtitle="Les choix quotidiens des abonnés."
      loading={abonnes.loading || choix.loading}
      refreshing={abonnes.refreshing || choix.refreshing}
      onRefresh={() => Promise.all([abonnes.refresh(), choix.refresh()])}
      error={choix.error ?? abonnes.error}>
      {choices.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          Aucun choix enregistré.
        </ThemedText>
      ) : null}

      {choices.map((record) => (
        <ManagerCard
          key={record.id}
          onPress={() => setEditing({ id: record.id, values: toValues(record.fields) })}>
          <ThemedText type="smallBold">
            {namesById.get(record.fields.Abonne?.[0] ?? '') || 'Abonné inconnu'}
          </ThemedText>
          <CardRow label="Date" value={display(record.fields.Date_Livraison)} />
          <CardRow label="Choix" value={display(record.fields.Choix)} />
        </ManagerCard>
      ))}

      <RecordEditor
        visible={editing !== null}
        title="Modifier le choix"
        fields={fields}
        initialValues={editing?.values ?? {}}
        onClose={() => setEditing(null)}
        onSave={async (values) => {
          const payload: ChoixFields = {
            Date_Livraison: cleanText(values.Date_Livraison),
            Choix: cleanText(values.Choix) as ChoixFields['Choix'],
            Abonne: values.Abonne ? [values.Abonne] : null,
          };

          if (!editingId) return;
          await updateRecord<ChoixFields>(TABLES.choix, editingId, payload);

          setEditing(null);
          await choix.refresh();
        }}
        onDelete={
          editingId
            ? async () => {
                await deleteRecord(TABLES.choix, editingId);
                setEditing(null);
                await choix.refresh();
              }
            : undefined
        }
      />
    </ManagerScreen>
  );
}
