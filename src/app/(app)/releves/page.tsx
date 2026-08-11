"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, ClipboardList, Search, MapPin } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { subscribeReleves } from "@/lib/releves";
import { subscribeClients } from "@/lib/clients";
import { ReleveDrawer } from "@/components/ReleveDrawer";
import { STATUTS_RELEVE, type Releve, type Client } from "@/types";
import { cn, formatDateCourte } from "@/lib/utils";

export default function RelevesPage() {
  const { user } = useAuth();
  const [releves, setReleves] = useState<Releve[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [recherche, setRecherche] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Releve | null>(null);

  useEffect(() => {
    if (!user) return;
    const u1 = subscribeReleves(user.uid, setReleves);
    const u2 = subscribeClients(user.uid, setClients);
    return () => {
      u1();
      u2();
    };
  }, [user]);

  const filtres = useMemo(() => {
    if (!recherche.trim()) return releves;
    const q = recherche.toLowerCase();
    return releves.filter(
      (r) => r.clientNom.toLowerCase().includes(q) || r.adresse.ville.toLowerCase().includes(q)
    );
  }, [releves, recherche]);

  function ouvrirNouveau() {
    setEditing(null);
    setDrawerOpen(true);
  }
  function ouvrirReleve(r: Releve) {
    setEditing(r);
    setDrawerOpen(true);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[28px] font-semibold tracking-tight text-ardoise-900 dark:text-white">
            Relevés
          </h1>
          <p className="text-sm text-ardoise-400">
            Fiche de relevé remplie au RDV, avant la création du chantier.
          </p>
        </div>
        <button
          onClick={ouvrirNouveau}
          className="flex items-center gap-2 rounded-full bg-gradient-to-r from-tuile-500 to-tuile-600 px-5 py-2.5 text-sm font-semibold text-white shadow-glow transition-transform hover:scale-[1.03] active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" /> Nouveau relevé
        </button>
      </div>

      <div className="mb-4 flex items-center gap-2 rounded-xl border border-ardoise-200 bg-white px-3 py-2 dark:border-ardoise-700 dark:bg-ardoise-900">
        <Search className="h-3.5 w-3.5 text-ardoise-400" />
        <input
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
          placeholder="Client ou ville..."
          className="w-full bg-transparent text-sm text-ardoise-700 outline-none placeholder:text-ardoise-400 dark:text-white"
        />
      </div>

      {filtres.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-ardoise-300 bg-white/50 px-6 py-16 text-center dark:border-ardoise-700 dark:bg-ardoise-900/50">
          <ClipboardList className="mb-2 h-6 w-6 text-ardoise-300" />
          <p className="mb-1 text-sm font-medium text-ardoise-700 dark:text-ardoise-200">
            Aucun relevé pour l&apos;instant
          </p>
          <button
            onClick={ouvrirNouveau}
            className="mt-3 rounded-xl bg-tuile-500 px-4 py-2 text-xs font-medium text-white hover:bg-tuile-600"
          >
            Créer le premier
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtres.map((r) => {
            const statutInfo = STATUTS_RELEVE.find((s) => s.value === r.statut);
            return (
              <button
                key={r.id}
                onClick={() => ouvrirReleve(r)}
                className="flex flex-col gap-2 rounded-2xl border border-ardoise-200 bg-white p-4 text-left shadow-card transition-shadow hover:shadow-card-hover dark:border-ardoise-800 dark:bg-ardoise-900"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium text-ardoise-900 dark:text-white">{r.clientNom}</p>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-2 py-0.5 text-xs font-medium",
                      statutBadgeClass(statutInfo?.couleur)
                    )}
                  >
                    {statutInfo?.label}
                  </span>
                </div>
                <p className="flex items-center gap-1 text-xs text-ardoise-500">
                  <MapPin className="h-3 w-3" /> {r.adresse.ville || "Ville non renseignée"}
                </p>
                <p className="text-xs text-ardoise-400">RDV le {formatDateCourte(r.dateRdv)}</p>
              </button>
            );
          })}
        </div>
      )}

      <ReleveDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        releve={editing}
        clients={clients}
      />
    </div>
  );
}

function statutBadgeClass(couleur?: string) {
  switch (couleur) {
    case "success":
      return "bg-success-50 text-success-600 dark:bg-success-500/10";
    case "danger":
      return "bg-danger-50 text-danger-600 dark:bg-danger-500/10";
    case "warning":
      return "bg-warning-50 text-warning-600 dark:bg-warning-500/10";
    case "info":
      return "bg-info-50 text-info-600 dark:bg-info-500/10";
    default:
      return "bg-ardoise-100 text-ardoise-600 dark:bg-ardoise-800 dark:text-ardoise-300";
  }
}
