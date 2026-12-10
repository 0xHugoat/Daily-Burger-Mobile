/**
 * Petit client Airtable REST.
 *
 * Le token et la base viennent de `.env.local` (ignoré par git) :
 *   EXPO_PUBLIC_AIRTABLE_TOKEN=pat...
 *   EXPO_PUBLIC_AIRTABLE_BASE_ID=app...
 *
 * Relance `npx expo start` après toute modification du fichier.
 */

const TOKEN = process.env.EXPO_PUBLIC_AIRTABLE_TOKEN;
const BASE_ID = process.env.EXPO_PUBLIC_AIRTABLE_BASE_ID;

const API_ROOT = 'https://api.airtable.com/v0';

export type AirtableRecord<TFields> = {
  id: string;
  createdTime: string;
  fields: TFields;
};

export class AirtableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AirtableError';
  }
}

type Query = Record<string, string | number | boolean | undefined>;

function getConfig() {
  if (!TOKEN || !BASE_ID) {
    throw new AirtableError(
      'Airtable non configuré : renseigne EXPO_PUBLIC_AIRTABLE_TOKEN et EXPO_PUBLIC_AIRTABLE_BASE_ID dans .env.local, puis relance Expo.',
    );
  }
  return { token: TOKEN, baseId: BASE_ID };
}

function buildUrl(path: string, query?: Query) {
  const { baseId } = getConfig();
  const search = Object.entries(query ?? {})
    .filter(([, value]) => value !== undefined && value !== '')
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
    .join('&');

  return `${API_ROOT}/${baseId}${path}${search ? `?${search}` : ''}`;
}

async function request<T>(
  path: string,
  init: { method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'; query?: Query; body?: unknown } = {},
) {
  const { token } = getConfig();
  const hasBody = init.body !== undefined;

  const response = await fetch(buildUrl(path, init.query), {
    method: init.method ?? 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      ...(hasBody ? { 'Content-Type': 'application/json' } : {}),
    },
    body: hasBody ? JSON.stringify(init.body) : undefined,
  });

  if (!response.ok) {
    let message = `${response.status} ${response.statusText}`.trim();
    try {
      const data = (await response.json()) as {
        error?: string | { message?: string; type?: string };
      };
      if (typeof data.error === 'string') message = data.error;
      else if (data.error?.message) message = data.error.message;
    } catch {
      // Réponse non JSON : on garde le statut HTTP.
    }
    throw new AirtableError(message);
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

/** Liste tous les enregistrements d'une table (pagination incluse). */
export async function listRecords<TFields>(
  table: string,
  options?: {
    view?: string;
    filterByFormula?: string;
    sort?: { field: string; direction?: 'asc' | 'desc' }[];
    pageSize?: number;
  },
) {
  const records: AirtableRecord<TFields>[] = [];
  let offset: string | undefined;

  for (let page = 0; page < 20; page += 1) {
    const query: Query = {
      pageSize: options?.pageSize ?? 100,
      view: options?.view,
      filterByFormula: options?.filterByFormula,
      offset,
    };

    (options?.sort ?? []).forEach((sort, index) => {
      query[`sort[${index}][field]`] = sort.field;
      query[`sort[${index}][direction]`] = sort.direction ?? 'asc';
    });

    const data = await request<{ records: AirtableRecord<TFields>[]; offset?: string }>(
      `/${encodeURIComponent(table)}`,
      { query },
    );

    records.push(...data.records);
    offset = data.offset;
    if (!offset) break;
  }

  return records;
}

export function createRecord<TFields>(table: string, fields: Partial<TFields>) {
  return request<AirtableRecord<TFields>>(`/${encodeURIComponent(table)}`, {
    method: 'POST',
    body: { fields, typecast: true },
  });
}

export function updateRecord<TFields>(table: string, recordId: string, fields: Partial<TFields>) {
  return request<AirtableRecord<TFields>>(
    `/${encodeURIComponent(table)}/${encodeURIComponent(recordId)}`,
    { method: 'PATCH', body: { fields, typecast: true } },
  );
}

export function deleteRecord(table: string, recordId: string) {
  return request<void>(`/${encodeURIComponent(table)}/${encodeURIComponent(recordId)}`, {
    method: 'DELETE',
  });
}
