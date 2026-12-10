import { useCallback, useEffect, useState } from 'react';

import { listRecords, type AirtableRecord } from '@/lib/airtable';

function messageOf(cause: unknown) {
  return cause instanceof Error ? cause.message : String(cause);
}

/** Charge une table Airtable et expose un rafraîchissement manuel. */
export function useAirtableRecords<TFields>(table: string) {
  const [records, setRecords] = useState<AirtableRecord<TFields>[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const apply = useCallback((next: AirtableRecord<TFields>[]) => {
    setRecords(next);
    setError(null);
  }, []);

  useEffect(() => {
    let cancelled = false;

    listRecords<TFields>(table)
      .then((next) => {
        if (!cancelled) apply(next);
      })
      .catch((cause) => {
        if (!cancelled) setError(messageOf(cause));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [table, apply]);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      apply(await listRecords<TFields>(table));
    } catch (cause) {
      setError(messageOf(cause));
    } finally {
      setLoading(false);
    }
  }, [table, apply]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      apply(await listRecords<TFields>(table));
    } catch (cause) {
      setError(messageOf(cause));
    } finally {
      setRefreshing(false);
    }
  }, [table, apply]);

  return { records, loading, refreshing, error, reload, refresh };
}
