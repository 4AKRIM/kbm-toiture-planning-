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
import type { DocumentVente, TypeDocumentVente } from "@/types";

const COLLECTION = "devisFactures";
const COMPTEURS_DOC = "compteursNumerotation";

/**
 * Firestore refuse silencieusement (erreur non affichée) tout champ dont la valeur
 * est `undefined` — contrairement à `null`, qui est accepté. Comme nos formulaires
 * produisent naturellement des `undefined` pour les champs facultatifs non remplis
 * (email, chantier rattaché, date d'échéance...), on nettoie systématiquement l'objet
 * juste avant écriture pour éviter tout blocage silencieux du bouton "Enregistrer".
 */
function nettoyerUndefined<T extends Record<string, unknown>>(obj: T): T {
  const copie = { ...obj };
  for (const cle of Object.keys(copie)) {
    if (copie[cle] === undefined) delete copie[cle];
  }
  return copie;
}

export function subscribeDocumentsVente(
  userId: string,
  callback: (documents: DocumentVente[]) => void
) {
  const q = query(
    collection(getFirebaseDb(), "users", userId, COLLECTION),
    orderBy("dateEmission", "desc")
  );
  return onSnapshot(q, (snap) => {
    callback(
      snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DocumentVente, "id">) }))
    );
  });
}

/**
 * Génère le prochain numéro pour un devis ou une facture, de façon atomique
 * (transaction Firestore) pour garantir qu'il n'y a jamais deux documents avec
 * le même numéro, même en cas de double-clic ou d'utilisation multi-appareil.
 * Format : D2026-0001 / F2026-0001, remis à 1 chaque année civile.
 */
async function genererProchainNumero(userId: string, type: TypeDocumentVente): Promise<string> {
  const annee = new Date().getFullYear();
  const prefixe = type === "devis" ? "D" : "F";
  const cle = `${type}-${annee}`;
  const ref = doc(getFirebaseDb(), "users", userId, "parametres", COMPTEURS_DOC);

  const nouveauCompteur = await runTransaction(getFirebaseDb(), async (transaction) => {
    const snap = await transaction.get(ref);
    const data = snap.exists() ? snap.data() : {};
    const dernierCompteur = data?.[cle] ?? 0;
    const nouveau = dernierCompteur + 1;
    transaction.set(ref, { ...data, [cle]: nouveau }, { merge: true });
    return nouveau;
  });

  return `${prefixe}${annee}-${String(nouveauCompteur).padStart(4, "0")}`;
}

export async function creerDocumentVente(
  userId: string,
  type: TypeDocumentVente,
  data: Omit<DocumentVente, "id" | "numero" | "type" | "createdAt" | "updatedAt">
) {
  const numero = await genererProchainNumero(userId, type);
  const now = Date.now();
  const payload = nettoyerUndefined({
    ...data,
    type,
    numero,
    createdAt: now,
    updatedAt: now,
  });
  const ref = await addDoc(collection(getFirebaseDb(), "users", userId, COLLECTION), payload);
  return { id: ref.id, numero };
}

export async function updateDocumentVente(
  userId: string,
  documentId: string,
  data: Partial<DocumentVente>
) {
  const ref = doc(getFirebaseDb(), "users", userId, COLLECTION, documentId);
  // Le numéro et le type ne doivent jamais être modifiés après création (traçabilité légale).
  const donneesModifiables: Partial<DocumentVente> = { ...data };
  delete donneesModifiables.numero;
  delete donneesModifiables.type;
  const payload = nettoyerUndefined({ ...donneesModifiables, updatedAt: Date.now() });
  await updateDoc(ref, payload);
}

export async function supprimerDocumentVente(userId: string, documentId: string) {
  // À n'utiliser que sur des brouillons : une facture émise ne doit légalement pas être supprimée,
  // seulement annulée (statut "annulee") ou corrigée par un avoir.
  await deleteDoc(doc(getFirebaseDb(), "users", userId, COLLECTION, documentId));
}

export async function getDocumentVente(userId: string, documentId: string) {
  const ref = doc(getFirebaseDb(), "users", userId, COLLECTION, documentId);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as Omit<DocumentVente, "id">) };
}

/**
 * Transforme un devis accepté en facture : crée un nouveau document de type "facture"
 * avec les mêmes lignes, un nouveau numéro, et une référence vers le devis d'origine.
 */
export async function transformerDevisEnFacture(userId: string, devis: DocumentVente) {
  const delaiJours = devis.infosLegales.delaiPaiementJours || 30;
  const dateEmission = Date.now();
  const dateEcheance = dateEmission + delaiJours * 24 * 60 * 60 * 1000;
  return creerDocumentVente(userId, "facture", {
    statut: "brouillon",
    clientId: devis.clientId,
    clientNom: devis.clientNom,
    clientAdresse: devis.clientAdresse,
    clientTelephone: devis.clientTelephone,
    clientEmail: devis.clientEmail,
    chantierId: devis.chantierId,
    dateEmission,
    dateEcheance,
    lignes: devis.lignes,
    acompteDemande: devis.acompteDemande,
    notes: devis.notes,
    conditionsParticulieres: devis.conditionsParticulieres,
    infosLegales: devis.infosLegales,
    devisOrigineId: devis.id,
  });
}
