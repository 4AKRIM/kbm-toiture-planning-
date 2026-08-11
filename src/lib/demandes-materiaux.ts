import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  addDoc,
  updateDoc,
  deleteDoc,
  runTransaction,
  getDoc,
} from "firebase/firestore";
import { getFirebaseDb } from "@/lib/firebase";
import { nettoyerUndefined } from "@/lib/utils";
import type { DemandeMateriaux } from "@/types";

const COLLECTION = "demandesMateriaux";
const COMPTEURS_DOC = "compteursNumerotation";

export function subscribeDemandesMateriaux(
  userId: string,
  callback: (demandes: DemandeMateriaux[]) => void
) {
  const q = query(
    collection(getFirebaseDb(), "users", userId, COLLECTION),
    orderBy("createdAt", "desc")
  );
  return onSnapshot(q, (snap) => {
    callback(
      snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DemandeMateriaux, "id">) }))
    );
  });
}

export async function getDemandeMateriaux(userId: string, demandeId: string) {
  const ref = doc(getFirebaseDb(), "users", userId, COLLECTION, demandeId);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as Omit<DemandeMateriaux, "id">) };
}

/**
 * Numéro atomique (transaction Firestore, comme pour les devis/factures) pour
 * garantir qu'il n'y a jamais deux demandes avec le même numéro.
 * Format : DM2026-0001, remis à 1 chaque année civile.
 */
async function genererProchainNumero(userId: string): Promise<string> {
  const annee = new Date().getFullYear();
  const cle = `materiaux-${annee}`;
  const ref = doc(getFirebaseDb(), "users", userId, "parametres", COMPTEURS_DOC);

  const nouveauCompteur = await runTransaction(getFirebaseDb(), async (transaction) => {
    const snap = await transaction.get(ref);
    const data = snap.exists() ? snap.data() : {};
    const dernierCompteur = data?.[cle] ?? 0;
    const nouveau = dernierCompteur + 1;
    transaction.set(ref, { ...data, [cle]: nouveau }, { merge: true });
    return nouveau;
  });

  return `DM${annee}-${String(nouveauCompteur).padStart(4, "0")}`;
}

export async function creerDemandeMateriaux(
  userId: string,
  data: Omit<DemandeMateriaux, "id" | "numero" | "createdAt" | "updatedAt">
) {
  const numero = await genererProchainNumero(userId);
  const now = Date.now();
  const payload = nettoyerUndefined({ ...data, numero, createdAt: now, updatedAt: now });
  const ref = await addDoc(collection(getFirebaseDb(), "users", userId, COLLECTION), payload);
  return { id: ref.id, numero };
}

export async function updateDemandeMateriaux(
  userId: string,
  demandeId: string,
  data: Partial<DemandeMateriaux>
) {
  const ref = doc(getFirebaseDb(), "users", userId, COLLECTION, demandeId);
  const donneesModifiables: Partial<DemandeMateriaux> = { ...data };
  delete donneesModifiables.numero;
  const payload = nettoyerUndefined({ ...donneesModifiables, updatedAt: Date.now() });
  await updateDoc(ref, payload);
}

export async function supprimerDemandeMateriaux(userId: string, demandeId: string) {
  await deleteDoc(doc(getFirebaseDb(), "users", userId, COLLECTION, demandeId));
}
