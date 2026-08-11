import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  addDoc,
  updateDoc,
  deleteDoc,
  getDoc,
} from "firebase/firestore";
import { getFirebaseDb } from "@/lib/firebase";
import { nettoyerUndefined } from "@/lib/utils";
import { creerDocumentVente } from "@/lib/devis-factures";
import { getInfosLegales } from "@/lib/infos-legales";
import type { Releve } from "@/types";

const COLLECTION = "releves";

export function subscribeReleves(userId: string, callback: (items: Releve[]) => void) {
  const q = query(
    collection(getFirebaseDb(), "users", userId, COLLECTION),
    orderBy("dateRdv", "desc")
  );
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Releve, "id">) })));
  });
}

export async function getReleve(userId: string, releveId: string) {
  const ref = doc(getFirebaseDb(), "users", userId, COLLECTION, releveId);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as Omit<Releve, "id">) };
}

export async function createReleve(
  userId: string,
  data: Omit<Releve, "id" | "statut" | "createdAt" | "updatedAt">
) {
  const now = Date.now();
  const ref = await addDoc(
    collection(getFirebaseDb(), "users", userId, COLLECTION),
    nettoyerUndefined({ ...data, statut: "a_faire", createdAt: now, updatedAt: now })
  );
  return ref.id;
}

export async function updateReleve(userId: string, releveId: string, data: Partial<Releve>) {
  const ref = doc(getFirebaseDb(), "users", userId, COLLECTION, releveId);
  await updateDoc(ref, nettoyerUndefined({ ...data, updatedAt: Date.now() }));
}

export async function supprimerReleve(userId: string, releveId: string) {
  await deleteDoc(doc(getFirebaseDb(), "users", userId, COLLECTION, releveId));
}

/**
 * Crée un devis (brouillon, sans lignes) à partir des infos client/adresse
 * déjà saisies sur le relevé, puis marque le relevé comme transformé. Le
 * relevé reste consultable à côté pour remplir les lignes du devis (pas
 * d'auto-génération des lignes depuis les cases cochées pour l'instant).
 */
export async function transformerReleveEnDevis(userId: string, releve: Releve) {
  const infosLegales = await getInfosLegales(userId);
  const { id: devisId } = await creerDocumentVente(userId, "devis", {
    statut: "brouillon",
    clientId: releve.clientId ?? "",
    clientNom: releve.clientNom,
    clientAdresse: releve.adresse,
    clientTelephone: releve.telephone,
    dateEmission: Date.now(),
    lignes: [],
    notes: releve.notes,
    infosLegales,
    releveId: releve.id,
  });
  await updateReleve(userId, releve.id, { statut: "transforme", devisId });
  return devisId;
}
