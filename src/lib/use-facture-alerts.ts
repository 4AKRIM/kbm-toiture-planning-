"use client";

import { useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
import { createNotification } from "@/lib/notifications";
import { updateDocumentVente } from "@/lib/devis-factures";
import type { DocumentVente } from "@/types";

const JOUR_MS = 24 * 60 * 60 * 1000;
const RAPPEL_TOUS_LES_JOURS = 7;

/**
 * Détecte les factures envoyées dont la date d'échéance est dépassée : passe
 * automatiquement leur statut à "impayée" et crée une notification. Tant que
 * la facture reste impayée, une relance est renvoyée tous les 7 jours.
 *
 * Le statut est corrigé à chaque vérification (pas de verrou "une fois par
 * jour" ici : sinon une facture qui devient impayée après le premier
 * chargement du jour ne serait plus jamais détectée avant le lendemain).
 * Seule la création de notification est dédupliquée, par facture et par
 * semaine de retard, pour ne pas spammer à chaque rechargement.
 */
export function useFactureAlerts(documents: DocumentVente[]) {
  const { user } = useAuth();

  useEffect(() => {
    if (!user || documents.length === 0) return;

    const now = Date.now();

    (async () => {
      for (const d of documents) {
        if (d.type !== "facture" || !d.dateEcheance) continue;
        if (d.statut !== "envoyee" && d.statut !== "impayee") continue;
        if (d.dateEcheance > now) continue;

        if (d.statut === "envoyee") {
          await updateDocumentVente(user.uid, d.id, { statut: "impayee" });
        }

        const joursRetard = Math.floor((now - d.dateEcheance) / JOUR_MS);
        const semaineRetard = Math.floor(joursRetard / RAPPEL_TOUS_LES_JOURS);
        const notifKey = `kbm-alerte-facture-${user.uid}-${d.id}-${semaineRetard}`;
        if (localStorage.getItem(notifKey)) continue;

        const suffixe =
          joursRetard === 0
            ? "vient d'arriver à échéance"
            : `est en retard de ${joursRetard} jour${joursRetard > 1 ? "s" : ""}`;

        await createNotification(
          user.uid,
          "facture_echue",
          "Facture impayée",
          `${d.numero} — ${d.clientNom} ${suffixe}`,
          { documentId: d.id }
        );
        localStorage.setItem(notifKey, "1");
      }
    })();
  }, [user, documents]);
}
