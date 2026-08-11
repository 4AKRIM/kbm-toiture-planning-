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
import type { DevisMateriaux } from "@/types";

const COLLECTION = "devisMateriaux";
const COMPTEURS_DOC = "compteursNumerotation";

export function subscribeDevisMateriaux(
  userId: string,
  callback: (devis: DevisMateriaux[]) => void
) {
  const q = query(
    collection(getFirebaseDb(), "users", userId, COLLECTION),
    orderBy("createdAt", "desc")
  );
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DevisMateriaux, "id">) })));
  });
}

export async function getDevisMateriaux(userId: string, id: string) {
  const ref = doc(getFirebaseDb(), "users", userId, COLLECTION, id);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as Omit<DevisMateriaux, "id">) };
}

/**
 * Numéro atomique (transaction Firestore), format EST2026-0001, remis à 1
 * chaque année civile. Compteur distinct de celui des demandes matériaux
 * (préfixe "materiaux-estimation-{année}").
 */
async function genererProchainNumero(userId: string): Promise<string> {
  const annee = new Date().getFullYear();
  const cle = `materiaux-estimation-${annee}`;
  const ref = doc(getFirebaseDb(), "users", userId, "parametres", COMPTEURS_DOC);

  const nouveauCompteur = await runTransaction(getFirebaseDb(), async (transaction) => {
    const snap = await transaction.get(ref);
    const data = snap.exists() ? snap.data() : {};
    const dernierCompteur = data?.[cle] ?? 0;
    const nouveau = dernierCompteur + 1;
    transaction.set(ref, { ...data, [cle]: nouveau }, { merge: true });
    return nouveau;
  });

  return `EST${annee}-${String(nouveauCompteur).padStart(4, "0")}`;
}

export async function creerDevisMateriaux(
  userId: string,
  data: Omit<DevisMateriaux, "id" | "numero" | "createdAt" | "updatedAt">
) {
  const numero = await genererProchainNumero(userId);
  const now = Date.now();
  const payload = nettoyerUndefined({ ...data, numero, createdAt: now, updatedAt: now });
  const ref = await addDoc(collection(getFirebaseDb(), "users", userId, COLLECTION), payload);
  return { id: ref.id, numero };
}

export async function updateDevisMateriaux(
  userId: string,
  id: string,
  data: Partial<DevisMateriaux>
) {
  const ref = doc(getFirebaseDb(), "users", userId, COLLECTION, id);
  const donneesModifiables: Partial<DevisMateriaux> = { ...data };
  delete donneesModifiables.numero;
  const payload = nettoyerUndefined({ ...donneesModifiables, updatedAt: Date.now() });
  await updateDoc(ref, payload);
}

export async function supprimerDevisMateriaux(userId: string, id: string) {
  await deleteDoc(doc(getFirebaseDb(), "users", userId, COLLECTION, id));
}
