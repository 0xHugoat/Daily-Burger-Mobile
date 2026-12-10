/**
 * Schéma de la base Airtable « Daily Burger ».
 * Les noms de champs doivent rester identiques à ceux de la base.
 */

export const TABLES = {
  abonnes: 'Abonnes',
  menus: 'Menus',
  choix: 'Choix_Quotidiens',
  feuilleRoute: 'Feuille_Route',
} as const;

export const HORAIRES = ['12h', '13h'] as const;
export const CHOIX_BURGER = ['Burger A', 'Burger B', 'Rien'] as const;
export const STATUTS_ABONNE = ['Actif', 'Resilie'] as const;
export const STATUTS_LIVRAISON = ['A livrer', 'Livre'] as const;

export type MenuFields = {
  Date?: string | null;
  Nom_Burger_A?: string | null;
  Description_A?: string | null;
  Image_A?: string | null;
  Nom_Burger_B?: string | null;
  Description_B?: string | null;
  Image_B?: string | null;
};

export type AbonneFields = {
  Nom?: string | null;
  Email?: string | null;
  Telephone?: string | null;
  Adresse?: string | null;
  Horaire?: (typeof HORAIRES)[number] | null;
  Repas_Semaine?: number | null;
  Credits_Restants?: number | null;
  Statut?: (typeof STATUTS_ABONNE)[number] | null;
  Stripe_Customer_ID?: string | null;
  Choix_Quotidiens?: string[] | null;
  Feuille_Route?: string[] | null;
};

export type ChoixFields = {
  ID_Choix?: number;
  Date_Livraison?: string | null;
  Choix?: (typeof CHOIX_BURGER)[number] | null;
  Abonne?: string[] | null;
};

export type RouteFields = {
  ID_Livraison?: number;
  Date?: string | null;
  Burger_Choisi?: (typeof CHOIX_BURGER)[number] | null;
  Statut_Livraison?: (typeof STATUTS_LIVRAISON)[number] | null;
  Abonne?: string[] | null;
  Adresse?: string[] | null;
  Telephone?: string[] | null;
  Horaire?: string[] | null;
};

/** Date du jour au format utilisé par la base : jj/mm/aaaa. */
export function todayFr() {
  return new Date().toLocaleDateString('fr-FR');
}

/** Convertit « jj/mm/aaaa » en timestamp (0 si illisible) pour trier. */
export function dateValue(value?: string | null) {
  if (!value) return 0;
  const [day, month, year] = value.split('/').map(Number);
  if (!day || !month || !year) return 0;
  return new Date(year, month - 1, day).getTime();
}

/** Affiche une valeur Airtable (texte, nombre, lookup multi-valeurs). */
export function display(value?: string | number | readonly string[] | null) {
  if (value === null || value === undefined) return '';
  return Array.isArray(value) ? value.join(', ') : String(value);
}

/** Chaîne vide -> null, pour vider proprement un champ Airtable. */
export function cleanText(value?: string) {
  const trimmed = (value ?? '').trim();
  return trimmed === '' ? null : trimmed;
}

/** Champ numérique : null si vide ou invalide. */
export function cleanNumber(value?: string) {
  const trimmed = (value ?? '').trim();
  if (trimmed === '') return null;
  const parsed = Number(trimmed.replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : null;
}

export function toOptions(values: readonly string[]) {
  return values.map((value) => ({ value, label: value }));
}
