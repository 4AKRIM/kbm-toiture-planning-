"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase";

/**
 * Identifiant de l'espace de travail partagé de l'équipe — toutes les données
 * (chantiers, clients, devis...) vivent sous ce même chemin Firestore/Storage,
 * quel que soit le compte réellement connecté. Ça permet à plusieurs comptes
 * (plusieurs membres de l'équipe) de voir et modifier les mêmes données en
 * temps réel, sans cloisonnement par utilisateur.
 *
 * On réutilise le tout premier UID du projet (celui qui contenait déjà toutes
 * les données) plutôt que d'en inventer un nouveau, pour ne rien migrer.
 */
export const EQUIPE_ID = "bIUnY75C2pQqUJMXoKxXxhG9y7r1";

interface AuthContextValue {
  user: (User & { uid: string }) | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<(User & { uid: string }) | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(getFirebaseAuth(), (u) => {
      // Toute personne authentifiée sur ce projet Firebase partage le même
      // espace de données : on force le uid utilisé pour les chemins
      // Firestore/Storage vers l'identifiant d'équipe commun.
      setUser(u ? ({ ...u, uid: EQUIPE_ID } as User & { uid: string }) : null);
      setLoading(false);
    });
    return unsub;
  }, []);

  const login = async (email: string, password: string) => {
    await signInWithEmailAndPassword(getFirebaseAuth(), email, password);
  };

  const logout = async () => {
    await signOut(getFirebaseAuth());
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth doit être utilisé dans AuthProvider");
  return ctx;
}
