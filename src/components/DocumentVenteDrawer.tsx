"use client";

import { useEffect, useMemo, useState } from "react";
import {
  X,
  Plus,
  Trash2,
  Loader2,
  Printer,
  ArrowRightLeft,
  Send,
  Wrench,
  ClipboardList,
} from "lucide-react";
import { EnvoiEmailPanel } from "@/components/EnvoiEmailPanel";
import { ReleveApercuPanel } from "@/components/ReleveApercuPanel";
import { subscribeOuvrages } from "@/lib/ouvrages";
import { useAuth } from "@/lib/auth-context";
import {
  creerDocumentVente,
  updateDocumentVente,
  supprimerDocumentVente,
} from "@/lib/devis-factures";
import { getInfosLegales } from "@/lib/infos-legales";
import { getReleve } from "@/lib/releves";
import {
  STATUTS_DEVIS,
  STATUTS_FACTURE,
  TAUX_TVA_OPTIONS,
  calculerTotaux,
  type DocumentVente,
  type LigneDocumentVente,
  type TypeDocumentVente,
  type TauxTVA,
  type Client,
  type Chantier,
  type Ouvrage,
  type Releve,
} from "@/types";
import { formatMontant, cn } from "@/lib/utils";

interface Props {
  open: boolean;
  onClose: () => void;
  type: TypeDocumentVente;
  document?: DocumentVente | null;
  clients: Client[];
  chantiers: Chantier[];
}

function ligneVide(): LigneDocumentVente {
  return {
    id: crypto.randomUUID(),
    designation: "",
    quantite: 1,
    unite: "forfait",
    prixUnitaireHT: 0,
    tauxTVA: 10,
  };
}

export function DocumentVenteDrawer({ open, onClose, type, document, clients, chantiers }: Props) {
  const { user } = useAuth();
  const isEdit = !!document;

  const [clientId, setClientId] = useState("");
  const [chantierId, setChantierId] = useState("");
  const [dateEmission, setDateEmission] = useState(Date.now());
  const [dateEcheanceOuValidite, setDateEcheanceOuValidite] = useState<number | null>(null);
  const [lignes, setLignes] = useState<LigneDocumentVente[]>([ligneVide()]);
  const [acompteDemande, setAcompteDemande] = useState<number | "">("");
  const [notes, setNotes] = useState("");
  const [conditionsParticulieres, setConditionsParticulieres] = useState("");
  const [statut, setStatut] = useState<string>("brouillon");
  const [saving, setSaving] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [transformant, setTransformant] = useState(false);
  const [envoiEmailOuvert, setEnvoiEmailOuvert] = useState(false);
  const [documentPourEnvoi, setDocumentPourEnvoi] = useState<DocumentVente | null>(null);
  const [ouvrages, setOuvrages] = useState<Ouvrage[]>([]);
  const [releveLie, setReleveLie] = useState<Releve | null>(null);
  const [releveApercuOuvert, setReleveApercuOuvert] = useState(false);

  useEffect(() => {
    if (!user || !open) return;
    return subscribeOuvrages(user.uid, setOuvrages);
  }, [user, open]);

  useEffect(() => {
    if (!user || !open || !document?.releveId) {
      setReleveLie(null);
      setReleveApercuOuvert(false);
      return;
    }
    getReleve(user.uid, document.releveId).then(setReleveLie);
  }, [user, open, document?.releveId]);
  const [texteLignes, setTexteLignes] = useState<Record<string, { qte: string; prix: string }>>(
    {}
  );

  useEffect(() => {
    if (!open) return;
    if (document) {
      setClientId(document.clientId);
      setChantierId(document.chantierId ?? "");
      setDateEmission(document.dateEmission);
      setDateEcheanceOuValidite(
        type === "devis" ? document.dateValidite ?? null : document.dateEcheance ?? null
      );
      setLignes(document.lignes.length ? document.lignes : [ligneVide()]);
      setAcompteDemande(document.acompteDemande ?? "");
      setNotes(document.notes ?? "");
      setConditionsParticulieres(document.conditionsParticulieres ?? "");
      setStatut(document.statut);
      setSavedId(document.id);
    } else {
      setClientId("");
      setChantierId("");
      setDateEmission(Date.now());
      setDateEcheanceOuValidite(null);
      setLignes([ligneVide()]);
      setAcompteDemande("");
      setNotes("");
      setConditionsParticulieres("");
      setStatut("brouillon");
      setSavedId(null);
    }
  }, [document, open, type]);

  const client = clients.find((c) => c.id === clientId);
  const chantiersDuClient = chantiers.filter((c) => c.clientId === clientId);
  const totaux = useMemo(() => calculerTotaux(lignes), [lignes]);

  function majLigne(id: string, patch: Partial<LigneDocumentVente>) {
    setLignes((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  }
  function ajouterLigne() {
    setLignes((prev) => [...prev, ligneVide()]);
  }
  function ajouterLigneDepuisOuvrage(ouvrageId: string) {
    const ouvrage = ouvrages.find((o) => o.id === ouvrageId);
    if (!ouvrage) return;
    setLignes((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        designation: ouvrage.description || ouvrage.nom,
        quantite: 1,
        unite: ouvrage.unite,
        prixUnitaireHT: ouvrage.prixUnitaireHT,
        tauxTVA: ouvrage.tauxTVA,
      },
    ]);
  }
  function supprimerLigne(id: string) {
    setLignes((prev) => (prev.length > 1 ? prev.filter((l) => l.id !== id) : prev));
  }

  async function construirePayload() {
    const infosLegales = document?.infosLegales ?? (await getInfosLegales(user!.uid));
    return {
      statut: statut as DocumentVente["statut"],
      clientId: client!.id,
      clientNom: client!.nom,
      clientAdresse: client!.adresse,
      clientTelephone: client!.telephone,
      clientEmail: client!.email,
      chantierId: chantierId || undefined,
      dateEmission,
      dateValidite: type === "devis" ? dateEcheanceOuValidite ?? undefined : undefined,
      dateEcheance: type === "facture" ? dateEcheanceOuValidite ?? undefined : undefined,
      lignes,
      acompteDemande: acompteDemande === "" ? undefined : Number(acompteDemande),
      notes,
      conditionsParticulieres,
      infosLegales,
    };
  }

  async function handleSave() {
    if (!user || !client) return;
    setSaving(true);
    try {
      const base = await construirePayload();
      if (isEdit && document) {
        await updateDocumentVente(user.uid, document.id, base);
        setSavedId(document.id);
      } else {
        const { id } = await creerDocumentVente(user.uid, type, base);
        setSavedId(id);
      }
      onClose();
    } finally {
      setSaving(false);
    }
  }

  async function handleTransformerEnFacture() {
    if (!user || !client) return;
    setTransformant(true);
    try {
      // On enregistre d'abord le devis tel qu'affiché à l'écran (avec le statut "Accepté"),
      // pour ne jamais transformer une version différente de ce que l'utilisateur voit.
      const base = await construirePayload();
      let devisId = document?.id ?? savedId;
      if (devisId) {
        await updateDocumentVente(user.uid, devisId, base);
      } else {
        const { id } = await creerDocumentVente(user.uid, "devis", base);
        devisId = id;
      }

      const delaiJours = base.infosLegales.delaiPaiementJours || 30;
      const dateEmissionFacture = Date.now();
      const { id: factureId } = await creerDocumentVente(user.uid, "facture", {
        statut: "brouillon",
        clientId: base.clientId,
        clientNom: base.clientNom,
        clientAdresse: base.clientAdresse,
        clientTelephone: base.clientTelephone,
        clientEmail: base.clientEmail,
        chantierId: base.chantierId,
        dateEmission: dateEmissionFacture,
        dateEcheance: dateEmissionFacture + delaiJours * 24 * 60 * 60 * 1000,
        lignes: base.lignes,
        acompteDemande: base.acompteDemande,
        notes: base.notes,
        conditionsParticulieres: base.conditionsParticulieres,
        infosLegales: base.infosLegales,
        devisOrigineId: devisId,
      });

      window.open(`/imprimer-devis/?id=${factureId}`, "_blank");
      onClose();
    } finally {
      setTransformant(false);
    }
  }

  async function handleDelete() {
    if (!user || !document) return;
    const avertissement =
      type === "facture" && document.statut !== "brouillon"
        ? "Cette facture a déjà été émise/envoyée. La supprimer casse la numérotation légale continue — préférez normalement l'annuler plutôt que la supprimer. Supprimer quand même ?"
        : `Supprimer ce ${type === "devis" ? "devis" : "cette facture"} ${document.numero} ?`;
    if (!confirm(avertissement)) return;
    await supprimerDocumentVente(user.uid, document.id);
    onClose();
  }

  async function handleOuvrirEnvoiEmail() {
    if (!user || !client) return;
    // On enregistre d'abord la version affichée à l'écran, pour envoyer exactement
    // ce que l'utilisateur voit (et pas une ancienne version déjà sauvegardée).
    const base = await construirePayload();
    let idDocument = document?.id ?? savedId;
    let numeroDocument = document?.numero;
    if (idDocument) {
      await updateDocumentVente(user.uid, idDocument, base);
    } else {
      const { id, numero } = await creerDocumentVente(user.uid, type, base);
      idDocument = id;
      numeroDocument = numero;
      setSavedId(id);
    }

    setDocumentPourEnvoi({
      id: idDocument,
      type,
      numero: numeroDocument ?? "",
      ...base,
    } as DocumentVente);
    setEnvoiEmailOuvert(true);
  }

  if (!open) return null;

  const statutsDisponibles = type === "devis" ? STATUTS_DEVIS : STATUTS_FACTURE;

  return (
    <>
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/40 animate-fade-in" onClick={onClose} />
      <div className="relative flex h-full w-full max-w-2xl animate-slide-in-right flex-col bg-white shadow-2xl dark:bg-ardoise-900">
        <div className="flex items-center justify-between border-b border-ardoise-200 px-5 py-4 dark:border-ardoise-800">
          <h2 className="font-display text-lg font-semibold text-ardoise-900 dark:text-white">
            {isEdit
              ? `${type === "devis" ? "Devis" : "Facture"} ${document?.numero}`
              : `Nouveau ${type === "devis" ? "devis" : "facture"}`}
          </h2>
          <div className="flex items-center gap-2">
            {document?.releveId && (
              <button
                onClick={() => setReleveApercuOuvert((v) => !v)}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors",
                  releveApercuOuvert
                    ? "border-tuile-500 bg-tuile-50 text-tuile-600 dark:bg-tuile-500/10 dark:text-tuile-400"
                    : "border-ardoise-200 text-ardoise-600 hover:bg-ardoise-50 dark:border-ardoise-700 dark:text-ardoise-300 dark:hover:bg-ardoise-800"
                )}
              >
                <ClipboardList className="h-3.5 w-3.5" /> Relevé
              </button>
            )}
            <button
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-ardoise-400 hover:bg-ardoise-100 dark:hover:bg-ardoise-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          <Section title="Client">
            <select
              value={clientId}
              onChange={(e) => {
                setClientId(e.target.value);
                setChantierId("");
              }}
              className={inputClass}
            >
              <option value="">Sélectionner un client...</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nom} — {c.adresse.ville}
                </option>
              ))}
            </select>
            {chantiersDuClient.length > 0 && (
              <select
                value={chantierId}
                onChange={(e) => setChantierId(e.target.value)}
                className={cn(inputClass, "mt-2")}
              >
                <option value="">Aucun chantier rattaché</option>
                {chantiersDuClient.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    Chantier du {new Date(ch.dateDebut).toLocaleDateString("fr-FR")}
                  </option>
                ))}
              </select>
            )}
          </Section>

          <Section title="Dates">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Date d'émission">
                <input
                  type="date"
                  value={new Date(dateEmission).toISOString().slice(0, 10)}
                  onChange={(e) => setDateEmission(new Date(e.target.value + "T00:00:00").getTime())}
                  className={inputClass}
                />
              </Field>
              <Field label={type === "devis" ? "Valable jusqu'au" : "Échéance de paiement"}>
                <input
                  type="date"
                  value={
                    dateEcheanceOuValidite
                      ? new Date(dateEcheanceOuValidite).toISOString().slice(0, 10)
                      : ""
                  }
                  onChange={(e) =>
                    setDateEcheanceOuValidite(
                      e.target.value ? new Date(e.target.value + "T00:00:00").getTime() : null
                    )
                  }
                  className={inputClass}
                />
              </Field>
            </div>
          </Section>

          <Section title="Lignes">
            <div className="space-y-2">
              {lignes.map((ligne) => (
                <div
                  key={ligne.id}
                  className="rounded-xl border border-ardoise-200 p-3 dark:border-ardoise-700"
                >
                  <textarea
                    value={ligne.designation}
                    onChange={(e) => majLigne(ligne.id, { designation: e.target.value })}
                    placeholder={"Désignation (ex :\nPREPARATION A LA POSE :\n- Dépose de la tuile existante...\n- Évacuation des déchets...)"}
                    rows={3}
                    className={cn(inputClass, "mb-2")}
                  />
                  <div className="grid grid-cols-12 gap-2">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={texteLignes[ligne.id]?.qte ?? String(ligne.quantite).replace(".", ",")}
                      onChange={(e) => {
                        const v = e.target.value;
                        setTexteLignes((prev) => ({
                          ...prev,
                          [ligne.id]: { qte: v, prix: prev[ligne.id]?.prix ?? "" },
                        }));
                        const n = parseFloat(v.replace(",", "."));
                        majLigne(ligne.id, { quantite: Number.isFinite(n) ? n : 0 });
                      }}
                      className={cn(inputClass, "col-span-3")}
                      placeholder="Qté"
                    />
                    <input
                      value={ligne.unite}
                      onChange={(e) => majLigne(ligne.id, { unite: e.target.value })}
                      className={cn(inputClass, "col-span-2")}
                      placeholder="unité"
                    />
                    <input
                      type="text"
                      inputMode="decimal"
                      value={
                        texteLignes[ligne.id]?.prix ?? String(ligne.prixUnitaireHT).replace(".", ",")
                      }
                      onChange={(e) => {
                        const v = e.target.value;
                        setTexteLignes((prev) => ({
                          ...prev,
                          [ligne.id]: { prix: v, qte: prev[ligne.id]?.qte ?? "" },
                        }));
                        const n = parseFloat(v.replace(",", "."));
                        majLigne(ligne.id, { prixUnitaireHT: Number.isFinite(n) ? n : 0 });
                      }}
                      className={cn(inputClass, "col-span-3")}
                      placeholder="PU HT"
                    />
                    <select
                      value={ligne.tauxTVA}
                      onChange={(e) =>
                        majLigne(ligne.id, { tauxTVA: parseFloat(e.target.value) as TauxTVA })
                      }
                      className={cn(inputClass, "col-span-3")}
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
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <button
                onClick={ajouterLigne}
                className="flex items-center gap-1.5 text-xs font-medium text-tuile-500 hover:text-tuile-600"
              >
                <Plus className="h-3.5 w-3.5" /> Ajouter une ligne
              </button>
              {ouvrages.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <Wrench className="h-3.5 w-3.5 text-ardoise-400" />
                  <select
                    value=""
                    onChange={(e) => {
                      if (e.target.value) ajouterLigneDepuisOuvrage(e.target.value);
                    }}
                    className="rounded-lg border border-ardoise-200 bg-white px-2 py-1 text-xs text-ardoise-600 outline-none dark:border-ardoise-700 dark:bg-ardoise-800 dark:text-ardoise-300"
                  >
                    <option value="">Depuis mes ouvrages...</option>
                    {ouvrages.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.nom} — {formatMontant(o.prixUnitaireHT)} HT
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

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

          <Section title="Acompte / notes">
            <Field label="Acompte demandé (facultatif, en €)">
              <input
                type="number"
                value={acompteDemande}
                onChange={(e) => setAcompteDemande(e.target.value === "" ? "" : parseFloat(e.target.value))}
                className={inputClass}
              />
            </Field>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Notes visibles sur le document"
              rows={2}
              className={cn(inputClass, "mt-2")}
            />
            <textarea
              value={conditionsParticulieres}
              onChange={(e) => setConditionsParticulieres(e.target.value)}
              placeholder="Conditions particulières (facultatif)"
              rows={2}
              className={cn(inputClass, "mt-2")}
            />
          </Section>

          <Section title="Statut">
            <select value={statut} onChange={(e) => setStatut(e.target.value)} className={inputClass}>
              {statutsDisponibles.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </Section>
        </div>

        <div className="border-t border-ardoise-200 px-5 py-4 dark:border-ardoise-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2">
            {isEdit && (
              <button
                onClick={handleDelete}
                className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-danger-500 hover:bg-danger-50 dark:hover:bg-danger-500/10"
              >
                <Trash2 className="h-4 w-4" /> Supprimer
              </button>
            )}
            {savedId && (
              <a
                href={`/imprimer-devis/?id=${savedId}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 rounded-xl border border-ardoise-200 px-3 py-2 text-sm font-medium text-ardoise-600 hover:bg-ardoise-50 dark:border-ardoise-700 dark:text-ardoise-300 dark:hover:bg-ardoise-800"
              >
                <Printer className="h-4 w-4" /> Imprimer / PDF
              </a>
            )}
            {type === "devis" && statut === "accepte" && (
              <button
                onClick={handleTransformerEnFacture}
                disabled={transformant || !clientId}
                className="flex items-center gap-1.5 rounded-xl border border-tuile-300 px-3 py-2 text-sm font-medium text-tuile-600 hover:bg-tuile-50 dark:hover:bg-tuile-500/10"
              >
                {transformant ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ArrowRightLeft className="h-4 w-4" />
                )}
                Convertir en facture
              </button>
            )}
            {client?.email && (
              <button
                onClick={handleOuvrirEnvoiEmail}
                className="flex items-center gap-1.5 rounded-xl border border-ardoise-200 px-3 py-2 text-sm font-medium text-ardoise-600 hover:bg-ardoise-50 dark:border-ardoise-700 dark:text-ardoise-300 dark:hover:bg-ardoise-800"
              >
                <Send className="h-4 w-4" /> Envoyer par email
              </button>
            )}
          </div>
          <button
            onClick={handleSave}
            disabled={saving || !clientId || lignes.every((l) => !l.designation.trim())}
            className="flex items-center gap-2 rounded-xl bg-tuile-500 px-5 py-2.5 text-sm font-medium text-white hover:bg-tuile-600 disabled:opacity-50"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Enregistrer
          </button>
          </div>
          {isEdit && client && !client.email && (
            <p className="mt-2 text-xs text-ardoise-400">
              Ajoutez un email à ce client (page Clients) pour pouvoir envoyer ce document par mail.
            </p>
          )}
        </div>
      </div>
    </div>
    <EnvoiEmailPanel
      open={envoiEmailOuvert}
      onClose={() => setEnvoiEmailOuvert(false)}
      doc={documentPourEnvoi}
    />
    <ReleveApercuPanel
      open={releveApercuOuvert}
      onClose={() => setReleveApercuOuvert(false)}
      releve={releveLie}
    />
    </>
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
      {children}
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
