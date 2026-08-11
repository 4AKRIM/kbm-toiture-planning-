"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Loader2, Printer } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { getDocumentVente } from "@/lib/devis-factures";
import { calculerTotaux, type DocumentVente } from "@/types";
import { formatMontant, formatDateCourte } from "@/lib/utils";

export default function ImprimerDevisPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-tuile-500" />
        </div>
      }
    >
      <ImprimerDevisContent />
    </Suspense>
  );
}

function ImprimerDevisContent() {
  const params = useSearchParams();
  const router = useRouter();
  const id = params.get("id");
  const { user, loading: authLoading } = useAuth();
  const [doc, setDoc] = useState<DocumentVente | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) router.replace("/login");
  }, [authLoading, user, router]);

  useEffect(() => {
    if (!user || !id) return;
    (async () => {
      const d = await getDocumentVente(user.uid, id);
      setDoc(d);
      setLoading(false);
    })();
  }, [user, id]);

  if (authLoading || loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ardoise-50">
        <Loader2 className="h-6 w-6 animate-spin text-tuile-500" />
      </div>
    );
  }

  if (!doc) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ardoise-50 text-sm text-ardoise-500">
        Document introuvable.
      </div>
    );
  }

  const totaux = calculerTotaux(doc.lignes);
  const legales = doc.infosLegales;
  const estDevis = doc.type === "devis";
  const estPayee = !estDevis && doc.statut === "payee";
  const aTVA = totaux.totalTVA > 0;

  return (
    <div className="min-h-screen bg-ardoise-100 py-8 print:bg-white print:py-0">
      <style>{`
        @media print {
          @page { size: A4; margin: 0; }
          .no-print { display: none !important; }
        }
      `}</style>

      <div className="no-print mx-auto mb-4 flex max-w-[210mm] justify-end px-4">
        <button
          onClick={() => window.print()}
          className="flex items-center gap-2 rounded-xl bg-tuile-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-tuile-600"
        >
          <Printer className="h-4 w-4" /> Imprimer / Enregistrer en PDF
        </button>
      </div>

      <div className="relative mx-auto flex max-w-[210mm] bg-white shadow-lg print:shadow-none">
        {/* Titre vertical dans la marge gauche, comme votre modèle actuel */}
        <div className="flex w-[18mm] shrink-0 items-start justify-center pt-[20mm]">
          <p
            className="whitespace-nowrap text-[32px] font-light text-ardoise-300"
            style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
          >
            {estDevis ? "Devis" : "Facture"} {doc.numero.replace(/^[DF]\d{4}-/, "")}
          </p>
        </div>

        <div className="relative flex-1 p-[14mm] text-[13px] text-ardoise-900">
          {estPayee && (
            <div className="pointer-events-none absolute right-[20mm] top-[55mm] -rotate-12 rounded-lg border-4 border-danger-500 px-6 py-2 text-3xl font-black tracking-wider text-danger-500 opacity-80">
              PAYÉ
            </div>
          )}

          {/* En-tête entreprise */}
          <div className="mb-8">
            <p className="font-display text-xl font-bold text-tuile-500">{legales.nomEntreprise}</p>
            <p className="mt-2 text-xs leading-relaxed text-ardoise-700">
              {legales.siret}
              <br />
              {legales.email}
              <br />
              {legales.telephone}
            </p>
          </div>

          <hr className="mb-6 border-ardoise-200" />

          {/* Facturé à / Date */}
          <div className="mb-8 flex items-start justify-between">
            <div>
              <p className="mb-1 text-xs font-semibold text-tuile-500">
                {estDevis ? "Devis établi pour" : "Facturé à"}
              </p>
              <p className="font-medium">{doc.clientNom}</p>
              <p className="text-xs text-ardoise-600">
                {doc.clientAdresse.rue}
                <br />
                {doc.clientAdresse.codePostal} {doc.clientAdresse.ville}
                {doc.clientEmail && (
                  <>
                    <br />
                    {doc.clientEmail}
                  </>
                )}
              </p>
            </div>
            <div className="text-right">
              <p className="mb-1 text-xs font-semibold text-tuile-500">
                {estDevis ? "Date du devis" : "Date"}
              </p>
              <p>{formatDateCourte(doc.dateEmission)}</p>
            </div>
          </div>

          {/* Tableau */}
          <table className="mb-6 w-full border-collapse text-xs">
            <thead>
              <tr>
                <th className="bg-tuile-500 px-3 py-2 text-left font-semibold text-white">
                  Désignation
                </th>
                <th className="bg-tuile-500 px-3 py-2 text-right font-semibold text-white">
                  Montant
                </th>
              </tr>
            </thead>
            <tbody>
              {doc.lignes.map((l) => (
                <tr key={l.id} className="border-b border-ardoise-100">
                  <td className="whitespace-pre-line px-3 py-3 align-top">{l.designation}</td>
                  <td className="whitespace-nowrap px-3 py-3 text-right align-top font-mono">
                    {formatMontant(l.quantite * l.prixUnitaireHT)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totaux */}
          <div className="mb-8 flex justify-end">
            <div className="w-56 border-t-2 border-tuile-500 pt-2 text-right">
              {aTVA ? (
                <>
                  <div className="flex justify-between text-xs text-ardoise-500">
                    <span>Total HT</span>
                    <span className="font-mono">{formatMontant(totaux.totalHT)}</span>
                  </div>
                  <div className="flex justify-between text-xs text-ardoise-500">
                    <span>Total TVA</span>
                    <span className="font-mono">{formatMontant(totaux.totalTVA)}</span>
                  </div>
                  <div className="flex justify-between text-sm font-bold">
                    <span>Total TTC</span>
                    <span className="font-mono">{formatMontant(totaux.totalTTC)}</span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between text-sm font-bold">
                  <span>Total HT</span>
                  <span className="font-mono">{formatMontant(totaux.totalHT)}</span>
                </div>
              )}
              {doc.acompteDemande != null && doc.acompteDemande > 0 && (
                <div className="mt-1 flex justify-between text-xs text-tuile-600">
                  <span>Acompte demandé</span>
                  <span className="font-mono">{formatMontant(doc.acompteDemande)}</span>
                </div>
              )}
            </div>
          </div>

          {estDevis && (
            <div className="mb-8 flex justify-end">
              <div className="w-56 rounded-lg border border-dashed border-ardoise-300 p-3 text-center text-[11px] text-ardoise-500">
                Bon pour accord
                <br />
                Date et signature
                <div className="mt-8" />
              </div>
            </div>
          )}

          <hr className="mb-4 border-ardoise-200" />

          {/* Conditions */}
          <div className="mb-4">
            <p className="mb-1 text-xs font-semibold text-tuile-500">
              Conditions et modalités de paiement
            </p>
            <div className="text-[11px] leading-relaxed text-ardoise-600">
              {estDevis ? (
                <>
                  {doc.acompteDemande != null && doc.acompteDemande > 0 && (
                    <p>
                      Paiement de {formatMontant(doc.acompteDemande)} d&apos;acompte à la prise de
                      commande.
                    </p>
                  )}
                  <p>Solde du restant dû à réception de la facture en fin de chantier.</p>
                </>
              ) : (
                <p>
                  Paiement à {legales.delaiPaiementJours} jours
                  {doc.dateEcheance && ` — échéance le ${formatDateCourte(doc.dateEcheance)}`}.
                </p>
              )}
              <p>Des pénalités de retard seront appliquées en cas de non-paiement à l&apos;échéance.</p>
              {!estDevis && (
                <p className="mt-1">
                  En cas de retard, indemnité forfaitaire de recouvrement de{" "}
                  {formatMontant(legales.indemniteForfaitaireRecouvrement)} (art. L441-10 du Code de
                  commerce).
                </p>
              )}
              {doc.conditionsParticulieres && <p className="mt-1">{doc.conditionsParticulieres}</p>}
            </div>
            <p className="mt-3 text-[11px] text-ardoise-600">
              {legales.franchiseEnBaseTVA
                ? "TVA non applicable, art. 293 B du CGI."
                : legales.numeroTVAIntracommunautaire
                ? `N° TVA intracommunautaire : ${legales.numeroTVAIntracommunautaire}`
                : null}
            </p>
          </div>

          {/* Assurance décennale — mention légale obligatoire BTP */}
          <p className="mb-4 text-[10px] leading-relaxed text-ardoise-400">
            Assurance décennale : {legales.assuranceDecennaleAssureur || "—"}
            {legales.assuranceDecennaleNumeroPolice &&
              ` (police n° ${legales.assuranceDecennaleNumeroPolice})`}
            {legales.assuranceDecennaleZoneCouverture &&
              ` — zone de couverture : ${legales.assuranceDecennaleZoneCouverture}`}
          </p>

          {(legales.iban || legales.bic) && (
            <>
              <hr className="mb-3 border-ardoise-200" />
              <p className="mb-1 text-xs font-semibold">Mode de paiement</p>
              <p className="text-[11px] text-ardoise-600">
                {legales.iban && <>IBAN : {legales.iban}</>}
                {legales.iban && legales.bic && <br />}
                {legales.bic && <>BIC : {legales.bic}</>}
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
