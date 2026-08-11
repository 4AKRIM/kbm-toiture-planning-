// ---------------------------------------------------------------------------
// Types du domaine métier KBM Toiture
// ---------------------------------------------------------------------------

export type StatutChantier =
  | "a_confirmer"
  | "confirme"
  | "en_cours"
  | "termine"
  | "reporte";

export const STATUTS: { value: StatutChantier; label: string }[] = [
  { value: "a_confirmer", label: "À confirmer" },
  { value: "confirme", label: "Confirmé" },
  { value: "en_cours", label: "En cours" },
  { value: "termine", label: "Terminé" },
  { value: "reporte", label: "Reporté" },
];

export const STATUT_STYLES: Record<
  StatutChantier,
  { label: string; dot: string; bg: string; text: string; border: string }
> = {
  a_confirmer: {
    label: "À confirmer",
    dot: "bg-warning-500",
    bg: "bg-warning-50 dark:bg-warning-500/10",
    text: "text-warning-600 dark:text-warning-500",
    border: "border-warning-500/30",
  },
  confirme: {
    label: "Confirmé",
    dot: "bg-info-500",
    bg: "bg-info-50 dark:bg-info-500/10",
    text: "text-info-600 dark:text-info-500",
    border: "border-info-500/30",
  },
  en_cours: {
    label: "En cours",
    dot: "bg-tuile-500",
    bg: "bg-tuile-50 dark:bg-tuile-500/10",
    text: "text-tuile-600 dark:text-tuile-400",
    border: "border-tuile-500/30",
  },
  termine: {
    label: "Terminé",
    dot: "bg-success-500",
    bg: "bg-success-50 dark:bg-success-500/10",
    text: "text-success-600 dark:text-success-500",
    border: "border-success-500/30",
  },
  reporte: {
    label: "Reporté",
    dot: "bg-danger-500",
    bg: "bg-danger-50 dark:bg-danger-500/10",
    text: "text-danger-600 dark:text-danger-500",
    border: "border-danger-500/30",
  },
};

export type TypeTravaux =
  | "renovation_toiture"
  | "demoussage"
  | "isolation"
  | "zinguerie"
  | "fuite_reparation"
  | "velux"
  | "charpente"
  | "autre";

export const TYPES_TRAVAUX: { value: TypeTravaux; label: string }[] = [
  { value: "renovation_toiture", label: "Rénovation de toiture" },
  { value: "demoussage", label: "Démoussage / traitement" },
  { value: "isolation", label: "Isolation" },
  { value: "zinguerie", label: "Zinguerie" },
  { value: "fuite_reparation", label: "Réparation de fuite" },
  { value: "velux", label: "Pose Velux" },
  { value: "charpente", label: "Charpente" },
  { value: "autre", label: "Autre" },
];

export interface Adresse {
  rue: string;
  ville: string;
  codePostal: string;
  lat?: number | null;
  lng?: number | null;
}

export interface Client {
  id: string;
  nom: string;
  telephone: string;
  email?: string;
  adresse: Adresse;
  notes?: string;
  createdAt: number;
  updatedAt: number;
}

export interface PhotoChantier {
  id: string;
  url: string;
  path: string; // chemin Firebase Storage
  createdAt: number;
  legende?: string;
}

export interface DocumentChantier {
  id: string;
  nom: string;
  url: string;
  path: string;
  type: string; // devis, facture, photo aérienne...
  createdAt: number;
}

export interface Chantier {
  id: string;
  clientId: string;
  clientNom: string; // dénormalisé pour affichage rapide
  telephone: string;
  adresse: Adresse;
  typeTravaux: TypeTravaux;
  dureeEstimeeHeures: number;
  dateFin?: number; // dernier jour occupé si le chantier dure plusieurs jours (= dateDebut si absent)
  dateDebut: number; // timestamp (ms) du jour de RDV
  heureDebut: string; // "08:00"
  statut: StatutChantier;
  montant: number;
  notes?: string;
  photos: PhotoChantier[];
  documents: DocumentChantier[];
  createdAt: number;
  updatedAt: number;
}

export type NotificationType =
  | "chantier_demain"
  | "chantier_aujourdhui"
  | "modification_planning"
  | "chantier_reporte"
  | "facture_echue";

export interface AppNotification {
  id: string;
  type: NotificationType;
  chantierId?: string;
  documentId?: string;
  titre: string;
  message: string;
  lu: boolean;
  createdAt: number;
}

export interface ParametresUtilisateur {
  nomEntreprise: string;
  adresseDepart: Adresse | null;
  heureDebutJournee: string; // "08:00"
  heureFinJournee: string; // "18:00"
  dureeParDefautHeures: number;
  themeSombre: boolean;
}

export interface SuggestionCreneau {
  date: number;
  score: number; // 0-100, plus haut = meilleur
  raison: string;
  distanceKm?: number;
  jourLibre: boolean;
}

// ---------------------------------------------------------------------------
// Informations légales de l'entreprise — nécessaires sur tout devis/facture
// ---------------------------------------------------------------------------

export interface InfosLegalesEntreprise {
  nomEntreprise: string;
  formeJuridique: string; // EI, EURL, SASU, auto-entrepreneur...
  adresse: Adresse;
  siret: string;
  telephone: string;
  email: string;
  // TVA
  franchiseEnBaseTVA: boolean; // true = "TVA non applicable, art. 293 B du CGI"
  numeroTVAIntracommunautaire?: string;
  // Assurances obligatoires BTP (Code des assurances, art. L241-1 et L243-2)
  assuranceDecennaleAssureur: string;
  assuranceDecennaleNumeroPolice: string;
  assuranceDecennaleZoneCouverture: string; // ex. "France métropolitaine"
  assuranceRCProAssureur?: string;
  assuranceRCProNumeroPolice?: string;
  // Paiement
  iban?: string;
  bic?: string;
  delaiPaiementJours: number; // ex. 30
  tauxPenaliteRetard: string; // ex. "3 fois le taux d'intérêt légal"
  indemniteForfaitaireRecouvrement: number; // 40€ par défaut, fixé par la loi
}

// ---------------------------------------------------------------------------
// Devis & Factures
// ---------------------------------------------------------------------------

export type TypeDocumentVente = "devis" | "facture";

export type StatutDevis = "brouillon" | "envoye" | "accepte" | "refuse" | "expire";
export type StatutFacture = "brouillon" | "envoyee" | "payee" | "impayee" | "annulee";
export type StatutDocumentVente = StatutDevis | StatutFacture;

export const STATUTS_DEVIS: { value: StatutDevis; label: string; couleur: string }[] = [
  { value: "brouillon", label: "Brouillon", couleur: "ardoise" },
  { value: "envoye", label: "Envoyé", couleur: "info" },
  { value: "accepte", label: "Accepté", couleur: "success" },
  { value: "refuse", label: "Refusé", couleur: "danger" },
  { value: "expire", label: "Expiré", couleur: "warning" },
];

export const STATUTS_FACTURE: { value: StatutFacture; label: string; couleur: string }[] = [
  { value: "brouillon", label: "Brouillon", couleur: "ardoise" },
  { value: "envoyee", label: "Envoyée", couleur: "info" },
  { value: "payee", label: "Payée", couleur: "success" },
  { value: "impayee", label: "Impayée", couleur: "danger" },
  { value: "annulee", label: "Annulée", couleur: "ardoise" },
];

export type TauxTVA = 0 | 5.5 | 10 | 20;

export const TAUX_TVA_OPTIONS: { value: TauxTVA; label: string }[] = [
  { value: 20, label: "20 % — taux normal" },
  { value: 10, label: "10 % — rénovation (travaux non énergétiques)" },
  { value: 5.5, label: "5,5 % — rénovation énergétique" },
  { value: 0, label: "0 % — franchise en base / non applicable" },
];

export interface LigneDocumentVente {
  id: string;
  designation: string;
  quantite: number;
  unite: string; // m², ml, forfait, heure...
  prixUnitaireHT: number;
  tauxTVA: TauxTVA;
}

export interface DocumentVente {
  id: string;
  type: TypeDocumentVente;
  numero: string; // ex. "D2026-0001" ou "F2026-0001"
  statut: StatutDocumentVente;

  clientId: string;
  clientNom: string;
  clientAdresse: Adresse;
  clientTelephone: string;
  clientEmail?: string;

  chantierId?: string; // rattachement optionnel à un chantier du planning

  dateEmission: number;
  dateValidite?: number; // devis : durée de validité de l'offre
  dateEcheance?: number; // facture : date limite de paiement

  lignes: LigneDocumentVente[];
  acompteDemande?: number; // montant HT ou TTC demandé à la commande

  notes?: string;
  conditionsParticulieres?: string;

  // Copie figée des infos légales de l'entreprise au moment de l'émission
  // (pour que la modification ultérieure des paramètres ne change pas un document déjà émis).
  infosLegales: InfosLegalesEntreprise;

  devisOrigineId?: string; // si cette facture provient d'un devis accepté
  releveId?: string; // si ce devis provient d'un relevé (fiche RDV)

  createdAt: number;
  updatedAt: number;
}

export function calculerTotaux(
  lignes: Pick<LigneDocumentVente, "quantite" | "prixUnitaireHT" | "tauxTVA">[]
) {
  let totalHT = 0;
  const tvaParTaux: Record<string, number> = {};

  for (const ligne of lignes) {
    const montantLigneHT = ligne.quantite * ligne.prixUnitaireHT;
    totalHT += montantLigneHT;
    const montantTVA = montantLigneHT * (ligne.tauxTVA / 100);
    const cle = String(ligne.tauxTVA);
    tvaParTaux[cle] = (tvaParTaux[cle] ?? 0) + montantTVA;
  }

  const totalTVA = Object.values(tvaParTaux).reduce((a, b) => a + b, 0);
  const totalTTC = totalHT + totalTVA;

  return { totalHT, totalTVA, totalTTC, tvaParTaux };
}

// ---------------------------------------------------------------------------
// Catalogue d'ouvrages — prestations types réutilisables sur les devis
// (ex. "Dépose de couverture", "Pose de zinguerie"...)
// ---------------------------------------------------------------------------

export interface Ouvrage {
  id: string;
  nom: string; // court, pour la recherche (ex. "Dépose de couverture")
  description: string; // texte à puces inséré tel quel dans la ligne de devis
  unite: string; // m², ml, forfait...
  prixUnitaireHT: number;
  tauxTVA: TauxTVA;
  createdAt: number;
  updatedAt: number;
}

// ---------------------------------------------------------------------------
// Catalogue Prix Fournisseurs
// ---------------------------------------------------------------------------

export interface Produit {
  id: string;
  nom: string;
  referenceFournisseur?: string;
  famille: string;
  prixHT: number;
  tauxTVA: number;
  createdAt: number;
  updatedAt: number;
}

export function prixTTC(produit: Pick<Produit, "prixHT" | "tauxTVA">): number {
  return produit.prixHT * (1 + produit.tauxTVA / 100);
}

// ---------------------------------------------------------------------------
// Fiche de relevé — remplie sur place au RDV, avant la création du chantier,
// pour ne rien oublier et faciliter la rédaction du devis ensuite.
// ---------------------------------------------------------------------------

export type StatutReleve = "a_faire" | "fait" | "transforme";

export const STATUTS_RELEVE: { value: StatutReleve; label: string; couleur: string }[] = [
  { value: "a_faire", label: "À faire", couleur: "warning" },
  { value: "fait", label: "Fait", couleur: "info" },
  { value: "transforme", label: "Transformé en devis", couleur: "success" },
];

export type NombrePans = "2_pans" | "4_pans" | "multi_pans";

export const NOMBRE_PANS_OPTIONS: { value: NombrePans; label: string }[] = [
  { value: "2_pans", label: "2 pans" },
  { value: "4_pans", label: "4 pans" },
  { value: "multi_pans", label: "Multi-pans" },
];

export type TypeCouverture = "tuile_mecanique" | "bac_acier" | "zinc" | "epdm";

export const TYPES_COUVERTURE: { value: TypeCouverture; label: string }[] = [
  { value: "tuile_mecanique", label: "Tuile mécanique" },
  { value: "bac_acier", label: "Bac acier" },
  { value: "zinc", label: "Zinc" },
  { value: "epdm", label: "EPDM" },
];

export type TypeCharpente = "traditionnelle" | "fermette";

export const TYPES_CHARPENTE: { value: TypeCharpente; label: string }[] = [
  { value: "traditionnelle", label: "Traditionnelle" },
  { value: "fermette", label: "Fermette" },
];

// Quantité par poste de zinguerie : nombre pour ce qui se compte à l'unité
// (noue, descente, entourage Velux, raccord), mètres linéaires pour ce qui
// se mesure (chéneau, entourage zinc, gouttière).
export interface ZingueriePoints {
  noueNombre?: number;
  cheneauMl?: number;
  entourageZincMl?: number;
  gouttiereMl?: number;
  descenteNombre?: number;
  entourageVeluxNombre?: number;
  raccordNombre?: number;
}

export const ZINGUERIE_VIDE: ZingueriePoints = {};

export interface Releve {
  id: string;
  statut: StatutReleve;

  clientId?: string;
  clientNom: string;
  telephone: string;
  adresse: Adresse;

  dateRdv: number;

  // Type de toiture
  nombrePans?: NombrePans;
  nombreAretiers?: number;
  longueurM?: number;
  largeurM?: number;

  // Couverture existante (avant travaux)
  typeCouvertureExistante?: TypeCouverture;
  modeleTuileExistante?: string;
  tuileExistanteADeposer?: boolean;

  // Nouvelle couverture (à poser)
  typeCouverture?: TypeCouverture;
  modeleTuile?: string; // ex. "Marseille H10", "Romane"

  // Charpente
  typeCharpente?: TypeCharpente;
  etatCharpente?: string;
  voligee?: boolean;

  // Avant-toit
  mesureAvantToitM?: number;
  avantToitPignon?: boolean;

  // Cheminée
  cheminee?: boolean;
  nombreCheminees?: number;
  cheminéeAConserver?: boolean;
  abergementARefaire?: boolean;

  // Velux
  velux?: boolean;
  veluxDimension?: string;
  veluxStoreInterieur?: boolean;
  veluxStoreExterieur?: boolean;
  veluxPerche?: boolean;

  // Zinguerie
  zinguerie?: ZingueriePoints;

  // Nature des travaux
  natureTravaux?: TypeTravaux[];
  urgenceFuite?: boolean;

  // Accès (utile pour l'accès chantier / livraison fournisseur)
  largeurPortailM?: number;
  notesAcces?: string;

  notes?: string;
  photos: PhotoChantier[];

  devisId?: string; // renseigné une fois transformé en devis

  createdAt: number;
  updatedAt: number;
}

// ---------------------------------------------------------------------------
// Demande de devis matériaux — document envoyé au fournisseur (Chausson),
// sans aucun prix : c'est une demande, pas une commande facturée.
// ---------------------------------------------------------------------------

export interface LigneMateriau {
  id: string;
  designation: string;
  reference: string;
  quantite: number;
  unite: string;
}

export interface DemandeMateriaux {
  id: string;
  numero: string; // ex. "DM2026-0001"

  chantierId?: string; // rattachement optionnel à un chantier existant
  chantierClient: string; // nom du chantier / client
  adresseChantier: string;

  lignes: LigneMateriau[];
  notes?: string;

  createdAt: number;
  updatedAt: number;
}

// ---------------------------------------------------------------------------
// Devis matériaux — même principe que la demande, mais pour un usage interne :
// avec les prix HT de ton catalogue, pour estimer le coût matériaux d'un
// chantier (pas destiné au fournisseur).
// ---------------------------------------------------------------------------

export interface LigneDevisMateriaux {
  id: string;
  designation: string;
  reference: string;
  quantite: number;
  unite: string;
  prixUnitaireHT: number;
  tauxTVA: TauxTVA;
}

export interface DevisMateriaux {
  id: string;
  numero: string; // ex. "EST2026-0001"

  chantierId?: string;
  chantierClient: string;
  adresseChantier: string;

  lignes: LigneDevisMateriaux[];
  notes?: string;

  createdAt: number;
  updatedAt: number;
}
