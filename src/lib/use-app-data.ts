"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { subscribeChantiers } from "@/lib/chantiers";
import { subscribeClients } from "@/lib/clients";
import { subscribeDocumentsVente } from "@/lib/devis-factures";
import type { Chantier, Client, DocumentVente } from "@/types";

export function useAppData() {
  const { user } = useAuth();
  const [chantiers, setChantiers] = useState<Chantier[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [documents, setDocuments] = useState<DocumentVente[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    let loaded = 0;
    const checkLoaded = () => {
      loaded++;
      if (loaded >= 3) setLoading(false);
    };
    const unsub1 = subscribeChantiers(user.uid, (items) => {
      setChantiers(items);
      checkLoaded();
    });
    const unsub2 = subscribeClients(user.uid, (items) => {
      setClients(items);
      checkLoaded();
    });
    const unsub3 = subscribeDocumentsVente(user.uid, (items) => {
      setDocuments(items);
      checkLoaded();
    });
    return () => {
      unsub1();
      unsub2();
      unsub3();
    };
  }, [user]);

  return { chantiers, clients, documents, loading };
}
