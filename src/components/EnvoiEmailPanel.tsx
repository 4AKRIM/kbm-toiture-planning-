"use client";

import { useEffect, useState } from "react";
import { X, Download, ExternalLink } from "lucide-react";
import { genererPdfDocumentVente, nomFichierPdf } from "@/lib/generer-pdf";
import { formatMontant } from "@/lib/utils";
import type { DocumentVente } from "@/types";

interface Props {
  open: boolean;
  onClose: () => void;
  doc: DocumentVente | null;
}

export function EnvoiEmailPanel({ open, onClose, doc }: Props) {
  const [destinataire, setDestinataire] = useState("");
  const [objet, setObjet] = useState("");
  const [message, setMessage] = useState("");
  const [telecharge, setTelecharge] = useState(false);

  useEffect(() => {
    if (!open || !doc) return;
    const typeLabel = doc.type === "devis" ? "devis" : "facture";
    const totalTTC = doc.lignes.reduce((s, l) => s + l.quantite * l.prixUnitaireHT, 0);

    setDestinataire(doc.clientEmail ?? "");
    setObjet(`${typeLabel === "devis" ? "Devis" : "Facture"} ${doc.numero} — ${doc.infosLegales.nomEntreprise}`);
    setMessage(
      `Bonjour ${doc.clientNom},\n\nVeuillez trouver ci-joint votre ${typeLabel} ${doc.numero} d'un montant de ${formatMontant(
        totalTTC
      )}.\n\nN'hésitez pas à nous contacter pour toute question.\n\nCordialement,\n${doc.infosLegales.nomEntreprise}`
    );
    setTelecharge(false);
  }, [open, doc]);

  if (!open || !doc) return null;

  function handleTelecharger() {
    if (!doc) return;
    const pdf = genererPdfDocumentVente(doc);
    pdf.save(nomFichierPdf(doc));
    setTelecharge(true);
  }

  function handleOuvrirGmail() {
    const compteExpediteur = doc?.infosLegales.email;
    const base = compteExpediteur
      ? `https://mail.google.com/mail/?authuser=${encodeURIComponent(compteExpediteur)}`
      : `https://mail.google.com/mail/`;
    const url =
      `${base}&view=cm&fs=1` +
      `&to=${encodeURIComponent(destinataire)}` +
      `&su=${encodeURIComponent(objet)}` +
      `&body=${encodeURIComponent(message)}`;
    window.open(url, "_blank");
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 animate-fade-in" onClick={onClose} />
      <div className="relative flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl animate-scale-in dark:bg-ardoise-900">
        <div className="flex items-center justify-between border-b border-ardoise-200 px-5 py-4 dark:border-ardoise-800">
          <h2 className="font-display text-lg font-semibold text-ardoise-900 dark:text-white">
            Envoyer par email
          </h2>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ardoise-400 hover:bg-ardoise-100 dark:hover:bg-ardoise-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-5">
          <Field label="Destinataire">
            <input
              type="email"
              value={destinataire}
              onChange={(e) => setDestinataire(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Objet">
            <input value={objet} onChange={(e) => setObjet(e.target.value)} className={inputClass} />
          </Field>
          <Field label="Message">
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={8}
              className={inputClass}
            />
          </Field>
        </div>

        <div className="space-y-3 border-t border-ardoise-200 px-5 py-4 dark:border-ardoise-800">
          <div className="flex items-start gap-2 rounded-xl bg-ardoise-50 p-3 text-xs text-ardoise-600 dark:bg-ardoise-800 dark:text-ardoise-300">
            <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-tuile-500 text-[10px] font-bold text-white">
              1
            </span>
            <span>
              Téléchargez le PDF, puis <strong>glissez-le dans la fenêtre Gmail</strong> qui
              s&apos;ouvre à l&apos;étape 2, avant de cliquer sur Envoyer.
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={handleTelecharger}
              className="flex items-center justify-center gap-2 rounded-xl border border-ardoise-200 px-4 py-2.5 text-sm font-medium text-ardoise-700 hover:bg-ardoise-50 dark:border-ardoise-700 dark:text-ardoise-200 dark:hover:bg-ardoise-800"
            >
              <Download className="h-4 w-4" /> 1. Télécharger le PDF
            </button>
            <button
              onClick={handleOuvrirGmail}
              disabled={!destinataire}
              className="flex items-center justify-center gap-2 rounded-xl bg-tuile-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-tuile-600 disabled:opacity-50"
            >
              <ExternalLink className="h-4 w-4" /> 2. Ouvrir dans Gmail
            </button>
          </div>
          {telecharge && (
            <p className="text-center text-xs text-success-600">
              PDF téléchargé — n&apos;oubliez pas de l&apos;attacher dans Gmail.
            </p>
          )}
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
