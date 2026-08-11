"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  X,
  Trash2,
  Image as ImageIcon,
  Loader2,
  ArrowRightCircle,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import {
  NOMBRE_PANS_OPTIONS,
  TYPES_COUVERTURE,
  TYPES_CHARPENTE,
  TYPES_TRAVAUX,
  ZINGUERIE_VIDE,
  type Releve,
  type NombrePans,
  type TypeCouverture,
  type TypeCharpente,
  type TypeTravaux,
  type ZingueriePoints,
  type Adresse,
  type Client,
} from "@/types";
import {
  createReleve,
  updateReleve,
  supprimerReleve,
  transformerReleveEnDevis,
} from "@/lib/releves";
import { createClient } from "@/lib/clients";
import { uploadPhotoReleve } from "@/lib/storage";
import { cn } from "@/lib/utils";

interface Props {
  open: boolean;
  onClose: () => void;
  releve?: Releve | null;
  clients: Client[];
}

const emptyAdresse: Adresse = { rue: "", ville: "", codePostal: "", lat: null, lng: null };

const ZINGUERIE_LABELS: { key: keyof ZingueriePoints; label: string; unite: string }[] = [
  { key: "noueNombre", label: "Noue", unite: "nombre" },
  { key: "cheneauMl", label: "Chéneau", unite: "ml" },
  { key: "entourageZincMl", label: "Entourage zinc", unite: "ml" },
  { key: "gouttiereMl", label: "Gouttière", unite: "ml" },
  { key: "descenteNombre", label: "Descente", unite: "nombre" },
  { key: "entourageVeluxNombre", label: "Entourage Velux", unite: "nombre" },
  { key: "raccordNombre", label: "Raccord", unite: "nombre" },
];

export function ReleveDrawer({ open, onClose, releve, clients }: Props) {
  const { user } = useAuth();
  const router = useRouter();
  const isEdit = !!releve;

  const [clientNom, setClientNom] = useState("");
  const [telephone, setTelephone] = useState("");
  const [clientIdSelectionne, setClientIdSelectionne] = useState<string | null>(null);
  const [adresse, setAdresse] = useState<Adresse>(emptyAdresse);
  const [dateRdv, setDateRdv] = useState<number>(Date.now());

  const [nombrePans, setNombrePans] = useState<NombrePans | "">("");
  const [nombreAretiers, setNombreAretiers] = useState<number | "">("");
  const [longueurM, setLongueurM] = useState<number | "">("");
  const [largeurM, setLargeurM] = useState<number | "">("");

  const [typeCouvertureExistante, setTypeCouvertureExistante] = useState<TypeCouverture | "">("");
  const [modeleTuileExistante, setModeleTuileExistante] = useState("");
  const [tuileExistanteADeposer, setTuileExistanteADeposer] = useState(false);
  const [typeCouverture, setTypeCouverture] = useState<TypeCouverture | "">("");
  const [modeleTuile, setModeleTuile] = useState("");

  const [typeCharpente, setTypeCharpente] = useState<TypeCharpente | "">("");
  const [etatCharpente, setEtatCharpente] = useState("");
  const [voligee, setVoligee] = useState(false);

  const [mesureAvantToitM, setMesureAvantToitM] = useState<number | "">("");
  const [avantToitPignon, setAvantToitPignon] = useState(false);

  const [cheminee, setCheminee] = useState(false);
  const [nombreCheminees, setNombreCheminees] = useState<number | "">("");
  const [cheminéeAConserver, setCheminéeAConserver] = useState(true);
  const [abergementARefaire, setAbergementARefaire] = useState(false);

  const [velux, setVelux] = useState(false);
  const [veluxDimension, setVeluxDimension] = useState("");
  const [veluxStoreInterieur, setVeluxStoreInterieur] = useState(false);
  const [veluxStoreExterieur, setVeluxStoreExterieur] = useState(false);
  const [veluxPerche, setVeluxPerche] = useState(false);

  const [zinguerie, setZinguerie] = useState<ZingueriePoints>(ZINGUERIE_VIDE);

  const [natureTravaux, setNatureTravaux] = useState<TypeTravaux[]>([]);
  const [urgenceFuite, setUrgenceFuite] = useState(false);

  const [largeurPortailM, setLargeurPortailM] = useState<number | "">("");
  const [notesAcces, setNotesAcces] = useState("");
  const [notes, setNotes] = useState("");
  const [photos, setPhotos] = useState<Releve["photos"]>([]);

  const [saving, setSaving] = useState(false);
  const [transformant, setTransformant] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (releve) {
      setClientNom(releve.clientNom);
      setTelephone(releve.telephone);
      setClientIdSelectionne(releve.clientId ?? null);
      setAdresse(releve.adresse);
      setDateRdv(releve.dateRdv);
      setNombrePans(releve.nombrePans ?? "");
      setNombreAretiers(releve.nombreAretiers ?? "");
      setLongueurM(releve.longueurM ?? "");
      setLargeurM(releve.largeurM ?? "");
      setTypeCouvertureExistante(releve.typeCouvertureExistante ?? "");
      setModeleTuileExistante(releve.modeleTuileExistante ?? "");
      setTuileExistanteADeposer(releve.tuileExistanteADeposer ?? false);
      setTypeCouverture(releve.typeCouverture ?? "");
      setModeleTuile(releve.modeleTuile ?? "");
      setTypeCharpente(releve.typeCharpente ?? "");
      setEtatCharpente(releve.etatCharpente ?? "");
      setVoligee(releve.voligee ?? false);
      setMesureAvantToitM(releve.mesureAvantToitM ?? "");
      setAvantToitPignon(releve.avantToitPignon ?? false);
      setCheminee(releve.cheminee ?? false);
      setNombreCheminees(releve.nombreCheminees ?? "");
      setCheminéeAConserver(releve.cheminéeAConserver ?? true);
      setAbergementARefaire(releve.abergementARefaire ?? false);
      setVelux(releve.velux ?? false);
      setVeluxDimension(releve.veluxDimension ?? "");
      setVeluxStoreInterieur(releve.veluxStoreInterieur ?? false);
      setVeluxStoreExterieur(releve.veluxStoreExterieur ?? false);
      setVeluxPerche(releve.veluxPerche ?? false);
      setZinguerie(releve.zinguerie ?? ZINGUERIE_VIDE);
      setNatureTravaux(releve.natureTravaux ?? []);
      setUrgenceFuite(releve.urgenceFuite ?? false);
      setLargeurPortailM(releve.largeurPortailM ?? "");
      setNotesAcces(releve.notesAcces ?? "");
      setNotes(releve.notes ?? "");
      setPhotos(releve.photos ?? []);
    } else {
      setClientNom("");
      setTelephone("");
      setClientIdSelectionne(null);
      setAdresse(emptyAdresse);
      setDateRdv(Date.now());
      setNombrePans("");
      setNombreAretiers("");
      setLongueurM("");
      setLargeurM("");
      setTypeCouvertureExistante("");
      setModeleTuileExistante("");
      setTuileExistanteADeposer(false);
      setTypeCouverture("");
      setModeleTuile("");
      setTypeCharpente("");
      setEtatCharpente("");
      setVoligee(false);
      setMesureAvantToitM("");
      setAvantToitPignon(false);
      setCheminee(false);
      setNombreCheminees("");
      setCheminéeAConserver(true);
      setAbergementARefaire(false);
      setVelux(false);
      setVeluxDimension("");
      setVeluxStoreInterieur(false);
      setVeluxStoreExterieur(false);
      setVeluxPerche(false);
      setZinguerie(ZINGUERIE_VIDE);
      setNatureTravaux([]);
      setUrgenceFuite(false);
      setLargeurPortailM("");
      setNotesAcces("");
      setNotes("");
      setPhotos([]);
    }
  }, [releve, open]);

  const clientsFiltres = useMemo(() => {
    if (!clientNom.trim()) return [];
    return clients
      .filter((c) => c.nom.toLowerCase().includes(clientNom.toLowerCase()))
      .slice(0, 5);
  }, [clientNom, clients]);

  function selectionnerClient(c: Client) {
    setClientIdSelectionne(c.id);
    setClientNom(c.nom);
    setTelephone(c.telephone);
    setAdresse(c.adresse);
  }

  function toggleNatureTravaux(v: TypeTravaux) {
    setNatureTravaux((cur) => (cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]));
  }

  async function handlePhotoUpload(files: FileList | null) {
    if (!files || !user || !releve) return;
    setUploadingPhoto(true);
    try {
      let updated = photos;
      for (const file of Array.from(files)) {
        const { url, path } = await uploadPhotoReleve(user.uid, releve.id, file);
        updated = [...updated, { id: crypto.randomUUID(), url, path, createdAt: Date.now() }];
      }
      setPhotos(updated);
      await updateReleve(user.uid, releve.id, { photos: updated });
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleSave() {
    if (!user) return;
    setSaving(true);
    try {
      let finalClientId = clientIdSelectionne;
      if (!finalClientId && clientNom.trim()) {
        finalClientId = await createClient(user.uid, {
          nom: clientNom.trim(),
          telephone,
          adresse,
        });
      }

      const payload = {
        clientId: finalClientId ?? undefined,
        clientNom: clientNom.trim(),
        telephone,
        adresse,
        dateRdv,
        nombrePans: nombrePans || undefined,
        nombreAretiers: nombreAretiers === "" ? undefined : nombreAretiers,
        longueurM: longueurM === "" ? undefined : longueurM,
        largeurM: largeurM === "" ? undefined : largeurM,
        typeCouvertureExistante: typeCouvertureExistante || undefined,
        modeleTuileExistante: modeleTuileExistante || undefined,
        tuileExistanteADeposer,
        typeCouverture: typeCouverture || undefined,
        modeleTuile: modeleTuile || undefined,
        typeCharpente: typeCharpente || undefined,
        etatCharpente: etatCharpente || undefined,
        voligee,
        mesureAvantToitM: mesureAvantToitM === "" ? undefined : mesureAvantToitM,
        avantToitPignon,
        cheminee,
        nombreCheminees: nombreCheminees === "" ? undefined : nombreCheminees,
        cheminéeAConserver,
        abergementARefaire,
        velux,
        veluxDimension: veluxDimension || undefined,
        veluxStoreInterieur,
        veluxStoreExterieur,
        veluxPerche,
        zinguerie,
        natureTravaux,
        urgenceFuite,
        largeurPortailM: largeurPortailM === "" ? undefined : largeurPortailM,
        notesAcces: notesAcces || undefined,
        notes: notes || undefined,
        photos,
      };

      if (isEdit && releve) {
        await updateReleve(user.uid, releve.id, payload);
      } else {
        await createReleve(user.uid, payload);
      }
      onClose();
    } finally {
      setSaving(false);
    }
  }

  async function handleTransformer() {
    if (!user || !releve) return;
    setTransformant(true);
    try {
      const devisId = await transformerReleveEnDevis(user.uid, releve);
      onClose();
      router.push(`/devis-factures?id=${devisId}`);
    } finally {
      setTransformant(false);
    }
  }

  async function handleDelete() {
    if (!user || !releve) return;
    if (!confirm("Supprimer définitivement ce relevé ?")) return;
    await supprimerReleve(user.uid, releve.id);
    onClose();
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/40 animate-fade-in" onClick={onClose} />
      <div className="relative flex h-full w-full max-w-lg animate-slide-in-right flex-col bg-white shadow-2xl dark:bg-ardoise-900">
        <div className="flex items-center justify-between border-b border-ardoise-200 px-5 py-4 dark:border-ardoise-800">
          <h2 className="font-display text-lg font-semibold text-ardoise-900 dark:text-white">
            {isEdit ? "Relevé" : "Nouveau relevé"}
          </h2>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ardoise-400 hover:bg-ardoise-100 dark:hover:bg-ardoise-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          <Section title="Client">
            <Field label="Client existant">
              <select
                value={clientIdSelectionne ?? ""}
                onChange={(e) => {
                  const c = clients.find((cl) => cl.id === e.target.value);
                  if (c) selectionnerClient(c);
                  else {
                    setClientIdSelectionne(null);
                    setClientNom("");
                    setTelephone("");
                  }
                }}
                className={inputClass}
              >
                <option value="">— Sélectionner ou saisir un nouveau client ci-dessous —</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nom} — {c.adresse.ville || "ville non renseignée"}
                  </option>
                ))}
              </select>
            </Field>
            <div className="relative">
              <Field label="Nom du client">
                <input
                  value={clientNom}
                  onChange={(e) => {
                    setClientNom(e.target.value);
                    setClientIdSelectionne(null);
                  }}
                  placeholder="M. et Mme Dupont"
                  className={inputClass}
                />
              </Field>
              {clientsFiltres.length > 0 && !clientIdSelectionne && (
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
            <Field label="Téléphone">
              <input
                value={telephone}
                onChange={(e) => setTelephone(e.target.value)}
                placeholder="06 12 34 56 78"
                className={inputClass}
              />
            </Field>
            <Field label="Date du RDV">
              <input
                type="date"
                value={new Date(dateRdv).toISOString().slice(0, 10)}
                onChange={(e) => setDateRdv(new Date(e.target.value + "T00:00:00").getTime())}
                className={inputClass}
              />
            </Field>
          </Section>

          <Section title="Adresse">
            <Field label="Rue">
              <input
                value={adresse.rue}
                onChange={(e) => setAdresse((a) => ({ ...a, rue: e.target.value }))}
                placeholder="12 rue des Artisans"
                className={inputClass}
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Code postal">
                <input
                  value={adresse.codePostal}
                  onChange={(e) => setAdresse((a) => ({ ...a, codePostal: e.target.value }))}
                  placeholder="33000"
                  className={inputClass}
                />
              </Field>
              <Field label="Ville">
                <input
                  value={adresse.ville}
                  onChange={(e) => setAdresse((a) => ({ ...a, ville: e.target.value }))}
                  placeholder="Bordeaux"
                  className={inputClass}
                />
              </Field>
            </div>
            <Field label="Largeur du portail (m)">
              <input
                type="number"
                min={0}
                step={0.1}
                value={largeurPortailM}
                onChange={(e) =>
                  setLargeurPortailM(e.target.value === "" ? "" : parseFloat(e.target.value))
                }
                className={inputClass}
              />
            </Field>
            <Field label="Accès chantier (livraison fournisseur, stationnement, hauteur...)">
              <textarea
                value={notesAcces}
                onChange={(e) => setNotesAcces(e.target.value)}
                rows={2}
                placeholder="Camion 19T possible, rue étroite, portail à gauche..."
                className={inputClass}
              />
            </Field>
          </Section>

          <Section title="Type de toiture">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Nombre de pans">
                <select
                  value={nombrePans}
                  onChange={(e) => setNombrePans(e.target.value as NombrePans)}
                  className={inputClass}
                >
                  <option value="">—</option>
                  {NOMBRE_PANS_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Nombre d'arêtiers">
                <input
                  type="number"
                  min={0}
                  value={nombreAretiers}
                  onChange={(e) =>
                    setNombreAretiers(e.target.value === "" ? "" : parseInt(e.target.value, 10))
                  }
                  className={inputClass}
                />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Longueur (m)">
                <input
                  type="number"
                  min={0}
                  step={0.1}
                  value={longueurM}
                  onChange={(e) =>
                    setLongueurM(e.target.value === "" ? "" : parseFloat(e.target.value))
                  }
                  className={inputClass}
                />
              </Field>
              <Field label="Largeur (m)">
                <input
                  type="number"
                  min={0}
                  step={0.1}
                  value={largeurM}
                  onChange={(e) =>
                    setLargeurM(e.target.value === "" ? "" : parseFloat(e.target.value))
                  }
                  className={inputClass}
                />
              </Field>
            </div>
          </Section>

          <Section title="Couverture existante">
            <Field label="Type">
              <select
                value={typeCouvertureExistante}
                onChange={(e) => setTypeCouvertureExistante(e.target.value as TypeCouverture)}
                className={inputClass}
              >
                <option value="">—</option>
                {TYPES_COUVERTURE.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </Field>
            {typeCouvertureExistante === "tuile_mecanique" && (
              <Field label="Modèle de tuile existante">
                <input
                  value={modeleTuileExistante}
                  onChange={(e) => setModeleTuileExistante(e.target.value)}
                  placeholder="Marseille H10, Romane..."
                  className={inputClass}
                />
              </Field>
            )}
            <Checkbox
              label="Couverture existante à déposer"
              checked={tuileExistanteADeposer}
              onChange={setTuileExistanteADeposer}
            />
          </Section>

          <Section title="Nouvelle couverture">
            <Field label="Type">
              <select
                value={typeCouverture}
                onChange={(e) => setTypeCouverture(e.target.value as TypeCouverture)}
                className={inputClass}
              >
                <option value="">—</option>
                {TYPES_COUVERTURE.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </Field>
            {typeCouverture === "tuile_mecanique" && (
              <Field label="Modèle de tuile">
                <input
                  value={modeleTuile}
                  onChange={(e) => setModeleTuile(e.target.value)}
                  placeholder="Marseille H10, Romane..."
                  className={inputClass}
                />
              </Field>
            )}
          </Section>

          <Section title="Charpente">
            <Field label="Type">
              <select
                value={typeCharpente}
                onChange={(e) => setTypeCharpente(e.target.value as TypeCharpente)}
                className={inputClass}
              >
                <option value="">—</option>
                {TYPES_CHARPENTE.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="État général">
              <input
                value={etatCharpente}
                onChange={(e) => setEtatCharpente(e.target.value)}
                placeholder="Bon, à reprendre, à refaire..."
                className={inputClass}
              />
            </Field>
            <Checkbox label="Voligée" checked={voligee} onChange={setVoligee} />
          </Section>

          <Section title="Avant-toit">
            <Field label="Mesure du débord (m)">
              <input
                type="number"
                min={0}
                step={0.1}
                value={mesureAvantToitM}
                onChange={(e) =>
                  setMesureAvantToitM(e.target.value === "" ? "" : parseFloat(e.target.value))
                }
                placeholder="0,5"
                className={inputClass}
              />
            </Field>
            <Checkbox label="Avant-toit pignon" checked={avantToitPignon} onChange={setAvantToitPignon} />
          </Section>

          <Section title="Cheminée">
            <Checkbox label="Présence d'une cheminée" checked={cheminee} onChange={setCheminee} />
            {cheminee && (
              <>
                <Field label="Nombre">
                  <input
                    type="number"
                    min={0}
                    value={nombreCheminees}
                    onChange={(e) =>
                      setNombreCheminees(e.target.value === "" ? "" : parseInt(e.target.value, 10))
                    }
                    className={inputClass}
                  />
                </Field>
                <Checkbox
                  label="À conserver (décoché = à déposer)"
                  checked={cheminéeAConserver}
                  onChange={setCheminéeAConserver}
                />
                <Checkbox
                  label="Abergement à refaire"
                  checked={abergementARefaire}
                  onChange={setAbergementARefaire}
                />
              </>
            )}
          </Section>

          <Section title="Velux">
            <Checkbox label="Présence de Velux" checked={velux} onChange={setVelux} />
            {velux && (
              <>
                <Field label="Dimension">
                  <input
                    value={veluxDimension}
                    onChange={(e) => setVeluxDimension(e.target.value)}
                    placeholder="78x140..."
                    className={inputClass}
                  />
                </Field>
                <div className="flex flex-wrap gap-x-4 gap-y-2">
                  <Checkbox
                    label="Store intérieur"
                    checked={veluxStoreInterieur}
                    onChange={setVeluxStoreInterieur}
                  />
                  <Checkbox
                    label="Store extérieur"
                    checked={veluxStoreExterieur}
                    onChange={setVeluxStoreExterieur}
                  />
                  <Checkbox label="Perche" checked={veluxPerche} onChange={setVeluxPerche} />
                </div>
              </>
            )}
          </Section>

          <Section title="Zinguerie">
            <div className="grid grid-cols-2 gap-3">
              {ZINGUERIE_LABELS.map(({ key, label, unite }) => (
                <Field key={key} label={`${label} (${unite === "ml" ? "ml" : "nombre"})`}>
                  <input
                    type="number"
                    min={0}
                    step={unite === "ml" ? 0.1 : 1}
                    value={zinguerie[key] ?? ""}
                    onChange={(e) =>
                      setZinguerie((z) => ({
                        ...z,
                        [key]: e.target.value === "" ? undefined : parseFloat(e.target.value),
                      }))
                    }
                    className={inputClass}
                  />
                </Field>
              ))}
            </div>
          </Section>

          <Section title="Nature des travaux">
            <div className="grid grid-cols-2 gap-x-4 gap-y-2">
              {TYPES_TRAVAUX.map((t) => (
                <Checkbox
                  key={t.value}
                  label={t.label}
                  checked={natureTravaux.includes(t.value)}
                  onChange={() => toggleNatureTravaux(t.value)}
                />
              ))}
            </div>
            <Checkbox
              label="Urgent (fuite active)"
              checked={urgenceFuite}
              onChange={setUrgenceFuite}
            />
          </Section>

          <Section title="Notes">
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Précisions complémentaires..."
              className={inputClass}
            />
          </Section>

          {isEdit && (
            <Section title="Photos">
              <div className="flex flex-wrap gap-2">
                {photos.map((p) => (
                  <a
                    key={p.id}
                    href={p.url}
                    target="_blank"
                    rel="noreferrer"
                    className="h-16 w-16 overflow-hidden rounded-lg border border-ardoise-200 dark:border-ardoise-700"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.url} alt="" className="h-full w-full object-cover" />
                  </a>
                ))}
                <label className="flex h-16 w-16 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-ardoise-300 text-ardoise-400 hover:border-tuile-400 hover:text-tuile-500 dark:border-ardoise-600">
                  {uploadingPhoto ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ImageIcon className="h-4 w-4" />
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => handlePhotoUpload(e.target.files)}
                  />
                </label>
              </div>
            </Section>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-ardoise-200 px-5 py-4 dark:border-ardoise-800">
          {isEdit ? (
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
            {isEdit && releve && releve.statut !== "transforme" && (
              <button
                onClick={handleTransformer}
                disabled={transformant}
                className="flex items-center gap-2 rounded-xl border border-tuile-500 px-4 py-2.5 text-sm font-medium text-tuile-600 transition-colors hover:bg-tuile-50 disabled:opacity-50 dark:text-tuile-400 dark:hover:bg-tuile-500/10"
              >
                {transformant ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ArrowRightCircle className="h-4 w-4" />
                )}
                Transformer en devis
              </button>
            )}
            <button
              onClick={handleSave}
              disabled={saving || !clientNom.trim()}
              className="flex items-center gap-2 rounded-xl bg-tuile-500 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-tuile-600 disabled:opacity-50"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEdit ? "Enregistrer" : "Créer le relevé"}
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

function Checkbox({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className={cn("flex items-center gap-2 text-sm text-ardoise-700 dark:text-ardoise-300")}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 rounded border-ardoise-300 accent-tuile-500"
      />
      {label}
    </label>
  );
}
