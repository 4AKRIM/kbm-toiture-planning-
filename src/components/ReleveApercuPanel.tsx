"use client";

import { X } from "lucide-react";
import {
  NOMBRE_PANS_OPTIONS,
  TYPES_COUVERTURE,
  TYPES_CHARPENTE,
  TYPES_TRAVAUX,
  type Releve,
  type ZingueriePoints,
} from "@/types";
import { formatDateCourte } from "@/lib/utils";

interface Props {
  open: boolean;
  onClose: () => void;
  releve: Releve | null;
}

const ZINGUERIE_LABELS: { key: keyof ZingueriePoints; label: string; unite: string }[] = [
  { key: "noueNombre", label: "Noue", unite: "" },
  { key: "cheneauMl", label: "Chéneau", unite: "ml" },
  { key: "entourageZincMl", label: "Entourage zinc", unite: "ml" },
  { key: "gouttiereMl", label: "Gouttière", unite: "ml" },
  { key: "descenteNombre", label: "Descente", unite: "" },
  { key: "entourageVeluxNombre", label: "Entourage Velux", unite: "" },
  { key: "raccordNombre", label: "Raccord", unite: "" },
];

function labelDe<T extends string>(options: { value: T; label: string }[], value?: T) {
  return options.find((o) => o.value === value)?.label;
}

export function ReleveApercuPanel({ open, onClose, releve }: Props) {
  if (!open) return null;

  return (
    <div className="fixed inset-y-0 left-0 z-[55] flex w-full max-w-sm animate-slide-in-left flex-col border-r border-ardoise-200 bg-white shadow-2xl dark:border-ardoise-800 dark:bg-ardoise-900">
      <div className="flex items-center justify-between border-b border-ardoise-200 px-5 py-4 dark:border-ardoise-800">
        <h2 className="font-display text-lg font-semibold text-ardoise-900 dark:text-white">
          Relevé
        </h2>
        <button
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-ardoise-400 hover:bg-ardoise-100 dark:hover:bg-ardoise-800"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-5 text-sm">
        {!releve ? (
          <p className="text-ardoise-400">Chargement...</p>
        ) : (
          <div className="space-y-5">
            <Bloc titre="RDV">
              <Ligne label="Date">{formatDateCourte(releve.dateRdv)}</Ligne>
              {releve.largeurPortailM !== undefined && (
                <Ligne label="Largeur portail">{releve.largeurPortailM} m</Ligne>
              )}
              {releve.notesAcces && <Ligne label="Accès">{releve.notesAcces}</Ligne>}
            </Bloc>

            {(releve.nombrePans || releve.nombreAretiers !== undefined || releve.longueurM || releve.largeurM) && (
              <Bloc titre="Type de toiture">
                {releve.nombrePans && (
                  <Ligne label="Pans">{labelDe(NOMBRE_PANS_OPTIONS, releve.nombrePans)}</Ligne>
                )}
                {releve.nombreAretiers !== undefined && (
                  <Ligne label="Arêtiers">{releve.nombreAretiers}</Ligne>
                )}
                {(releve.longueurM || releve.largeurM) && (
                  <Ligne label="Dimensions">
                    {releve.longueurM ?? "?"} x {releve.largeurM ?? "?"} m
                  </Ligne>
                )}
              </Bloc>
            )}

            {(releve.typeCouvertureExistante || releve.tuileExistanteADeposer) && (
              <Bloc titre="Couverture existante">
                {releve.typeCouvertureExistante && (
                  <Ligne label="Type">{labelDe(TYPES_COUVERTURE, releve.typeCouvertureExistante)}</Ligne>
                )}
                {releve.modeleTuileExistante && (
                  <Ligne label="Modèle">{releve.modeleTuileExistante}</Ligne>
                )}
                {releve.tuileExistanteADeposer && (
                  <p className="font-medium text-danger-500">À déposer</p>
                )}
              </Bloc>
            )}

            {releve.typeCouverture && (
              <Bloc titre="Nouvelle couverture">
                <Ligne label="Type">{labelDe(TYPES_COUVERTURE, releve.typeCouverture)}</Ligne>
                {releve.modeleTuile && <Ligne label="Modèle">{releve.modeleTuile}</Ligne>}
              </Bloc>
            )}

            {(releve.typeCharpente || releve.etatCharpente || releve.voligee) && (
              <Bloc titre="Charpente">
                {releve.typeCharpente && (
                  <Ligne label="Type">{labelDe(TYPES_CHARPENTE, releve.typeCharpente)}</Ligne>
                )}
                {releve.etatCharpente && <Ligne label="État">{releve.etatCharpente}</Ligne>}
                <Ligne label="Voligée">{releve.voligee ? "Oui" : "Non"}</Ligne>
              </Bloc>
            )}

            {(releve.mesureAvantToitM !== undefined || releve.avantToitPignon) && (
              <Bloc titre="Avant-toit">
                {releve.mesureAvantToitM !== undefined && (
                  <Ligne label="Débord">{releve.mesureAvantToitM} m</Ligne>
                )}
                <Ligne label="Pignon">{releve.avantToitPignon ? "Oui" : "Non"}</Ligne>
              </Bloc>
            )}

            {releve.cheminee && (
              <Bloc titre="Cheminée">
                {releve.nombreCheminees !== undefined && (
                  <Ligne label="Nombre">{releve.nombreCheminees}</Ligne>
                )}
                <Ligne label="À conserver">{releve.cheminéeAConserver ? "Oui" : "Non"}</Ligne>
                <Ligne label="Abergement à refaire">
                  {releve.abergementARefaire ? "Oui" : "Non"}
                </Ligne>
              </Bloc>
            )}

            {releve.velux && (
              <Bloc titre="Velux">
                {releve.veluxDimension && <Ligne label="Dimension">{releve.veluxDimension}</Ligne>}
                {(releve.veluxStoreInterieur || releve.veluxStoreExterieur || releve.veluxPerche) && (
                  <Ligne label="Accessoires">
                    {[
                      releve.veluxStoreInterieur && "store int.",
                      releve.veluxStoreExterieur && "store ext.",
                      releve.veluxPerche && "perche",
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </Ligne>
                )}
              </Bloc>
            )}

            {releve.zinguerie && ZINGUERIE_LABELS.some(({ key }) => releve.zinguerie?.[key]) && (
              <Bloc titre="Zinguerie">
                {ZINGUERIE_LABELS.filter(({ key }) => releve.zinguerie?.[key]).map(
                  ({ key, label, unite }) => (
                    <Ligne key={key} label={label}>
                      {releve.zinguerie?.[key]}
                      {unite}
                    </Ligne>
                  )
                )}
              </Bloc>
            )}

            {((releve.natureTravaux && releve.natureTravaux.length > 0) || releve.urgenceFuite) && (
              <Bloc titre="Nature des travaux">
                {releve.natureTravaux && releve.natureTravaux.length > 0 && (
                  <Ligne label="Travaux">
                    {releve.natureTravaux
                      .map((t) => TYPES_TRAVAUX.find((o) => o.value === t)?.label)
                      .join(", ")}
                  </Ligne>
                )}
                {releve.urgenceFuite && (
                  <p className="font-medium text-danger-500">Urgent — fuite active</p>
                )}
              </Bloc>
            )}

            {releve.notes && (
              <Bloc titre="Notes">
                <p className="whitespace-pre-wrap text-ardoise-600 dark:text-ardoise-300">
                  {releve.notes}
                </p>
              </Bloc>
            )}

            {releve.photos.length > 0 && (
              <Bloc titre="Photos">
                <div className="flex flex-wrap gap-2">
                  {releve.photos.map((p) => (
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
                </div>
              </Bloc>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Bloc({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-ardoise-400">
        {titre}
      </h3>
      <div className="space-y-1">{children}</div>
    </div>
  );
}

function Ligne({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <p className="flex justify-between gap-3 text-ardoise-700 dark:text-ardoise-200">
      <span className="text-ardoise-400">{label}</span>
      <span className="text-right font-medium">{children}</span>
    </p>
  );
}
