"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, PackageSearch, Search } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { subscribeDemandesMateriaux } from "@/lib/demandes-materiaux";
import { subscribeChantiers } from "@/lib/chantiers";
import { subscribeClients } from "@/lib/clients";
import { subscribeProduits } from "@/lib/produits";
import { DemandeMateriauxDrawer } from "@/components/DemandeMateriauxDrawer";
import type { DemandeMateriaux, Chantier, Client, Produit } from "@/types";
import { formatDateCourte } from "@/lib/utils";

export default function MateriauxPage() {
  const { user } = useAuth();
  const [demandes, setDemandes] = useState<DemandeMateriaux[]>([]);
  const [chantiers, setChantiers] = useState<Chantier[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [produits, setProduits] = useState<Produit[]>([]);
  const [recherche, setRecherche] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<DemandeMateriaux | null>(null);

  useEffect(() => {
    if (!user) return;
    const u1 = subscribeDemandesMateriaux(user.uid, setDemandes);
    const u2 = subscribeChantiers(user.uid, setChantiers);
    const u3 = subscribeClients(user.uid, setClients);
    const u4 = subscribeProduits(user.uid, setProduits);
    return () => {
      u1();
      u2();
      u3();
      u4();
    };
  }, [user]);

  const filtres = useMemo(() => {
    if (!recherche.trim()) return demandes;
    const q = recherche.toLowerCase();
    return demandes.filter(
      (d) =>
        d.chantierClient.toLowerCase().includes(q) ||
        d.numero.toLowerCase().includes(q) ||
        d.adresseChantier.toLowerCase().includes(q)
    );
  }, [demandes, recherche]);

  function ouvrirNouvelle() {
    setEditing(null);
    setDrawerOpen(true);
  }
  function ouvrirDemande(d: DemandeMateriaux) {
    setEditing(d);
    setDrawerOpen(true);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[28px] font-semibold tracking-tight text-ardoise-900 dark:text-white">
            Demandes matériaux
          </h1>
          <p className="text-sm text-ardoise-400">
            Demandes de devis matériaux à envoyer à votre fournisseur — sans prix.
          </p>
        </div>
        <button
          onClick={ouvrirNouvelle}
          className="flex items-center gap-2 rounded-full bg-gradient-to-r from-tuile-500 to-tuile-600 px-5 py-2.5 text-sm font-semibold text-white shadow-glow transition-transform hover:scale-[1.03] active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" /> Nouvelle demande
        </button>
      </div>

      <div className="mb-4 flex items-center gap-2 rounded-xl border border-ardoise-200 bg-white px-3 py-2 dark:border-ardoise-700 dark:bg-ardoise-900">
        <Search className="h-3.5 w-3.5 text-ardoise-400" />
        <input
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
          placeholder="Chantier, client ou numéro..."
          className="w-full bg-transparent text-sm text-ardoise-700 outline-none placeholder:text-ardoise-400 dark:text-white"
        />
      </div>

      {filtres.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-ardoise-300 bg-white/50 px-6 py-16 text-center dark:border-ardoise-700 dark:bg-ardoise-900/50">
          <PackageSearch className="mb-2 h-6 w-6 text-ardoise-300" />
          <p className="mb-1 text-sm font-medium text-ardoise-700 dark:text-ardoise-200">
            Aucune demande pour l&apos;instant
          </p>
          <button
            onClick={ouvrirNouvelle}
            className="mt-3 rounded-xl bg-tuile-500 px-4 py-2 text-xs font-medium text-white hover:bg-tuile-600"
          >
            Créer la première
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-ardoise-200 bg-white shadow-card dark:border-ardoise-800 dark:bg-ardoise-900">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ardoise-100 text-left text-xs text-ardoise-400 dark:border-ardoise-800">
                <th className="px-4 py-3 font-medium">Numéro</th>
                <th className="px-4 py-3 font-medium">Chantier / Client</th>
                <th className="px-4 py-3 font-medium">Adresse</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Lignes</th>
              </tr>
            </thead>
            <tbody>
              {filtres.map((d) => (
                <tr
                  key={d.id}
                  onClick={() => ouvrirDemande(d)}
                  className="cursor-pointer border-b border-ardoise-50 last:border-0 hover:bg-ardoise-50 dark:border-ardoise-800/60 dark:hover:bg-ardoise-800/40"
                >
                  <td className="px-4 py-3 font-mono text-xs text-ardoise-500">{d.numero}</td>
                  <td className="px-4 py-3 font-medium text-ardoise-900 dark:text-white">
                    {d.chantierClient}
                  </td>
                  <td className="px-4 py-3 text-ardoise-500">{d.adresseChantier || "—"}</td>
                  <td className="px-4 py-3 text-ardoise-500">
                    {formatDateCourte(d.createdAt)}
                  </td>
                  <td className="px-4 py-3 text-ardoise-500">{d.lignes.length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <DemandeMateriauxDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        demande={editing}
        chantiers={chantiers}
        clients={clients}
        produits={produits}
      />
    </div>
  );
}
