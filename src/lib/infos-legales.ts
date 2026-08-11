import { doc, getDoc, setDoc } from "firebase/firestore";
import { getFirebaseDb } from "@/lib/firebase";
import type { InfosLegalesEntreprise } from "@/types";

const DOC_ID = "infosLegales";

export const INFOS_LEGALES_PAR_DEFAUT: InfosLegalesEntreprise = {
  nomEntreprise: "KBM Toiture",
  formeJuridique: "",
  adresse: { rue: "", ville: "", codePostal: "" },
  siret: "",
  telephone: "",
  email: "",
  franchiseEnBaseTVA: false,
  numeroTVAIntracommunautaire: "",
  assuranceDecennaleAssureur: "",
  assuranceDecennaleNumeroPolice: "",
  assuranceDecennaleZoneCouverture: "France métropolitaine",
  assuranceRCProAssureur: "",
  assuranceRCProNumeroPolice: "",
  iban: "",
  bic: "",
  delaiPaiementJours: 30,
  tauxPenaliteRetard: "3 fois le taux d'intérêt légal",
  indemniteForfaitaireRecouvrement: 40,
};

export async function getInfosLegales(userId: string): Promise<InfosLegalesEntreprise> {
  const ref = doc(getFirebaseDb(), "users", userId, "parametres", DOC_ID);
  const snap = await getDoc(ref);
  if (!snap.exists()) return INFOS_LEGALES_PAR_DEFAUT;
  return { ...INFOS_LEGALES_PAR_DEFAUT, ...(snap.data() as InfosLegalesEntreprise) };
}

export async function setInfosLegales(userId: string, infos: InfosLegalesEntreprise) {
  const ref = doc(getFirebaseDb(), "users", userId, "parametres", DOC_ID);
  await setDoc(ref, infos, { merge: true });
}
