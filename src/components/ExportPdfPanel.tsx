"use client";

import { useMemo, useState } from "react";
import { X, Download, Loader2 } from "lucide-react";
import { telechargerZipDocuments } from "@/lib/generer-pdf";
import type { DocumentVente, TypeDocumentVente } from "@/types";

type TypeFiltre = "tous" | TypeDocumentVente;

interface Props {
  open: boolean;
  onClose: () => void;
  documents: DocumentVente[];
}

export function ExportPdfPanel({ open, onClose, documents }: Props) {
  const [type, setType] = useState<TypeFiltre>("facture");
  const [annee, setAnnee] = useState<number | "toutes">(new Date().getFullYear());
  const [exporting, setExporting] = useState(false);

  const annees = useMemo(() => {
    const ensemble = new Set(documents.map((d) => new Date(d.dateEmission).getFullYear()));
    return Array.from(ensemble).sort((a, b) => b - a);
  }, [documents]);

  const filtres = useMemo(() => {
    return documents.filter((d) => {
      if (type !== "tous" && d.type !== type) return false;
      if (annee !== "toutes" && new Date(d.dateEmission).getFullYear() !== annee) return false;
      return true;
    });
  }, [documents, type, annee]);

  if (!open) return null;

  async function handleExport() {
    if (filtres.length === 0) return;
    setExporting(true);
    try {
      const labelType = type === "tous" ? "documents" : type === "devis" ? "devis" : "factures";
      const labelAnnee = annee === "toutes" ? "toutes-annees" : String(annee);
      await telechargerZipDocuments(filtres, `${labelType}-${labelAnnee}.zip`);
      onClose();
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 animate-fade-in" onClick={onClose} />
      <div className="relative w-full max-w-sm rounded-2xl bg-white shadow-2xl animate-scale-in dark:bg-ardoise-900">
        <div className="flex items-center justify-between border-b border-ardoise-200 px-5 py-4 dark:border-ardoise-800">
          <h2 className="font-display text-lg font-semibold text-ardoise-900 dark:text-white">
            Exporter en PDF
          </h2>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ardoise-400 hover:bg-ardoise-100 dark:hover:bg-ardoise-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 px-5 py-5">
          <Field label="Type de document">
            <select
              value={type}
              onChange={(e) => setType(e.target.value as TypeFiltre)}
              className={inputClass}
            >
              <option value="facture">Factures</option>
              <option value="devis">Devis</option>
              <option value="tous">Devis + Factures</option>
            </select>
          </Field>
          <Field label="Année">
            <select
              value={annee}
              onChange={(e) =>
                setAnnee(e.target.value === "toutes" ? "toutes" : parseInt(e.target.value, 10))
              }
              className={inputClass}
            >
              <option value="toutes">Toutes les années</option>
              {annees.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </Field>
          <p className="text-xs text-ardoise-400">
            {filtres.length} document{filtres.length !== 1 ? "s" : ""} seront inclus dans le
            fichier ZIP.
          </p>
        </div>

        <div className="border-t border-ardoise-200 px-5 py-4 dark:border-ardoise-800">
          <button
            onClick={handleExport}
            disabled={exporting || filtres.length === 0}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-tuile-500 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-tuile-600 disabled:opacity-50"
          >
            {exporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            Télécharger le ZIP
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
