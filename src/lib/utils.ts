import clsx, { type ClassValue } from "clsx";
import { startOfDay } from "date-fns/startOfDay";
import type { Chantier } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

const JOUR_MS = 24 * 60 * 60 * 1000;

function finEffective(chantier: Pick<Chantier, "dateDebut" | "dateFin">): number {
  return chantier.dateFin && chantier.dateFin > chantier.dateDebut
    ? chantier.dateFin
    : chantier.dateDebut;
}

export function joursChantier(chantier: Pick<Chantier, "dateDebut" | "dateFin">): number {
  const debut = startOfDay(new Date(chantier.dateDebut)).getTime();
  const fin = startOfDay(new Date(finEffective(chantier))).getTime();
  return Math.round((fin - debut) / JOUR_MS) + 1;
}

/**
 * Un chantier sur plusieurs jours (dateFin > dateDebut) doit apparaître sur chaque
 * journée qu'il couvre dans le planning, pas seulement le jour de début.
 */
export function chantierCouvreJour(
  chantier: Pick<Chantier, "dateDebut" | "dateFin">,
  jour: Date
): boolean {
  const debut = startOfDay(new Date(chantier.dateDebut)).getTime();
  const fin = startOfDay(new Date(finEffective(chantier))).getTime();
  const cible = startOfDay(jour).getTime();
  return cible >= debut && cible <= fin;
}

/**
 * Position du jour affiché dans la plage du chantier (1-indexé), pour afficher
 * "Jour 2/3" sur les journées de continuation d'un chantier multi-jours.
 */
export function indexJourChantier(
  chantier: Pick<Chantier, "dateDebut" | "dateFin">,
  jour: Date
): number {
  const debut = startOfDay(new Date(chantier.dateDebut)).getTime();
  const cible = startOfDay(jour).getTime();
  return Math.round((cible - debut) / JOUR_MS) + 1;
}

export function formatMontant(montant: number): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(montant);
}

export function formatDateCourte(ts: number): string {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
  }).format(new Date(ts));
}

export function formatDateLongue(ts: number): string {
  return new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(ts));
}

export function formatDureeHeures(h: number): string {
  if (h < 1) return `${Math.round(h * 60)} min`;
  if (Number.isInteger(h)) return `${h}h`;
  return `${Math.floor(h)}h${Math.round((h % 1) * 60)}`;
}

export function initiales(nom: string): string {
  return nom
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("");
}

/**
 * Firestore refuse silencieusement (sans erreur visible côté écran) tout champ dont
 * la valeur est `undefined` — contrairement à `null`, qui est accepté. Comme les
 * formulaires produisent naturellement des `undefined` pour les champs facultatifs
 * non remplis, on nettoie systématiquement l'objet juste avant chaque écriture
 * Firestore (création ou modification) pour éviter tout bouton "Enregistrer" qui
 * semble ne rien faire.
 */
export function nettoyerUndefined<T extends Record<string, unknown>>(obj: T): T {
  const copie = { ...obj };
  for (const cle of Object.keys(copie)) {
    if (copie[cle] === undefined) delete copie[cle];
  }
  return copie;
}
