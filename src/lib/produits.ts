import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  writeBatch,
  getDocs,
} from "firebase/firestore";
import * as XLSX from "xlsx";
import { getFirebaseDb } from "@/lib/firebase";
import type { Produit } from "@/types";

const COLLECTION = "produits";

export function subscribeProduits(userId: string, callback: (produits: Produit[]) => void) {
  const q = query(collection(getFirebaseDb(), "users", userId, COLLECTION), orderBy("nom", "asc"));
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Produit, "id">) })));
  });
}

interface LigneExcelProduit {
  Produit?: string;
  Reference?: string;
  Famille?: string;
  PrixHt?: number;
  Tva?: number;
}

/**
 * Lit un fichier Excel exporté depuis kbmtoiture-prix.netlify.app ("Exporter Excel")
 * et retourne les produits qu'il contient. Ne touche à rien côté site externe —
 * lecture seule du fichier déjà téléchargé par l'utilisateur.
 */
export async function lireFichierExcelProduits(
  file: File
): Promise<Omit<Produit, "id" | "createdAt" | "updatedAt">[]> {
  const buffer = await file.arrayBuffer();
  const classeur = XLSX.read(buffer, { type: "array" });
  const feuille = classeur.Sheets[classeur.SheetNames[0]];
  const lignes = XLSX.utils.sheet_to_json<LigneExcelProduit>(feuille, { defval: "" });

  return lignes
    .filter((l) => l.Produit)
    .map((l) => ({
      nom: String(l.Produit).trim(),
      referenceFournisseur: l.Reference ? String(l.Reference).trim() : undefined,
      famille: l.Famille ? String(l.Famille).trim() : "Autre",
      prixHT: Number(l.PrixHt) || 0,
      tauxTVA: Number(l.Tva) || 0,
    }));
}

/**
 * Remplace entièrement le catalogue local par les produits fournis (import "miroir"
 * de l'export Excel) : supprime les anciens produits puis écrit les nouveaux, par
 * lots de 400 pour rester sous la limite Firestore de 500 opérations par batch.
 */
export async function remplacerCatalogueProduits(
  userId: string,
  produits: Omit<Produit, "id" | "createdAt" | "updatedAt">[]
) {
  const db = getFirebaseDb();
  const collectionRef = collection(db, "users", userId, COLLECTION);

  const existants = await getDocs(collectionRef);
  const aSupprimer = existants.docs.map((d) => d.ref);

  const now = Date.now();
  const aCreer = produits.map((p) => ({ ref: doc(collectionRef), data: { ...p, createdAt: now, updatedAt: now } }));

  const operations = [
    ...aSupprimer.map((ref) => ({ type: "delete" as const, ref })),
    ...aCreer.map((c) => ({ type: "set" as const, ref: c.ref, data: c.data })),
  ];

  for (let i = 0; i < operations.length; i += 400) {
    const batch = writeBatch(db);
    for (const op of operations.slice(i, i + 400)) {
      if (op.type === "delete") batch.delete(op.ref);
      else batch.set(op.ref, op.data);
    }
    await batch.commit();
  }

  return aCreer.length;
}
