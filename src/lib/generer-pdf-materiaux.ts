import { jsPDF } from "jspdf";
import type { DemandeMateriaux } from "@/types";
import { formatDateCourte } from "@/lib/utils";

const MARGE_X = 22;
const LARGEUR_PAGE = 210;
const HAUTEUR_PAGE = 297;
const LARGEUR_UTILE = LARGEUR_PAGE - MARGE_X - 14;

// Couleurs du gabarit fournisseur (distinctes du orange de marque utilisé
// ailleurs dans l'appli) — reprises telles quelles du modèle Word d'origine.
const NOIR_KBM = { r: 0x1a, g: 0x1a, b: 0x1a };
const ORANGE_TERRACOTTA = { r: 0xc1, g: 0x50, b: 0x2e };
const GRIS = { r: 100, g: 100, b: 100 };
const GRIS_CLAIR = { r: 170, g: 170, b: 170 };

/**
 * Génère le PDF d'une demande de devis matériaux à envoyer au fournisseur.
 * Volontairement sans aucun prix : c'est une demande, pas une commande facturée.
 */
export function genererPdfDemandeMateriaux(demande: DemandeMateriaux): jsPDF {
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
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

  // Titre vertical dans la marge gauche
  pdf.setFontSize(11);
  couleur(GRIS_CLAIR);
  pdf.text(`DEMANDE MATÉRIAUX ${demande.numero}`, 10, 140, { angle: 90 });

  // En-tête "KBM" + "TOITURE" sur la même ligne, comme le gabarit fournisseur
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(16);
  couleur(NOIR_KBM);
  pdf.text("KBM", MARGE_X, y);
  const largeurKBM = pdf.getTextWidth("KBM");
  couleur(ORANGE_TERRACOTTA);
  pdf.text("TOITURE", MARGE_X + largeurKBM, y);
  y += 12;

  // Titre du document
  pdf.setFontSize(15);
  couleur(NOIR_KBM);
  pdf.text("DEMANDE DE DEVIS MATÉRIAUX", MARGE_X, y);
  y += 6;

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  couleur(GRIS);
  pdf.text(`${demande.numero} — ${formatDateCourte(demande.createdAt)}`, MARGE_X, y);
  y += 10;

  // Bloc Chantier / Client + Adresse chantier
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);
  couleur(ORANGE_TERRACOTTA);
  pdf.text("CHANTIER / CLIENT", MARGE_X, y);
  y += 5;
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  couleur(NOIR_KBM);
  pdf.text(demande.chantierClient || "—", MARGE_X, y);
  y += 9;

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);
  couleur(ORANGE_TERRACOTTA);
  pdf.text("ADRESSE CHANTIER", MARGE_X, y);
  y += 5;
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  couleur(NOIR_KBM);
  pdf.text(demande.adresseChantier || "—", MARGE_X, y);
  y += 12;

  // Tableau matériaux — aucune colonne de prix
  const colDesignationX = MARGE_X + 2;
  const colReferenceX = MARGE_X + 78;
  const colQuantiteX = MARGE_X + 118;
  const colUniteX = MARGE_X + 145;
  const finTableauX = LARGEUR_PAGE - 14;

  pdf.setFillColor(ORANGE_TERRACOTTA.r, ORANGE_TERRACOTTA.g, ORANGE_TERRACOTTA.b);
  pdf.rect(MARGE_X, y, LARGEUR_UTILE, 7, "F");
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);
  pdf.setTextColor(255, 255, 255);
  pdf.text("Désignation", colDesignationX, y + 5);
  pdf.text("Référence", colReferenceX, y + 5);
  pdf.text("Quantité", colQuantiteX, y + 5);
  pdf.text("Unité", colUniteX, y + 5);
  y += 7;

  pdf.setFont("helvetica", "normal");
  couleur(NOIR_KBM);
  for (const ligne of demande.lignes) {
    const texteDesignation = pdf.splitTextToSize(ligne.designation, 52);
    const hauteurLigne = Math.max(texteDesignation.length * 4.2, 4.2) + 3.5;
    nouvellePageSiNecessaire(hauteurLigne);

    pdf.text(texteDesignation, colDesignationX, y + 4.5);
    pdf.text(ligne.reference || "—", colReferenceX, y + 4.5);
    pdf.text(String(ligne.quantite), colQuantiteX, y + 4.5);
    pdf.text(ligne.unite || "—", colUniteX, y + 4.5);
    y += hauteurLigne;
    pdf.setDrawColor(230, 230, 230);
    pdf.line(MARGE_X, y - 1, finTableauX, y - 1);
  }

  if (demande.notes) {
    y += 6;
    nouvellePageSiNecessaire(20);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9);
    couleur(ORANGE_TERRACOTTA);
    pdf.text("NOTES", MARGE_X, y);
    y += 5;
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    couleur(GRIS);
    const notesWrapped = pdf.splitTextToSize(demande.notes, LARGEUR_UTILE);
    pdf.text(notesWrapped, MARGE_X, y);
    y += notesWrapped.length * 4;
  }

  return pdf;
}

export function nomFichierPdfMateriaux(demande: DemandeMateriaux): string {
  return `Demande-Materiaux-${demande.numero}-${demande.chantierClient.replace(
    /[^a-z0-9]/gi,
    "-"
  )}.pdf`;
}
