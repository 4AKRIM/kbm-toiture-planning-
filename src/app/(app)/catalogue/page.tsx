"use client";

import { useEffect, useRef, useState } from "react";
import { ExternalLink, RefreshCw, Upload, Loader2, CheckCircle2 } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import {
  subscribeProduits,
  lireFichierExcelProduits,
  remplacerCatalogueProduits,
} from "@/lib/produits";
import { formatDateLongue } from "@/lib/utils";
import type { Produit } from "@/types";

const URL_CATALOGUE = "https://kbmtoiture-prix.netlify.app/";

export default function CataloguePage() {
  const { user } = useAuth();
  const [cle, setCle] = useState(0);
  const [produits, setProduits] = useState<Produit[]>([]);
  const [importing, setImporting] = useState(false);
  const [derniereImport, setDerniereImport] = useState<{ nb: number; date: number } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!user) return;
    return subscribeProduits(user.uid, setProduits);
  }, [user]);

  async function handleImportFile(files: FileList | null) {
    const file = files?.[0];
    if (!file || !user) return;
    setImporting(true);
    try {
      const produitsLus = await lireFichierExcelProduits(file);
      const nb = await remplacerCatalogueProduits(user.uid, produitsLus);
      setDerniereImport({ nb, date: Date.now() });
    } finally {
      setImporting(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ardoise-200 bg-white px-4 py-3 dark:border-ardoise-800 dark:bg-ardoise-900 sm:px-6">
        <div>
          <h1 className="font-display text-lg font-semibold text-ardoise-900 dark:text-white">
            Catalogue Prix
          </h1>
          <p className="text-xs text-ardoise-400">
            {produits.length > 0
              ? `${produits.length} produits disponibles pour les demandes matériaux`
              : "Aucun produit importé pour l'instant"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls"
            className="hidden"
            onChange={(e) => handleImportFile(e.target.files)}
          />
          <button
            onClick={() => inputRef.current?.click()}
            disabled={importing}
            className="flex items-center gap-1.5 rounded-xl border border-ardoise-200 bg-white px-3 py-1.5 text-xs font-medium text-ardoise-600 hover:bg-ardoise-50 disabled:opacity-50 dark:border-ardoise-700 dark:bg-ardoise-900 dark:text-ardoise-300"
          >
            {importing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Upload className="h-3.5 w-3.5" />
            )}
            Importer Excel
          </button>
          <button
            onClick={() => setCle((c) => c + 1)}
            className="flex items-center gap-1.5 rounded-xl border border-ardoise-200 bg-white px-3 py-1.5 text-xs font-medium text-ardoise-600 hover:bg-ardoise-50 dark:border-ardoise-700 dark:bg-ardoise-900 dark:text-ardoise-300"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Actualiser
          </button>
          <a
            href={URL_CATALOGUE}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 rounded-xl border border-ardoise-200 bg-white px-3 py-1.5 text-xs font-medium text-ardoise-600 hover:bg-ardoise-50 dark:border-ardoise-700 dark:bg-ardoise-900 dark:text-ardoise-300"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Ouvrir dans un nouvel onglet
          </a>
        </div>
      </div>

      {derniereImport && (
        <div className="flex items-center gap-1.5 border-b border-success-500/20 bg-success-50 px-4 py-1.5 text-xs text-success-600 dark:bg-success-500/10 sm:px-6">
          <CheckCircle2 className="h-3.5 w-3.5" />
          {derniereImport.nb} produits importés — {formatDateLongue(derniereImport.date)}
        </div>
      )}

      <p className="border-b border-ardoise-100 bg-ardoise-50/60 px-4 py-2 text-xs text-ardoise-500 dark:border-ardoise-800/60 dark:bg-ardoise-950/40 sm:px-6">
        Édite tes prix ici comme d&apos;habitude, puis clique <strong>&quot;Exporter Excel&quot;</strong> sur
        le site ci-dessous et importe le fichier avec le bouton &quot;Importer Excel&quot; pour les
        rendre disponibles dans les demandes matériaux.
      </p>

      <iframe
        key={cle}
        src={URL_CATALOGUE}
        title="Catalogue Prix Fournisseurs"
        className="w-full flex-1 border-0"
      />
    </div>
  );
}
