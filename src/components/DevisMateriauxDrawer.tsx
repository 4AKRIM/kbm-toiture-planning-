"use client";

import { useEffect, useMemo, useState } from "react";
import { X, Plus, Trash2, Loader2, Download, Search } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import {
  creerDevisMateriaux,
  updateDevisMateriaux,
  supprimerDevisMateriaux,
} from "@/lib/devis-materiaux";
import {
  genererPdfDevisMateriaux,
  nomFichierPdfDevisMateriaux,
} from "@/lib/generer-pdf-devis-materiaux";
import { cn, formatMontant } from "@/lib/utils";
import {
  calculerTotaux,
  TAUX_TVA_OPTIONS,
  type DevisMateriaux,
  type LigneDevisMateriaux,
  type Client,
  type Adresse,
  type Produit,
  type TauxTVA,
} from "@/types";

interface Props {
  open: boolean;
  onClose: () => void;
  devis?: DevisMateriaux | null;
  clients: Client[];
  produits: Produit[];
}

function ligneVide(): LigneDevisMateriaux {
  return {
    id: crypto.randomUUID(),
    designation: "",
    reference: "",
    quantite: 1,
    unite: "u",
    prixUnitaireHT: 0,
    tauxTVA: 0,
  };
}

function adresseEnLigne(a: Adresse): string {
  return [a.rue, `${a.codePostal} ${a.ville}`.trim()].filter(Boolean).join(", ");
}

export function DevisMateriauxDrawer({ open, onClose, devis, clients, produits }: Props) {
  const { user } = useAuth();

  const [clientIdSelectionne, setClientIdSelectionne] = useState("");
  const [chantierClient, setChantierClient] = useState("");
  const [adresseChantier, setAdresseChantier] = useState("");
  const [suggestionsOuvertes, setSuggestionsOuvertes] = useState(false);
  const [lignes, setLignes] = useState<LigneDevisMateriaux[]>([ligneVide()]);
  const [texteLignes, setTexteLignes] = useState<Record<string, { qte: string; prix: string }>>(
    {}
  );
  const [rechercheProduit, setRechercheProduit] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [telechargement, setTelechargement] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [savedNumero, setSavedNumero] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (devis) {
      setClientIdSelectionne("");
      setChantierClient(devis.chantierClient);
      setAdresseChantier(devis.adresseChantier);
      setLignes(devis.lignes.length ? devis.lignes : [ligneVide()]);
      setTexteLignes({});
      setNotes(devis.notes ?? "");
      setSavedId(devis.id);
      setSavedNumero(devis.numero);
    } else {
      setClientIdSelectionne("");
      setChantierClient("");
      setAdresseChantier("");
      setLignes([ligneVide()]);
      setTexteLignes({});
      setNotes("");
      setSavedId(null);
      setSavedNumero(null);
    }
  }, [devis, open]);

  const clientsFiltres = useMemo(() => {
    if (!chantierClient.trim() || clientIdSelectionne) return [];
    return clients
      .filter((c) => c.nom.toLowerCase().includes(chantierClient.toLowerCase()))
      .slice(0, 5);
  }, [chantierClient, clients, clientIdSelectionne]);

  function selectionnerClient(c: Client) {
    setClientIdSelectionne(c.id);
    setChantierClient(c.nom);
    setAdresseChantier(adresseEnLigne(c.adresse));
    setSuggestionsOuvertes(false);
  }

  function selectionnerClientDepuisListe(id: string) {
    const c = clients.find((cl) => cl.id === id);
    if (c) selectionnerClient(c);
    else setClientIdSelectionne("");
  }

  function majLigne(id: string, patch: Partial<LigneDevisMateriaux>) {
    setLignes((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  }
  function ajouterLigne() {
    setLignes((prev) => [...prev, ligneVide()]);
  }
  function supprimerLigne(id: string) {
    setLignes((prev) => (prev.length > 1 ? prev.filter((l) => l.id !== id) : prev));
  }

  const produitsFiltres = useMemo(() => {
    if (!rechercheProduit.trim()) return [];
    const q = rechercheProduit.toLowerCase();
    return produits
      .filter(
        (p) =>
          p.nom.toLowerCase().includes(q) ||
          (p.referenceFournisseur ?? "").toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [rechercheProduit, produits]);

  function tauxValideDepuisProduit(t: number): TauxTVA {
    const options = TAUX_TVA_OPTIONS.map((o) => o.value);
    return (options.includes(t as TauxTVA) ? t : 20) as TauxTVA;
  }

  function ajouterLigneDepuisProduit(p: Produit) {
    setLignes((prev) => {
      const derniere = prev[prev.length - 1];
      const nouvelleLigne: LigneDevisMateriaux = {
        id: crypto.randomUUID(),
        designation: p.nom,
        reference: p.referenceFournisseur ?? "",
        quantite: 1,
        unite: "u",
        prixUnitaireHT: p.prixHT,
        tauxTVA: tauxValideDepuisProduit(p.tauxTVA),
      };
      if (!derniere.designation.trim() && prev.length === 1) return [nouvelleLigne];
      return [...prev, nouvelleLigne];
    });
    setRechercheProduit("");
  }

  const totaux = useMemo(() => calculerTotaux(lignes), [lignes]);

  function construirePayload() {
    return {
      chantierClient: chantierClient.trim(),
      adresseChantier: adresseChantier.trim(),
      lignes,
      notes: notes || undefined,
    };
  }

  async function handleSave() {
    if (!user) return;
    setSaving(true);
    try {
      const payload = construirePayload();
      if (savedId) {
        await updateDevisMateriaux(user.uid, savedId, payload);
      } else {
        const { id, numero } = await creerDevisMateriaux(user.uid, payload);
        setSavedId(id);
        setSavedNumero(numero);
      }
      onClose();
    } finally {
      setSaving(false);
    }
  }

  async function handleTelecharger() {
    if (!user) return;
    setTelechargement(true);
    try {
      const payload = construirePayload();
      let id = savedId;
      let numero = savedNumero;
      if (!id) {
        const created = await creerDevisMateriaux(user.uid, payload);
        id = created.id;
        numero = created.numero;
        setSavedId(id);
        setSavedNumero(numero);
      } else {
        await updateDevisMateriaux(user.uid, id, payload);
      }
      const complet: DevisMateriaux = {
        id: id!,
        numero: numero!,
        ...payload,
        createdAt: devis?.createdAt ?? Date.now(),
        updatedAt: Date.now(),
      };
      const pdf = genererPdfDevisMateriaux(complet);
      pdf.save(nomFichierPdfDevisMateriaux(complet));
    } finally {
      setTelechargement(false);
    }
  }

  async function handleDelete() {
    if (!user || !savedId) return;
    if (!confirm("Supprimer définitivement ce devis matériaux ?")) return;
    await supprimerDevisMateriaux(user.uid, savedId);
    onClose();
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/40 animate-fade-in" onClick={onClose} />
      <div className="relative flex h-full w-full max-w-2xl animate-slide-in-right flex-col bg-white shadow-2xl dark:bg-ardoise-900">
        <div className="flex items-center justify-between border-b border-ardoise-200 px-5 py-4 dark:border-ardoise-800">
          <h2 className="font-display text-lg font-semibold text-ardoise-900 dark:text-white">
            {savedNumero ? `Devis matériaux ${savedNumero}` : "Nouveau devis matériaux"}
          </h2>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ardoise-400 hover:bg-ardoise-100 dark:hover:bg-ardoise-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          <Section title="Chantier">
            <Field label="Client existant (facultatif)">
              <select
                value={clientIdSelectionne}
                onChange={(e) => selectionnerClientDepuisListe(e.target.value)}
                className={inputClass}
              >
                <option value="">— Saisie libre ci-dessous —</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nom} — {c.adresse.ville || "ville non renseignée"}
                  </option>
                ))}
              </select>
            </Field>
            <div className="relative">
              <Field label="Chantier / Client">
                <input
                  value={chantierClient}
                  onChange={(e) => {
                    setChantierClient(e.target.value);
                    setClientIdSelectionne("");
                    setSuggestionsOuvertes(true);
                  }}
                  onFocus={() => setSuggestionsOuvertes(true)}
                  onBlur={() => setTimeout(() => setSuggestionsOuvertes(false), 150)}
                  placeholder="M. et Mme Dupont"
                  className={inputClass}
                />
              </Field>
              {suggestionsOuvertes && clientsFiltres.length > 0 && (
                <div className="absolute z-10 mt-1 w-full rounded-xl border border-ardoise-200 bg-white shadow-lg dark:border-ardoise-700 dark:bg-ardoise-800">
                  {clientsFiltres.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => selectionnerClient(c)}
                      className="block w-full px-3 py-2 text-left text-sm hover:bg-ardoise-50 dark:hover:bg-ardoise-700"
                    >
                      {c.nom} <span className="text-ardoise-400">— {c.adresse.ville}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <Field label="Adresse chantier">
              <input
                value={adresseChantier}
                onChange={(e) => setAdresseChantier(e.target.value)}
                placeholder="12 rue des Artisans, 33480 Brach"
                className={inputClass}
              />
            </Field>
          </Section>

          <Section title="Matériaux">
            {produits.length > 0 && (
              <div className="relative">
                <div className="flex items-center gap-2 rounded-xl border border-ardoise-200 bg-ardoise-50 px-3 py-2 dark:border-ardoise-700 dark:bg-ardoise-800/60">
                  <Search className="h-3.5 w-3.5 shrink-0 text-ardoise-400" />
                  <input
                    value={rechercheProduit}
                    onChange={(e) => setRechercheProduit(e.target.value)}
                    placeholder="Chercher dans le catalogue prix..."
                    className="w-full bg-transparent text-sm text-ardoise-700 outline-none placeholder:text-ardoise-400 dark:text-white"
                  />
                </div>
                {produitsFiltres.length > 0 && (
                  <div className="absolute z-10 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-ardoise-200 bg-white shadow-lg dark:border-ardoise-700 dark:bg-ardoise-800">
                    {produitsFiltres.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => ajouterLigneDepuisProduit(p)}
                        className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-ardoise-50 dark:hover:bg-ardoise-700"
                      >
                        <span>
                          {p.nom}
                          <span className="ml-1.5 text-ardoise-400">
                            {p.referenceFournisseur} — {p.famille}
                          </span>
                        </span>
                        <span className="shrink-0 font-mono text-xs text-ardoise-500">
                          {formatMontant(p.prixHT)} HT
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="space-y-2">
              {lignes.map((ligne) => (
                <div
                  key={ligne.id}
                  className="rounded-xl border border-ardoise-200 p-3 dark:border-ardoise-700"
                >
                  <input
                    value={ligne.designation}
                    onChange={(e) => majLigne(ligne.id, { designation: e.target.value })}
                    placeholder="Désignation (ex : Tuile Marseille H10 rouge)"
                    className={cn(inputClass, "mb-2")}
                  />
                  <div className="grid grid-cols-12 gap-2">
                    <input
                      value={ligne.reference}
                      onChange={(e) => majLigne(ligne.id, { reference: e.target.value })}
                      placeholder="Référence"
                      className={cn(inputClass, "col-span-3")}
                    />
                    <input
                      type="text"
                      inputMode="decimal"
                      value={
                        texteLignes[ligne.id]?.qte ?? String(ligne.quantite).replace(".", ",")
                      }
                      onChange={(e) => {
                        const v = e.target.value;
                        setTexteLignes((prev) => ({
                          ...prev,
                          [ligne.id]: {
                            qte: v,
                            prix:
                              prev[ligne.id]?.prix ??
                              String(ligne.prixUnitaireHT).replace(".", ","),
                          },
                        }));
                        const n = parseFloat(v.replace(",", "."));
                        majLigne(ligne.id, { quantite: Number.isFinite(n) ? n : 0 });
                      }}
                      placeholder="Qté"
                      className={cn(inputClass, "col-span-2")}
                    />
                    <input
                      value={ligne.unite}
                      onChange={(e) => majLigne(ligne.id, { unite: e.target.value })}
                      placeholder="Unité (ml, m², u...)"
                      className={cn(inputClass, "col-span-2")}
                    />
                    <input
                      type="text"
                      inputMode="decimal"
                      value={
                        texteLignes[ligne.id]?.prix ??
                        String(ligne.prixUnitaireHT).replace(".", ",")
                      }
                      onChange={(e) => {
                        const v = e.target.value;
                        setTexteLignes((prev) => ({
                          ...prev,
                          [ligne.id]: {
                            prix: v,
                            qte: prev[ligne.id]?.qte ?? String(ligne.quantite).replace(".", ","),
                          },
                        }));
                        const n = parseFloat(v.replace(",", "."));
                        majLigne(ligne.id, { prixUnitaireHT: Number.isFinite(n) ? n : 0 });
                      }}
                      placeholder="PU HT"
                      className={cn(inputClass, "col-span-2")}
                    />
                    <select
                      value={ligne.tauxTVA}
                      onChange={(e) =>
                        majLigne(ligne.id, { tauxTVA: parseFloat(e.target.value) as TauxTVA })
                      }
                      className={cn(inputClass, "col-span-2")}
                    >
                      {TAUX_TVA_OPTIONS.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.value}%
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={() => supprimerLigne(ligne.id)}
                      className="col-span-1 flex items-center justify-center rounded-lg text-ardoise-400 hover:bg-danger-50 hover:text-danger-500 dark:hover:bg-danger-500/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="mt-1.5 text-right text-xs text-ardoise-400">
                    {formatMontant(ligne.quantite * ligne.prixUnitaireHT)} HT
                  </p>
                </div>
              ))}
            </div>
            <button
              onClick={ajouterLigne}
              className="mt-2 flex items-center gap-1.5 text-xs font-medium text-tuile-500 hover:text-tuile-600"
            >
              <Plus className="h-3.5 w-3.5" /> Ajouter une ligne
            </button>

            <div className="mt-4 space-y-1 rounded-xl bg-ardoise-50 p-3 text-sm dark:bg-ardoise-800">
              <div className="flex justify-between text-ardoise-600 dark:text-ardoise-300">
                <span>Total HT</span>
                <span className="font-mono">{formatMontant(totaux.totalHT)}</span>
              </div>
              <div className="flex justify-between text-ardoise-600 dark:text-ardoise-300">
                <span>Total TVA</span>
                <span className="font-mono">{formatMontant(totaux.totalTVA)}</span>
              </div>
              <div className="flex justify-between border-t border-ardoise-200 pt-1 text-base font-semibold text-ardoise-900 dark:border-ardoise-700 dark:text-white">
                <span>Total TTC</span>
                <span className="font-mono">{formatMontant(totaux.totalTTC)}</span>
              </div>
            </div>
          </Section>

          <Section title="Notes">
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="Précisions (facultatif)"
              className={inputClass}
            />
          </Section>

          <p className="text-xs text-ardoise-400">
            Document interne — non destiné à être envoyé au fournisseur.
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-ardoise-200 px-5 py-4 dark:border-ardoise-800">
          {savedId ? (
            <button
              onClick={handleDelete}
              className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-danger-500 hover:bg-danger-50 dark:hover:bg-danger-500/10"
            >
              <Trash2 className="h-4 w-4" /> Supprimer
            </button>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-2">
            <button
              onClick={handleTelecharger}
              disabled={telechargement || !chantierClient.trim()}
              className="flex items-center gap-2 rounded-xl border border-ardoise-200 px-4 py-2.5 text-sm font-medium text-ardoise-600 transition-colors hover:bg-ardoise-50 disabled:opacity-50 dark:border-ardoise-700 dark:text-ardoise-300 dark:hover:bg-ardoise-800"
            >
              {telechargement ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              Télécharger le PDF
            </button>
            <button
              onClick={handleSave}
              disabled={saving || !chantierClient.trim()}
              className="flex items-center gap-2 rounded-xl bg-tuile-500 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-tuile-600 disabled:opacity-50"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Enregistrer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const inputClass =
  "w-full rounded-xl border border-ardoise-200 bg-white px-3 py-2 text-sm text-ardoise-900 outline-none transition-colors focus:border-tuile-500 dark:border-ardoise-700 dark:bg-ardoise-800 dark:text-white";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-6">
      <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-ardoise-400">
        {title}
      </h3>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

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
