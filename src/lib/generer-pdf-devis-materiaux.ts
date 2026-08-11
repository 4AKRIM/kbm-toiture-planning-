import { jsPDF } from "jspdf";
import { calculerTotaux, type DevisMateriaux } from "@/types";
import { formatDateCourte } from "@/lib/utils";

const MARGE_X = 22;
const LARGEUR_PAGE = 210;
const HAUTEUR_PAGE = 297;
const LARGEUR_UTILE = LARGEUR_PAGE - MARGE_X - 14;

const NOIR_KBM = { r: 0x1a, g: 0x1a, b: 0x1a };
const ORANGE_TERRACOTTA = { r: 0xc1, g: 0x50, b: 0x2e };
const GRIS = { r: 100, g: 100, b: 100 };
const GRIS_CLAIR = { r: 170, g: 170, b: 170 };

/**
 * Formatage monétaire "à la main" (pas Intl.NumberFormat) : la police standard
 * de jsPDF ne sait pas afficher l'espace insécable que le formatage français
 * insère avant "€", ce qui produit un caractère parasite dans le PDF. On reste
 * en ASCII simple ("0,54 EUR") pour un rendu garanti correct.
 */
function formatMontantPdf(montant: number): string {
  return `${montant.toFixed(2).replace(".", ",")} EUR`;
}

function formatQuantitePdf(quantite: number): string {
  return String(quantite).replace(".", ",");
}

/**
 * Génère le PDF d'un devis matériaux interne (avec prix, pour toi — pas pour
 * le fournisseur). Même identité visuelle que la demande de devis matériaux.
 */
export function genererPdfDevisMateriaux(devis: DevisMateriaux): jsPDF {
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const totaux = calculerTotaux(devis.lignes);
  let y = 20;

  function couleur(c: { r: number; g: number; b: number }) {
    pdf.setTextColor(c.r, c.g, c.b);
  }
  function nouvellePageSiNecessaire(hauteurRequise: number) {
    if (y + hauteurRequise > HAUTEUR_PAGE - 20) {
      pdf.addPage();
      y = 20;
    }
  }

  pdf.setFontSize(11);
  couleur(GRIS_CLAIR);
  pdf.text(`DEVIS MATÉRIAUX ${devis.numero}`, 10, 140, { angle: 90 });

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(16);
  couleur(NOIR_KBM);
  pdf.text("KBM", MARGE_X, y);
  const largeurKBM = pdf.getTextWidth("KBM");
  couleur(ORANGE_TERRACOTTA);
  pdf.text("TOITURE", MARGE_X + largeurKBM, y);
  y += 12;

  pdf.setFontSize(15);
  couleur(NOIR_KBM);
  pdf.text("DEVIS MATÉRIAUX (usage interne)", MARGE_X, y);
  y += 6;

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  couleur(GRIS);
  pdf.text(`${devis.numero} — ${formatDateCourte(devis.createdAt)}`, MARGE_X, y);
  y += 10;

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);
  couleur(ORANGE_TERRACOTTA);
  pdf.text("CHANTIER / CLIENT", MARGE_X, y);
  y += 5;
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  couleur(NOIR_KBM);
  pdf.text(devis.chantierClient || "—", MARGE_X, y);
  y += 9;

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);
  couleur(ORANGE_TERRACOTTA);
  pdf.text("ADRESSE CHANTIER", MARGE_X, y);
  y += 5;
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  couleur(NOIR_KBM);
  pdf.text(devis.adresseChantier || "—", MARGE_X, y);
  y += 12;

  const colDesignationX = MARGE_X + 2;
  const colReferenceX = MARGE_X + 62;
  const colQuantiteX = MARGE_X + 98;
  const colPuX = MARGE_X + 120;
  const finTableauX = LARGEUR_PAGE - 14;

  pdf.setFillColor(ORANGE_TERRACOTTA.r, ORANGE_TERRACOTTA.g, ORANGE_TERRACOTTA.b);
  pdf.rect(MARGE_X, y, LARGEUR_UTILE, 7, "F");
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(8.5);
  pdf.setTextColor(255, 255, 255);
  pdf.text("Désignation", colDesignationX, y + 5);
  pdf.text("Référence", colReferenceX, y + 5);
  pdf.text("Qté/Unité", colQuantiteX, y + 5);
  pdf.text("PU HT", colPuX, y + 5);
  pdf.text("Total HT", finTableauX - 2, y + 5, { align: "right" });
  y += 7;

  pdf.setFont("helvetica", "normal");
  couleur(NOIR_KBM);
  for (const ligne of devis.lignes) {
    const texteDesignation = pdf.splitTextToSize(ligne.designation, 38);
    const hauteurLigne = Math.max(texteDesignation.length * 4.2, 4.2) + 3.5;
    nouvellePageSiNecessaire(hauteurLigne);

    pdf.setFontSize(8.5);
    pdf.text(texteDesignation, colDesignationX, y + 4.5);
    pdf.text(ligne.reference || "—", colReferenceX, y + 4.5);
    pdf.text(`${formatQuantitePdf(ligne.quantite)} ${ligne.unite}`, colQuantiteX, y + 4.5);
    pdf.text(formatMontantPdf(ligne.prixUnitaireHT), colPuX, y + 4.5);
    pdf.text(
      formatMontantPdf(ligne.quantite * ligne.prixUnitaireHT),
      finTableauX - 2,
      y + 4.5,
      { align: "right" }
    );
    y += hauteurLigne;
    pdf.setDrawColor(230, 230, 230);
    pdf.line(MARGE_X, y - 1, finTableauX, y - 1);
  }

  y += 5;
  nouvellePageSiNecessaire(30);
  pdf.setDrawColor(ORANGE_TERRACOTTA.r, ORANGE_TERRACOTTA.g, ORANGE_TERRACOTTA.b);
  pdf.setLineWidth(0.6);
  pdf.line(140, y, finTableauX, y);
  y += 5;

  pdf.setFontSize(9);
  couleur(GRIS);
  pdf.text("Total HT", 140, y);
  pdf.text(formatMontantPdf(totaux.totalHT), finTableauX - 2, y, { align: "right" });
  y += 4.5;
  pdf.text("Total TVA", 140, y);
  pdf.text(formatMontantPdf(totaux.totalTVA), finTableauX - 2, y, { align: "right" });
  y += 5;
  pdf.setFont("helvetica", "bold");
  couleur(NOIR_KBM);
  pdf.text("Total TTC", 140, y);
  pdf.text(formatMontantPdf(totaux.totalTTC), finTableauX - 2, y, { align: "right" });

  if (devis.notes) {
    y += 12;
    nouvellePageSiNecessaire(20);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9);
    couleur(ORANGE_TERRACOTTA);
    pdf.text("NOTES", MARGE_X, y);
    y += 5;
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    couleur(GRIS);
    const notesWrapped = pdf.splitTextToSize(devis.notes, LARGEUR_UTILE);
    pdf.text(notesWrapped, MARGE_X, y);
  }

  return pdf;
}

export function nomFichierPdfDevisMateriaux(devis: DevisMateriaux): string {
  return `Devis-Materiaux-${devis.numero}-${devis.chantierClient.replace(
    /[^a-z0-9]/gi,
    "-"
  )}.pdf`;
}
