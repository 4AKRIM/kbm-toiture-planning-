import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  addDoc,
  updateDoc,
  deleteDoc,
} from "firebase/firestore";
import { getFirebaseDb } from "@/lib/firebase";
import { nettoyerUndefined } from "@/lib/utils";
import type { Ouvrage } from "@/types";

const COLLECTION = "ouvrages";

export function subscribeOuvrages(
  userId: string,
  callback: (ouvrages: Ouvrage[]) => void
) {
  const q = query(
    collection(getFirebaseDb(), "users", userId, COLLECTION),
    orderBy("nom", "asc")
  );
  return onSnapshot(q, (snap) => {
    callback(
      snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Ouvrage, "id">) }))
    );
  });
}

export async function creerOuvrage(
  userId: string,
  data: Omit<Ouvrage, "id" | "createdAt" | "updatedAt">
) {
  const now = Date.now();
  const ref = await addDoc(
    collection(getFirebaseDb(), "users", userId, COLLECTION),
    nettoyerUndefined({ ...data, createdAt: now, updatedAt: now })
  );
  return ref.id;
}

export async function updateOuvrage(
  userId: string,
  ouvrageId: string,
  data: Partial<Ouvrage>
) {
  const ref = doc(getFirebaseDb(), "users", userId, COLLECTION, ouvrageId);
  await updateDoc(ref, nettoyerUndefined({ ...data, updatedAt: Date.now() }));
}

export async function supprimerOuvrage(userId: string, ouvrageId: string) {
  await deleteDoc(doc(getFirebaseDb(), "users", userId, COLLECTION, ouvrageId));
}
