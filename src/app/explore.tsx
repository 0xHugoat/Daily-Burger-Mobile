import { useState } from 'react';

import { CardRow, ManagerCard } from '@/components/manager/card';
import { ManagerScreen } from '@/components/manager/manager-screen';
import { RecordEditor, type EditorField } from '@/components/manager/record-editor';
import { ThemedText } from '@/components/themed-text';
import { useAirtableRecords } from '@/hooks/use-airtable-records';
import { deleteRecord, updateRecord } from '@/lib/airtable';
import {
  cleanNumber,
  cleanText,
  display,
  HORAIRES,
  STATUTS_ABONNE,
  TABLES,
  toOptions,
  type AbonneFields,
} from '@/lib/daily-burger';

const fields: EditorField[] = [
  { key: 'Nom', label: 'Nom', kind: 'text' },
  { key: 'Email', label: 'Email', kind: 'text' },
  { key: 'Telephone', label: 'Téléphone', kind: 'text' },
  { key: 'Adresse', label: 'Adresse', kind: 'text' },
  { key: 'Horaire', label: 'Horaire', kind: 'select', options: toOptions(HORAIRES) },
  { key: 'Repas_Semaine', label: 'Repas par semaine', kind: 'number' },
  { key: 'Credits_Restants', label: 'Crédits restants', kind: 'number' },
  { key: 'Statut', label: 'Statut', kind: 'select', options: toOptions(STATUTS_ABONNE) },
  { key: 'Stripe_Customer_ID', label: 'Stripe customer ID', kind: 'text' },
];

function toValues(record: AbonneFields): Record<string, string> {
  return Object.fromEntries(
    fields.map((field) => [field.key, display(record[field.key as keyof AbonneFields])]),
  );
}

export default function AbonnesScreen() {
  const { records, loading, refreshing, error, refresh } = useAirtableRecords<AbonneFields>(
    TABLES.abonnes,
  );
  const [editing, setEditing] = useState<{ id: string; values: Record<string, string> } | null>(null);
  const editingId = editing?.id ?? null;

  const abonnes = [...records].sort((a, b) =>
    display(a.fields.Nom).localeCompare(display(b.fields.Nom), 'fr'),
  );

  return (
    <ManagerScreen
      title="Abonnés"
      subtitle="Fiches, crédits et statut des abonnés."
      loading={loading}
      refreshing={refreshing}
      onRefresh={refresh}
      error={error}>
      {abonnes.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          Aucun abonné enregistré.
        </ThemedText>
      ) : null}

      {abonnes.map((record) => (
        <ManagerCard
          key={record.id}
          onPress={() => setEditing({ id: record.id, values: toValues(record.fields) })}>
          <ThemedText type="smallBold">{display(record.fields.Nom) || 'Sans nom'}</ThemedText>
          <CardRow label="Statut" value={display(record.fields.Statut)} />
          <CardRow label="Horaire" value={display(record.fields.Horaire)} />
          <CardRow label="Crédits" value={display(record.fields.Credits_Restants)} />
          <CardRow label="Repas/sem." value={display(record.fields.Repas_Semaine)} />
          <CardRow label="Téléphone" value={display(record.fields.Telephone)} />
          <CardRow label="Adresse" value={display(record.fields.Adresse)} />
          <CardRow label="Email" value={display(record.fields.Email)} />
        </ManagerCard>
      ))}

      <RecordEditor
        visible={editing !== null}
        title="Modifier l’abonné"
        fields={fields}
        initialValues={editing?.values ?? {}}
        onClose={() => setEditing(null)}
        onSave={async (values) => {
          const payload: AbonneFields = {
            Nom: cleanText(values.Nom),
            Email: cleanText(values.Email),
            Telephone: cleanText(values.Telephone),
            Adresse: cleanText(values.Adresse),
            Horaire: cleanText(values.Horaire) as AbonneFields['Horaire'],
            Repas_Semaine: cleanNumber(values.Repas_Semaine),
            Credits_Restants: cleanNumber(values.Credits_Restants),
            Statut: cleanText(values.Statut) as AbonneFields['Statut'],
            Stripe_Customer_ID: cleanText(values.Stripe_Customer_ID),
          };

          if (!editingId) return;
          await updateRecord<AbonneFields>(TABLES.abonnes, editingId, payload);

          setEditing(null);
          await refresh();
        }}
        onDelete={
          editingId
            ? async () => {
                await deleteRecord(TABLES.abonnes, editingId);
                setEditing(null);
                await refresh();
              }
            : undefined
        }
      />
    </ManagerScreen>
  );
}
