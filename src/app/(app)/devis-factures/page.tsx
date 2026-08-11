"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Plus, FileText, Search, TrendingUp, AlertCircle, Clock, Download } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { subscribeDocumentsVente } from "@/lib/devis-factures";
import { subscribeClients } from "@/lib/clients";
import { subscribeChantiers } from "@/lib/chantiers";
import { DocumentVenteDrawer } from "@/components/DocumentVenteDrawer";
import { ExportPdfPanel } from "@/components/ExportPdfPanel";
import {
  STATUTS_DEVIS,
  STATUTS_FACTURE,
  calculerTotaux,
  type DocumentVente,
  type TypeDocumentVente,
  type Client,
  type Chantier,
} from "@/types";
import { cn, formatMontant, formatDateCourte } from "@/lib/utils";

type Onglet = "devis" | "factures";

export default function DevisFacturesPage() {
  return (
    <Suspense>
      <DevisFacturesContent />
    </Suspense>
  );
}

function DevisFacturesContent() {
  const { user } = useAuth();
  const params = useSearchParams();
  const router = useRouter();
  const [documents, setDocuments] = useState<DocumentVente[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [chantiers, setChantiers] = useState<Chantier[]>([]);
  const [onglet, setOnglet] = useState<Onglet>("devis");
  const [recherche, setRecherche] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<DocumentVente | null>(null);
  const [exportOpen, setExportOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    const u1 = subscribeDocumentsVente(user.uid, setDocuments);
    const u2 = subscribeClients(user.uid, setClients);
    const u3 = subscribeChantiers(user.uid, setChantiers);
    return () => {
      u1();
      u2();
      u3();
    };
  }, [user]);

  // Ouverture directe d'un document depuis une notification (?id=...).
  useEffect(() => {
    const id = params.get("id");
    if (!id || documents.length === 0) return;
    const doc = documents.find((d) => d.id === id);
    if (!doc) return;
    setOnglet(doc.type === "devis" ? "devis" : "factures");
    setEditing(doc);
    setDrawerOpen(true);
    router.replace("/devis-factures");
  }, [params, documents, router]);

  const type: TypeDocumentVente = onglet === "devis" ? "devis" : "facture";

  const filtres = useMemo(() => {
    let items = documents.filter((d) => d.type === type);
    if (recherche.trim()) {
      const q = recherche.toLowerCase();
      items = items.filter(
        (d) => d.clientNom.toLowerCase().includes(q) || d.numero.toLowerCase().includes(q)
      );
    }
    return items;
  }, [documents, type, recherche]);

  const stats = useMemo(() => {
    const devis = documents.filter((d) => d.type === "devis");
    const factures = documents.filter((d) => d.type === "facture");
    const devisEnAttente = devis.filter((d) => d.statut === "envoye");
    const facturesImpayees = factures.filter((d) => d.statut === "impayee");
    const caEncaisse = factures
      .filter((f) => f.statut === "payee")
      .reduce((sum, f) => sum + calculerTotaux(f.lignes).totalTTC, 0);

    return {
      montantDevisEnAttente: devisEnAttente.reduce(
        (sum, d) => sum + calculerTotaux(d.lignes).totalTTC,
        0
      ),
      nbDevisEnAttente: devisEnAttente.length,
      montantImpaye: facturesImpayees.reduce((sum, f) => sum + calculerTotaux(f.lignes).totalTTC, 0),
      nbImpayees: facturesImpayees.length,
      caEncaisse,
    };
  }, [documents]);

  function ouvrirNouveau() {
    setEditing(null);
    setDrawerOpen(true);
  }
  function ouvrirDocument(d: DocumentVente) {
    setEditing(d);
    setDrawerOpen(true);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-[28px] font-semibold tracking-tight text-ardoise-900 dark:text-white">
          Devis &amp; Factures
        </h1>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setExportOpen(true)}
            className="flex items-center gap-2 rounded-full border border-ardoise-200 bg-white px-4 py-2.5 text-sm font-medium text-ardoise-600 transition-colors hover:bg-ardoise-50 dark:border-ardoise-700 dark:bg-ardoise-900 dark:text-ardoise-300 dark:hover:bg-ardoise-800"
          >
            <Download className="h-4 w-4" /> Exporter
          </button>
          <button
            onClick={ouvrirNouveau}
            className="flex items-center gap-2 rounded-full bg-gradient-to-r from-tuile-500 to-tuile-600 px-5 py-2.5 text-sm font-semibold text-white shadow-glow transition-transform hover:scale-[1.03] active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" /> Nouveau {onglet === "devis" ? "devis" : "facture"}
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard
          icon={Clock}
          label="Devis en attente"
          value={formatMontant(stats.montantDevisEnAttente)}
          sub={`${stats.nbDevisEnAttente} devis envoyé(s)`}
          color="info"
        />
        <StatCard
          icon={AlertCircle}
          label="Factures impayées"
          value={formatMontant(stats.montantImpaye)}
          sub={`${stats.nbImpayees} facture(s)`}
          color="danger"
        />
        <StatCard
          icon={TrendingUp}
          label="Encaissé"
          value={formatMontant(stats.caEncaisse)}
          sub="factures payées"
          color="success"
        />
      </div>

      {/* Onglets + recherche */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-xl border border-ardoise-200 bg-white p-1 dark:border-ardoise-700 dark:bg-ardoise-900">
          {(["devis", "factures"] as Onglet[]).map((o) => (
            <button
              key={o}
              onClick={() => setOnglet(o)}
              className={cn(
                "rounded-lg px-4 py-1.5 text-sm font-medium capitalize transition-colors",
                onglet === o
                  ? "bg-tuile-500 text-white"
                  : "text-ardoise-500 hover:bg-ardoise-100 dark:text-ardoise-400 dark:hover:bg-ardoise-800"
              )}
            >
              {o === "devis" ? "Devis" : "Factures"}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-ardoise-200 bg-white px-3 py-2 dark:border-ardoise-700 dark:bg-ardoise-900">
          <Search className="h-3.5 w-3.5 text-ardoise-400" />
          <input
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            placeholder="Client ou numéro..."
            className="w-44 bg-transparent text-xs text-ardoise-700 outline-none placeholder:text-ardoise-400 dark:text-white"
          />
        </div>
      </div>

      {/* Liste */}
      {filtres.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-ardoise-300 bg-white/50 px-6 py-16 text-center dark:border-ardoise-700 dark:bg-ardoise-900/50">
          <FileText className="mb-2 h-6 w-6 text-ardoise-300" />
          <p className="mb-1 text-sm font-medium text-ardoise-700 dark:text-ardoise-200">
            Aucun {onglet === "devis" ? "devis" : "facture"} pour l&apos;instant
          </p>
          <button
            onClick={ouvrirNouveau}
            className="mt-3 rounded-xl bg-tuile-500 px-4 py-2 text-xs font-medium text-white hover:bg-tuile-600"
          >
            Créer le premier
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-ardoise-200 bg-white shadow-card dark:border-ardoise-800 dark:bg-ardoise-900">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ardoise-100 text-left text-xs text-ardoise-400 dark:border-ardoise-800">
                <th className="px-4 py-3 font-medium">Numéro</th>
                <th className="px-4 py-3 font-medium">Client</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Montant TTC</th>
                <th className="px-4 py-3 font-medium">Statut</th>
              </tr>
            </thead>
            <tbody>
              {filtres.map((d) => {
                const totaux = calculerTotaux(d.lignes);
                const statutInfo = (type === "devis" ? STATUTS_DEVIS : STATUTS_FACTURE).find(
                  (s) => s.value === d.statut
                );
                return (
                  <tr
                    key={d.id}
                    onClick={() => ouvrirDocument(d)}
                    className="cursor-pointer border-b border-ardoise-50 last:border-0 hover:bg-ardoise-50 dark:border-ardoise-800/60 dark:hover:bg-ardoise-800/40"
                  >
                    <td className="px-4 py-3 font-mono text-xs text-ardoise-500">{d.numero}</td>
                    <td className="px-4 py-3 font-medium text-ardoise-900 dark:text-white">
                      {d.clientNom}
                    </td>
                    <td className="px-4 py-3 text-ardoise-500">{formatDateCourte(d.dateEmission)}</td>
                    <td className="px-4 py-3 font-mono text-ardoise-700 dark:text-ardoise-300">
                      {formatMontant(totaux.totalTTC)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-xs font-medium",
                          statutBadgeClass(statutInfo?.couleur)
                        )}
                      >
                        {statutInfo?.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <DocumentVenteDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        type={type}
        document={editing}
        clients={clients}
        chantiers={chantiers}
      />
      <ExportPdfPanel
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        documents={documents}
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

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  color,
}: {
  icon: typeof TrendingUp;
  label: string;
  value: string;
  sub: string;
  color: "info" | "success" | "danger";
}) {
  const colors: Record<string, string> = {
    info: "bg-info-50 text-info-600 dark:bg-info-500/10",
    success: "bg-success-50 text-success-600 dark:bg-success-500/10",
    danger: "bg-danger-50 text-danger-600 dark:bg-danger-500/10",
  };
  return (
    <div className="group relative overflow-hidden rounded-3xl bg-white p-5 shadow-card transition-shadow hover:shadow-card-hover dark:bg-ardoise-900">
      <div
        className={`mb-4 flex h-11 w-11 items-center justify-center rounded-full ${colors[color]}`}
      >
        <Icon className="h-5 w-5" />
      </div>
      <p className="font-display text-[26px] font-bold leading-none tracking-tight text-ardoise-900 dark:text-white">
        {value}
      </p>
      <p className="mt-2 text-xs font-semibold text-ardoise-700 dark:text-ardoise-200">{label}</p>
      <p className="text-[11px] text-ardoise-400">{sub}</p>
    </div>
  );
}
