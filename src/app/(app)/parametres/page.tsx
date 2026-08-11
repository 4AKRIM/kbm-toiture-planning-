"use client";

import { useEffect, useState } from "react";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { getFirebaseDb } from "@/lib/firebase";
import { useAuth } from "@/lib/auth-context";
import { getInfosLegales, setInfosLegales, INFOS_LEGALES_PAR_DEFAUT } from "@/lib/infos-legales";
import type { ParametresUtilisateur, InfosLegalesEntreprise } from "@/types";
import { Loader2, Save, ShieldCheck } from "lucide-react";

const DEFAUT: ParametresUtilisateur = {
  nomEntreprise: "KBM Toiture",
  adresseDepart: null,
  heureDebutJournee: "08:00",
  heureFinJournee: "18:00",
  dureeParDefautHeures: 4,
  themeSombre: false,
};

export default function ParametresPage() {
  const { user } = useAuth();
  const [params, setParams] = useState<ParametresUtilisateur>(DEFAUT);
  const [legales, setLegales] = useState<InfosLegalesEntreprise>(INFOS_LEGALES_PAR_DEFAUT);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [savingLegales, setSavingLegales] = useState(false);
  const [savedLegales, setSavedLegales] = useState(false);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const ref = doc(getFirebaseDb(), "users", user.uid, "parametres", "general");
      const snap = await getDoc(ref);
      if (snap.exists()) setParams({ ...DEFAUT, ...(snap.data() as ParametresUtilisateur) });
      const infos = await getInfosLegales(user.uid);
      setLegales(infos);
      setLoading(false);
    })();
  }, [user]);

  async function handleSave() {
    if (!user) return;
    setSaving(true);
    try {
      const ref = doc(getFirebaseDb(), "users", user.uid, "parametres", "general");
      await setDoc(ref, params, { merge: true });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveLegales() {
    if (!user) return;
    setSavingLegales(true);
    try {
      await setInfosLegales(user.uid, legales);
      setSavedLegales(true);
      setTimeout(() => setSavedLegales(false), 2000);
    } finally {
      setSavingLegales(false);
    }
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-tuile-500" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 lg:py-8">
      <h1 className="mb-6 font-display text-[28px] font-semibold tracking-tight text-ardoise-900 dark:text-white">
        Paramètres
      </h1>

      {/* Planning */}
      <div className="mb-6 space-y-5 rounded-2xl border border-ardoise-200 bg-white p-5 shadow-card dark:border-ardoise-800 dark:bg-ardoise-900">
        <h2 className="font-display text-sm font-semibold text-ardoise-900 dark:text-white">
          Planning
        </h2>
        <Field label="Nom de l'entreprise">
          <input
            value={params.nomEntreprise}
            onChange={(e) => setParams((p) => ({ ...p, nomEntreprise: e.target.value }))}
            className={inputClass}
          />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Début de journée">
            <input
              type="time"
              value={params.heureDebutJournee}
              onChange={(e) => setParams((p) => ({ ...p, heureDebutJournee: e.target.value }))}
              className={inputClass}
            />
          </Field>
          <Field label="Fin de journée">
            <input
              type="time"
              value={params.heureFinJournee}
              onChange={(e) => setParams((p) => ({ ...p, heureFinJournee: e.target.value }))}
              className={inputClass}
            />
          </Field>
        </div>

        <Field label="Durée par défaut d'un chantier (heures)">
          <input
            type="number"
            min={0.5}
            step={0.5}
            value={params.dureeParDefautHeures}
            onChange={(e) =>
              setParams((p) => ({ ...p, dureeParDefautHeures: parseFloat(e.target.value) || 0 }))
            }
            className={inputClass}
          />
        </Field>

        <Field label="Adresse de départ (dépôt / atelier)">
          <input
            value={params.adresseDepart?.rue ?? ""}
            onChange={(e) =>
              setParams((p) => ({
                ...p,
                adresseDepart: {
                  rue: e.target.value,
                  ville: p.adresseDepart?.ville ?? "",
                  codePostal: p.adresseDepart?.codePostal ?? "",
                },
              }))
            }
            placeholder="Utilisée pour le calcul des trajets"
            className={inputClass}
          />
        </Field>

        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 rounded-xl bg-tuile-500 px-5 py-2.5 text-sm font-medium text-white hover:bg-tuile-600 disabled:opacity-60"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {saved ? "Enregistré ✓" : "Enregistrer"}
        </button>
      </div>

      {/* Informations légales — devis & factures */}
      <div className="space-y-5 rounded-2xl border border-ardoise-200 bg-white p-5 shadow-card dark:border-ardoise-800 dark:bg-ardoise-900">
        <div>
          <h2 className="font-display text-sm font-semibold text-ardoise-900 dark:text-white">
            Informations légales — Devis &amp; Factures
          </h2>
          <p className="mt-0.5 text-xs text-ardoise-500 dark:text-ardoise-400">
            Ces informations apparaissent automatiquement sur chaque devis et facture générés.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Nom de l'entreprise">
            <input
              value={legales.nomEntreprise}
              onChange={(e) => setLegales((l) => ({ ...l, nomEntreprise: e.target.value }))}
              className={inputClass}
            />
          </Field>
          <Field label="Forme juridique">
            <input
              value={legales.formeJuridique}
              onChange={(e) => setLegales((l) => ({ ...l, formeJuridique: e.target.value }))}
              placeholder="EI, EURL, auto-entrepreneur..."
              className={inputClass}
            />
          </Field>
        </div>

        <Field label="Adresse du siège">
          <input
            value={legales.adresse.rue}
            onChange={(e) =>
              setLegales((l) => ({ ...l, adresse: { ...l.adresse, rue: e.target.value } }))
            }
            className={inputClass}
          />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Code postal">
            <input
              value={legales.adresse.codePostal}
              onChange={(e) =>
                setLegales((l) => ({ ...l, adresse: { ...l.adresse, codePostal: e.target.value } }))
              }
              className={inputClass}
            />
          </Field>
          <Field label="Ville">
            <input
              value={legales.adresse.ville}
              onChange={(e) =>
                setLegales((l) => ({ ...l, adresse: { ...l.adresse, ville: e.target.value } }))
              }
              className={inputClass}
            />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="SIRET">
            <input
              value={legales.siret}
              onChange={(e) => setLegales((l) => ({ ...l, siret: e.target.value }))}
              className={inputClass}
            />
          </Field>
          <Field label="Téléphone">
            <input
              value={legales.telephone}
              onChange={(e) => setLegales((l) => ({ ...l, telephone: e.target.value }))}
              className={inputClass}
            />
          </Field>
        </div>
        <Field label="Email">
          <input
            value={legales.email}
            onChange={(e) => setLegales((l) => ({ ...l, email: e.target.value }))}
            className={inputClass}
          />
        </Field>

        <hr className="border-ardoise-100 dark:border-ardoise-800" />

        <Field label="TVA">
          <label className="flex items-center gap-2 text-sm text-ardoise-700 dark:text-ardoise-300">
            <input
              type="checkbox"
              checked={legales.franchiseEnBaseTVA}
              onChange={(e) => setLegales((l) => ({ ...l, franchiseEnBaseTVA: e.target.checked }))}
              className="h-4 w-4 rounded border-ardoise-300 accent-tuile-500"
            />
            Franchise en base de TVA (auto-entrepreneur) — mention &quot;TVA non applicable, art. 293 B du CGI&quot;
          </label>
        </Field>
        {!legales.franchiseEnBaseTVA && (
          <Field label="Numéro de TVA intracommunautaire">
            <input
              value={legales.numeroTVAIntracommunautaire ?? ""}
              onChange={(e) =>
                setLegales((l) => ({ ...l, numeroTVAIntracommunautaire: e.target.value }))
              }
              placeholder="FR XX XXXXXXXXX"
              className={inputClass}
            />
          </Field>
        )}

        <hr className="border-ardoise-100 dark:border-ardoise-800" />

        <div className="flex items-start gap-2 rounded-xl bg-tuile-50 p-3 dark:bg-tuile-500/10">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-tuile-500" />
          <p className="text-xs text-ardoise-600 dark:text-ardoise-300">
            La mention de l&apos;assurance décennale est <strong>obligatoire</strong> sur les devis et
            factures des entreprises du bâtiment (art. L243-2 du Code des assurances).
          </p>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Assureur décennale">
            <input
              value={legales.assuranceDecennaleAssureur}
              onChange={(e) =>
                setLegales((l) => ({ ...l, assuranceDecennaleAssureur: e.target.value }))
              }
              className={inputClass}
            />
          </Field>
          <Field label="N° de police">
            <input
              value={legales.assuranceDecennaleNumeroPolice}
              onChange={(e) =>
                setLegales((l) => ({ ...l, assuranceDecennaleNumeroPolice: e.target.value }))
              }
              className={inputClass}
            />
          </Field>
        </div>
        <Field label="Zone de couverture géographique">
          <input
            value={legales.assuranceDecennaleZoneCouverture}
            onChange={(e) =>
              setLegales((l) => ({ ...l, assuranceDecennaleZoneCouverture: e.target.value }))
            }
            className={inputClass}
          />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Assureur RC Pro (facultatif)">
            <input
              value={legales.assuranceRCProAssureur ?? ""}
              onChange={(e) => setLegales((l) => ({ ...l, assuranceRCProAssureur: e.target.value }))}
              className={inputClass}
            />
          </Field>
          <Field label="N° de police RC Pro">
            <input
              value={legales.assuranceRCProNumeroPolice ?? ""}
              onChange={(e) =>
                setLegales((l) => ({ ...l, assuranceRCProNumeroPolice: e.target.value }))
              }
              className={inputClass}
            />
          </Field>
        </div>

        <hr className="border-ardoise-100 dark:border-ardoise-800" />

        <div className="grid grid-cols-2 gap-4">
          <Field label="IBAN (facultatif)">
            <input
              value={legales.iban ?? ""}
              onChange={(e) => setLegales((l) => ({ ...l, iban: e.target.value }))}
              className={inputClass}
            />
          </Field>
          <Field label="BIC (facultatif)">
            <input
              value={legales.bic ?? ""}
              onChange={(e) => setLegales((l) => ({ ...l, bic: e.target.value }))}
              className={inputClass}
            />
          </Field>
        </div>
        <Field label="Délai de paiement (jours)">
          <input
            type="number"
            min={0}
            value={legales.delaiPaiementJours}
            onChange={(e) =>
              setLegales((l) => ({ ...l, delaiPaiementJours: parseInt(e.target.value, 10) || 0 }))
            }
            className={inputClass}
          />
        </Field>

        <button
          onClick={handleSaveLegales}
          disabled={savingLegales}
          className="flex items-center gap-2 rounded-xl bg-tuile-500 px-5 py-2.5 text-sm font-medium text-white hover:bg-tuile-600 disabled:opacity-60"
        >
          {savingLegales ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {savedLegales ? "Enregistré ✓" : "Enregistrer"}
        </button>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-medium text-ardoise-500 dark:text-ardoise-400">
        {label}
      </label>
      {children}
    </div>
  );
}

const inputClass =
  "w-full rounded-xl border border-ardoise-200 bg-white px-3 py-2 text-sm text-ardoise-900 outline-none transition-colors focus:border-tuile-500 dark:border-ardoise-700 dark:bg-ardoise-800 dark:text-white";
