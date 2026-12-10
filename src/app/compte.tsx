import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { CardRow, ManagerCard } from '@/components/manager/card';
import { ManagerScreen } from '@/components/manager/manager-screen';
import { RecordEditor, type EditorField } from '@/components/manager/record-editor';
import { ThemedText } from '@/components/themed-text';
import { useAirtableRecords } from '@/hooks/use-airtable-records';
import { deleteRecord, type AirtableRecord, updateRecord } from '@/lib/airtable';
import {
  CHOIX_BURGER,
  cleanText,
  dateValue,
  display,
  STATUTS_LIVRAISON,
  TABLES,
  todayFr,
  toOptions,
  type AbonneFields,
  type RouteFields,
} from '@/lib/daily-burger';

export default function FeuilleRouteScreen() {
  const abonnes = useAirtableRecords<AbonneFields>(TABLES.abonnes);
  const route = useAirtableRecords<RouteFields>(TABLES.feuilleRoute);
  const [editing, setEditing] = useState<{ id: string; values: Record<string, string> } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const editingId = editing?.id ?? null;

  const namesById = new Map(abonnes.records.map((record) => [record.id, display(record.fields.Nom)]));

  const fields: EditorField[] = [
    { key: 'Date', label: 'Date (jj/mm/aaaa)', kind: 'text', placeholder: todayFr() },
    {
      key: 'Abonne',
      label: 'Abonné',
      kind: 'select',
      options: abonnes.records.map((record) => ({
        value: record.id,
        label: display(record.fields.Nom) || record.id,
      })),
    },
    { key: 'Burger_Choisi', label: 'Burger choisi', kind: 'select', options: toOptions(CHOIX_BURGER) },
    {
      key: 'Statut_Livraison',
      label: 'Statut de livraison',
      kind: 'select',
      options: toOptions(STATUTS_LIVRAISON),
    },
  ];

  function toValues(record: RouteFields): Record<string, string> {
    return {
      Date: record.Date ?? '',
      Abonne: record.Abonne?.[0] ?? '',
      Burger_Choisi: record.Burger_Choisi ?? '',
      Statut_Livraison: record.Statut_Livraison ?? '',
    };
  }

  async function toggleStatut(record: AirtableRecord<RouteFields>) {
    const next = record.fields.Statut_Livraison === 'Livre' ? 'A livrer' : 'Livre';
    setActionError(null);
    try {
      await updateRecord<RouteFields>(TABLES.feuilleRoute, record.id, { Statut_Livraison: next });
      await route.refresh();
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : String(cause));
    }
  }

  const deliveries = [...route.records].sort(
    (a, b) => dateValue(b.fields.Date) - dateValue(a.fields.Date),
  );

  return (
    <ManagerScreen
      title="Livraison"
      subtitle="Feuille de route du jour."
      loading={abonnes.loading || route.loading}
      refreshing={abonnes.refreshing || route.refreshing}
      onRefresh={() => Promise.all([abonnes.refresh(), route.refresh()])}
      error={actionError ?? route.error ?? abonnes.error}>
      {deliveries.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          Aucune livraison enregistrée.
        </ThemedText>
      ) : null}

      {deliveries.map((record) => {
        const livre = record.fields.Statut_Livraison === 'Livre';
        return (
          <ManagerCard
            key={record.id}
            onPress={() => setEditing({ id: record.id, values: toValues(record.fields) })}>
            <View style={styles.cardHeader}>
              <ThemedText type="smallBold">
                {namesById.get(record.fields.Abonne?.[0] ?? '') || 'Abonné inconnu'}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {display(record.fields.Horaire)}
              </ThemedText>
            </View>
            <CardRow label="Statut" value={display(record.fields.Statut_Livraison)} />
            <CardRow label="Date" value={display(record.fields.Date)} />
            <CardRow label="Burger" value={display(record.fields.Burger_Choisi)} />
            <CardRow label="Adresse" value={display(record.fields.Adresse)} />
            <CardRow label="Téléphone" value={display(record.fields.Telephone)} />
            <Pressable
              onPress={() => toggleStatut(record)}
              style={({ pressed }) => [styles.statusButton, pressed && styles.pressed]}>
              <ThemedText type="smallBold">
                {livre ? 'Remettre à livrer' : 'Marquer livré'}
              </ThemedText>
            </Pressable>
          </ManagerCard>
        );
      })}

      <RecordEditor
        visible={editing !== null}
        title="Modifier la livraison"
        fields={fields}
        initialValues={editing?.values ?? {}}
        onClose={() => setEditing(null)}
        onSave={async (values) => {
          const payload: RouteFields = {
            Date: cleanText(values.Date),
            Abonne: values.Abonne ? [values.Abonne] : null,
            Burger_Choisi: cleanText(values.Burger_Choisi) as RouteFields['Burger_Choisi'],
            Statut_Livraison: cleanText(values.Statut_Livraison) as RouteFields['Statut_Livraison'],
          };

          if (!editingId) return;
          await updateRecord<RouteFields>(TABLES.feuilleRoute, editingId, payload);

          setEditing(null);
          await route.refresh();
        }}
        onDelete={
          editingId
            ? async () => {
                await deleteRecord(TABLES.feuilleRoute, editingId);
                setEditing(null);
                await route.refresh();
              }
            : undefined
        }
      />
    </ManagerScreen>
  );
}

const styles = StyleSheet.create({
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  statusButton: {
    marginTop: 8,
    alignItems: 'center',
    paddingVertical: 8,
  },
  pressed: {
    opacity: 0.7,
  },
});
