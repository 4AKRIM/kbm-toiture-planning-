"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Search, Wrench } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { subscribeOuvrages } from "@/lib/ouvrages";
import { OuvrageDrawer } from "@/components/OuvrageDrawer";
import { formatMontant } from "@/lib/utils";
import type { Ouvrage } from "@/types";

export default function OuvragesPage() {
  const { user } = useAuth();
  const [ouvrages, setOuvrages] = useState<Ouvrage[]>([]);
  const [recherche, setRecherche] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Ouvrage | null>(null);

  useEffect(() => {
    if (!user) return;
    return subscribeOuvrages(user.uid, setOuvrages);
  }, [user]);

  const filtres = useMemo(() => {
    if (!recherche.trim()) return ouvrages;
    const q = recherche.toLowerCase();
    return ouvrages.filter(
      (o) => o.nom.toLowerCase().includes(q) || o.description.toLowerCase().includes(q)
    );
  }, [ouvrages, recherche]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:py-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[28px] font-semibold tracking-tight text-ardoise-900 dark:text-white">
            Mes ouvrages
          </h1>
          <p className="text-sm text-ardoise-500 dark:text-ardoise-400">
            Vos prestations types, prêtes à insérer dans un devis en un clic.
          </p>
        </div>
        <button
          onClick={() => {
            setEditing(null);
            setDrawerOpen(true);
          }}
          className="flex items-center gap-2 rounded-full bg-gradient-to-r from-tuile-500 to-tuile-600 px-5 py-2.5 text-sm font-semibold text-white shadow-glow transition-transform hover:scale-[1.03] active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" /> Nouvel ouvrage
        </button>
      </div>

      <div className="mb-5 flex items-center gap-2 rounded-xl border border-ardoise-200 bg-white px-3 py-2.5 dark:border-ardoise-700 dark:bg-ardoise-900">
        <Search className="h-4 w-4 text-ardoise-400" />
        <input
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
          placeholder="Rechercher un ouvrage..."
          className="w-full bg-transparent text-sm text-ardoise-700 outline-none placeholder:text-ardoise-400 dark:text-white"
        />
      </div>

      {filtres.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-ardoise-300 bg-white/50 px-6 py-16 text-center dark:border-ardoise-700 dark:bg-ardoise-900/50">
          <Wrench className="mb-2 h-6 w-6 text-ardoise-300" />
          <p className="mb-1 text-sm font-medium text-ardoise-700 dark:text-ardoise-200">
            {ouvrages.length === 0 ? "Aucun ouvrage enregistré" : "Aucun résultat"}
          </p>
          <p className="mb-4 text-xs text-ardoise-400">
            Enregistrez vos prestations types (dépose, pose, zinguerie...) pour ne plus les
            retaper à chaque devis.
          </p>
          {ouvrages.length === 0 && (
            <button
              onClick={() => setDrawerOpen(true)}
              className="rounded-xl bg-tuile-500 px-4 py-2 text-xs font-medium text-white hover:bg-tuile-600"
            >
              Ajouter mon premier ouvrage
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {filtres.map((o) => (
            <button
              key={o.id}
              onClick={() => {
                setEditing(o);
                setDrawerOpen(true);
              }}
              className="flex flex-col items-start gap-1 rounded-2xl bg-white p-4 text-left shadow-card transition-all hover:-translate-y-1 hover:shadow-card-hover dark:bg-ardoise-900"
            >
              <p className="font-display text-sm font-semibold text-ardoise-900 dark:text-white">
                {o.nom}
              </p>
              <p className="line-clamp-2 text-xs text-ardoise-500 dark:text-ardoise-400">
                {o.description || "Pas de description"}
              </p>
              <div className="mt-1 flex items-center gap-2 text-xs">
                <span className="rounded-full bg-ardoise-100 px-2 py-0.5 text-ardoise-600 dark:bg-ardoise-800 dark:text-ardoise-300">
                  {o.unite}
                </span>
                <span className="font-mono font-medium text-ardoise-700 dark:text-ardoise-300">
                  {formatMontant(o.prixUnitaireHT)} HT
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      <OuvrageDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} ouvrage={editing} />
    </div>
  );
}
