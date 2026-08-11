import { jsPDF } from "jspdf";
import JSZip from "jszip";
import { calculerTotaux, type DocumentVente } from "@/types";
import { formatMontant, formatDateCourte } from "@/lib/utils";

const MARGE_X = 22;
const LARGEUR_PAGE = 210;
const HAUTEUR_PAGE = 297;
const LARGEUR_UTILE = LARGEUR_PAGE - MARGE_X - 14;

const TUILE = { r: 244, g: 96, b: 13 };
const GRIS = { r: 100, g: 100, b: 100 };
const GRIS_CLAIR = { r: 170, g: 170, b: 170 };
const NOIR = { r: 30, g: 30, b: 30 };

/**
 * Génère le PDF d'un devis ou d'une facture en dessin vectoriel (texte réel, pas une
 * capture d'écran) — le fichier obtenu est léger et net, utilisé pour le téléchargement
 * direct avant envoi par email.
 */
export function genererPdfDocumentVente(doc: DocumentVente): jsPDF {
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const totaux = calculerTotaux(doc.lignes);
  const legales = doc.infosLegales;
  const estDevis = doc.type === "devis";
  const aTVA = totaux.totalTVA > 0;

  let y = 20;

  function couleur(c: { r: number; g: number; b: number }) {
    pdf.setTextColor(c.r, c.g, c.b);
  }
  function ligneSeparation(yPos: number) {
    pdf.setDrawColor(220, 220, 220);
    pdf.setLineWidth(0.2);
    pdf.line(MARGE_X, yPos, LARGEUR_PAGE - 14, yPos);
  }
  function nouvellePageSiNecessaire(hauteurRequise: number) {
    if (y + hauteurRequise > HAUTEUR_PAGE - 20) {
      pdf.addPage();
      y = 20;
    }
  }

  // Titre vertical dans la marge gauche
  pdf.setFontSize(11);
  couleur(GRIS_CLAIR);
  pdf.text(
    `${estDevis ? "DEVIS" : "FACTURE"} ${doc.numero}`,
    10,
    140,
    { angle: 90 }
  );

  // En-tête entreprise
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(16);
  couleur(TUILE);
  pdf.text(legales.nomEntreprise, MARGE_X, y);
  y += 7;

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  couleur(NOIR);
  [legales.siret, legales.email, legales.telephone].filter(Boolean).forEach((ligne) => {
    pdf.text(ligne, MARGE_X, y);
    y += 4.5;
  });

  y += 3;
  ligneSeparation(y);
  y += 8;

  // Facturé à / Date
  const yBlocClient = y;
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);
  couleur(TUILE);
  pdf.text(estDevis ? "Devis établi pour" : "Facturé à", MARGE_X, y);
  pdf.text(estDevis ? "Date du devis" : "Date", 150, y);

  y += 5;
  pdf.setFont("helvetica", "normal");
  couleur(NOIR);
  pdf.setFontSize(9);
  pdf.text(doc.clientNom, MARGE_X, y);
  pdf.text(formatDateCourte(doc.dateEmission), 150, y);
  y += 4.5;
  pdf.text(doc.clientAdresse.rue || "", MARGE_X, y);
  y += 4.5;
  pdf.text(`${doc.clientAdresse.codePostal} ${doc.clientAdresse.ville}`.trim(), MARGE_X, y);
  if (doc.clientEmail) {
    y += 4.5;
    pdf.text(doc.clientEmail, MARGE_X, y);
  }

  y = Math.max(y, yBlocClient + 18) + 8;

  // Tableau
  const colMontantX = LARGEUR_PAGE - 14;
  pdf.setFillColor(TUILE.r, TUILE.g, TUILE.b);
  pdf.rect(MARGE_X, y, LARGEUR_UTILE, 7, "F");
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);
  pdf.setTextColor(255, 255, 255);
  pdf.text("Désignation", MARGE_X + 2, y + 5);
  pdf.text("Montant", colMontantX - 2, y + 5, { align: "right" });
  y += 7;

  pdf.setFont("helvetica", "normal");
  couleur(NOIR);
  for (const ligne of doc.lignes) {
    const texteLignes = pdf.splitTextToSize(ligne.designation, LARGEUR_UTILE - 30);
    const hauteurLigne = texteLignes.length * 4.2 + 4;
    nouvellePageSiNecessaire(hauteurLigne);

    pdf.text(texteLignes, MARGE_X + 2, y + 4.5);
    pdf.text(
      formatMontant(ligne.quantite * ligne.prixUnitaireHT),
      colMontantX - 2,
      y + 4.5,
      { align: "right" }
    );
    y += hauteurLigne;
    pdf.setDrawColor(235, 235, 235);
    pdf.line(MARGE_X, y - 1, colMontantX, y - 1);
  }

  y += 5;
  nouvellePageSiNecessaire(30);

  // Totaux
  pdf.setDrawColor(TUILE.r, TUILE.g, TUILE.b);
  pdf.setLineWidth(0.6);
  pdf.line(140, y, colMontantX, y);
  y += 5;

  if (aTVA) {
    pdf.setFontSize(9);
    couleur(GRIS);
    pdf.text("Total HT", 140, y);
    pdf.text(formatMontant(totaux.totalHT), colMontantX - 2, y, { align: "right" });
    y += 4.5;
    pdf.text("Total TVA", 140, y);
    pdf.text(formatMontant(totaux.totalTVA), colMontantX - 2, y, { align: "right" });
    y += 5;
    pdf.setFont("helvetica", "bold");
    couleur(NOIR);
    pdf.text("Total TTC", 140, y);
    pdf.text(formatMontant(totaux.totalTTC), colMontantX - 2, y, { align: "right" });
  } else {
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(10);
    couleur(NOIR);
    pdf.text("Total HT", 140, y);
    pdf.text(formatMontant(totaux.totalHT), colMontantX - 2, y, { align: "right" });
  }
  y += 5;

  if (doc.acompteDemande != null && doc.acompteDemande > 0) {
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    couleur(TUILE);
    pdf.text("Acompte demandé", 140, y);
    pdf.text(formatMontant(doc.acompteDemande), colMontantX - 2, y, { align: "right" });
    y += 5;
  }

  y += 6;
  nouvellePageSiNecessaire(40);
  ligneSeparation(y);
  y += 6;

  // Conditions
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);
  couleur(TUILE);
  pdf.text("Conditions et modalités de paiement", MARGE_X, y);
  y += 5;

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8);
  couleur(GRIS);

  const conditions: string[] = [];
  if (estDevis) {
    if (doc.acompteDemande != null && doc.acompteDemande > 0) {
      conditions.push(
        `Paiement de ${formatMontant(doc.acompteDemande)} d'acompte à la prise de commande.`
      );
    }
    conditions.push("Solde du restant dû à réception de la facture en fin de chantier.");
  } else {
    conditions.push(
      `Paiement à ${legales.delaiPaiementJours} jours${
        doc.dateEcheance ? ` — échéance le ${formatDateCourte(doc.dateEcheance)}` : ""
      }.`
    );
  }
  conditions.push("Des pénalités de retard seront appliquées en cas de non-paiement à l'échéance.");
  if (!estDevis) {
    conditions.push(
      `En cas de retard, indemnité forfaitaire de recouvrement de ${formatMontant(
        legales.indemniteForfaitaireRecouvrement
      )} (art. L441-10 du Code de commerce).`
    );
  }
  if (doc.conditionsParticulieres) conditions.push(doc.conditionsParticulieres);

  for (const c of conditions) {
    const wrapped = pdf.splitTextToSize(c, LARGEUR_UTILE);
    nouvellePageSiNecessaire(wrapped.length * 3.8 + 2);
    pdf.text(wrapped, MARGE_X, y);
    y += wrapped.length * 3.8 + 1.5;
  }

  y += 2;
  const mentionTVA = legales.franchiseEnBaseTVA
    ? "TVA non applicable, art. 293 B du CGI."
    : legales.numeroTVAIntracommunautaire
    ? `N° TVA intracommunautaire : ${legales.numeroTVAIntracommunautaire}`
    : "";
  if (mentionTVA) {
    pdf.text(mentionTVA, MARGE_X, y);
    y += 5;
  }

  // Assurance décennale — mention légale obligatoire
  nouvellePageSiNecessaire(10);
  pdf.setFontSize(7);
  couleur(GRIS_CLAIR);
  const mentionDecennale = `Assurance décennale : ${legales.assuranceDecennaleAssureur || "—"}${
    legales.assuranceDecennaleNumeroPolice ? ` (police n° ${legales.assuranceDecennaleNumeroPolice})` : ""
  }${legales.assuranceDecennaleZoneCouverture ? ` — zone de couverture : ${legales.assuranceDecennaleZoneCouverture}` : ""}`;
  const decennaleWrapped = pdf.splitTextToSize(mentionDecennale, LARGEUR_UTILE);
  pdf.text(decennaleWrapped, MARGE_X, y);
  y += decennaleWrapped.length * 3.2 + 4;

  // Mode de paiement
  if (legales.iban || legales.bic) {
    nouvellePageSiNecessaire(12);
    ligneSeparation(y);
    y += 5;
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8);
    couleur(NOIR);
    pdf.text("Mode de paiement", MARGE_X, y);
    y += 4.5;
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    couleur(GRIS);
    if (legales.iban) {
      pdf.text(`IBAN : ${legales.iban}`, MARGE_X, y);
      y += 4;
    }
    if (legales.bic) {
      pdf.text(`BIC : ${legales.bic}`, MARGE_X, y);
    }
  }

  return pdf;
}

export function nomFichierPdf(doc: DocumentVente): string {
  const prefixe = doc.type === "devis" ? "Devis" : "Facture";
  return `${prefixe}-${doc.numero}-${doc.clientNom.replace(/[^a-z0-9]/gi, "-")}.pdf`;
}

/**
 * Génère un fichier ZIP contenant le PDF de chaque document fourni, et déclenche
 * son téléchargement — utile pour tout envoyer d'un coup à un comptable.
 */
export async function telechargerZipDocuments(documents: DocumentVente[], nomZip: string) {
  const zip = new JSZip();
  for (const doc of documents) {
    const pdf = genererPdfDocumentVente(doc);
    zip.file(nomFichierPdf(doc), pdf.output("arraybuffer"));
  }
  const blob = await zip.generateAsync({ type: "blob" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nomZip;
  a.click();
  URL.revokeObjectURL(url);
}
