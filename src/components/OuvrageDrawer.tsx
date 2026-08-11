"use client";

import { useEffect, useState } from "react";
import { X, Loader2, Trash2 } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { creerOuvrage, updateOuvrage, supprimerOuvrage } from "@/lib/ouvrages";
import { TAUX_TVA_OPTIONS, type Ouvrage, type TauxTVA } from "@/types";

interface Props {
  open: boolean;
  onClose: () => void;
  ouvrage?: Ouvrage | null;
}

export function OuvrageDrawer({ open, onClose, ouvrage }: Props) {
  const { user } = useAuth();
  const isEdit = !!ouvrage;

  const [nom, setNom] = useState("");
  const [description, setDescription] = useState("");
  const [unite, setUnite] = useState("forfait");
  const [prixTexte, setPrixTexte] = useState("0");
  const [tauxTVA, setTauxTVA] = useState<TauxTVA>(10);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (ouvrage) {
      setNom(ouvrage.nom);
      setDescription(ouvrage.description);
      setUnite(ouvrage.unite);
      setPrixTexte(String(ouvrage.prixUnitaireHT).replace(".", ","));
      setTauxTVA(ouvrage.tauxTVA);
    } else {
      setNom("");
      setDescription("");
      setUnite("forfait");
      setPrixTexte("0");
      setTauxTVA(10);
    }
  }, [ouvrage, open]);

  async function handleSave() {
    if (!user || !nom.trim()) return;
    setSaving(true);
    try {
      const prixUnitaireHT = parseFloat(prixTexte.replace(",", ".")) || 0;
      const data = {
        nom: nom.trim(),
        description: description.trim(),
        unite: unite.trim() || "forfait",
        prixUnitaireHT,
        tauxTVA,
      };
      if (isEdit && ouvrage) {
        await updateOuvrage(user.uid, ouvrage.id, data);
      } else {
        await creerOuvrage(user.uid, data);
      }
      onClose();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!user || !ouvrage) return;
    if (!confirm(`Supprimer "${ouvrage.nom}" du catalogue ?`)) return;
    await supprimerOuvrage(user.uid, ouvrage.id);
    onClose();
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/40 animate-fade-in" onClick={onClose} />
      <div className="relative flex h-full w-full max-w-md animate-slide-in-right flex-col bg-white shadow-2xl dark:bg-ardoise-900">
        <div className="flex items-center justify-between border-b border-ardoise-200 px-5 py-4 dark:border-ardoise-800">
          <h2 className="font-display text-lg font-semibold text-ardoise-900 dark:text-white">
            {isEdit ? "Modifier l'ouvrage" : "Nouvel ouvrage"}
          </h2>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ardoise-400 hover:bg-ardoise-100 dark:hover:bg-ardoise-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
          <Field label="Nom court (pour la recherche)">
            <input
              value={nom}
              onChange={(e) => setNom(e.target.value)}
              placeholder="Dépose de couverture"
              className={inputClass}
            />
          </Field>
          <Field label="Description (insérée telle quelle dans le devis)">
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={6}
              placeholder={"DÉPOSE DE COUVERTURE :\n- Dépose de la tuile existante avec évacuation des déchets en décharge agréée.\n- ..."}
              className={inputClass}
            />
          </Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Unité">
              <input
                value={unite}
                onChange={(e) => setUnite(e.target.value)}
                placeholder="m², ml, forfait"
                className={inputClass}
              />
            </Field>
            <Field label="Prix HT (€)">
              <input
                type="text"
                inputMode="decimal"
                value={prixTexte}
                onChange={(e) => setPrixTexte(e.target.value)}
                placeholder="0"
                className={inputClass}
              />
            </Field>
            <Field label="TVA">
              <select
                value={tauxTVA}
                onChange={(e) => setTauxTVA(parseFloat(e.target.value) as TauxTVA)}
                className={inputClass}
              >
                {TAUX_TVA_OPTIONS.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.value}%
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <p className="text-xs text-ardoise-400">
            Le prix indiqué ici est une base de départ — vous pourrez toujours l&apos;ajuster
            au moment de l&apos;insérer dans un devis précis.
          </p>
        </div>

        <div className="flex items-center justify-between border-t border-ardoise-200 px-5 py-4 dark:border-ardoise-800">
          {isEdit ? (
            <button
              onClick={handleDelete}
              className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-danger-500 hover:bg-danger-50 dark:hover:bg-danger-500/10"
            >
              <Trash2 className="h-4 w-4" /> Supprimer
            </button>
          ) : (
            <span />
          )}
          <button
            onClick={handleSave}
            disabled={saving || !nom.trim()}
            className="flex items-center gap-2 rounded-xl bg-tuile-500 px-5 py-2.5 text-sm font-medium text-white hover:bg-tuile-600 disabled:opacity-50"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Enregistrer
          </button>
        </div>
      </div>
    </div>
  );
}

const inputClass =
  "w-full rounded-xl border border-ardoise-200 bg-white px-3 py-2 text-sm text-ardoise-900 outline-none transition-colors focus:border-tuile-500 dark:border-ardoise-700 dark:bg-ardoise-800 dark:text-white";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-ardoise-500 dark:text-ardoise-400">
        {label}
      </label>
      {children}
    </div>
  );
}
