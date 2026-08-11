"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  CalendarDays,
  FileText,
  Wrench,
  Package,
  Users,
  Map,
  Settings,
  LogOut,
  ClipboardList,
  Calculator,
  ExternalLink,
  Receipt,
  FileSpreadsheet,
  ChevronDown,
  Truck,
  PackagePlus,
  Euro,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";

type LienNav = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  externe?: boolean;
};

const NAV_HAUT: LienNav[] = [
  { href: "/dashboard", label: "Tableau de bord", icon: LayoutDashboard },
  { href: "/planning", label: "Planning", icon: CalendarDays },
  { href: "/releves", label: "Relevés", icon: ClipboardList },
];

const NAV_BAS: LienNav[] = [
  { href: "/carte", label: "Carte", icon: Map },
  { href: "/parametres", label: "Paramètres", icon: Settings },
];

const FACTURATION_LIENS: LienNav[] = [
  { href: "/devis-factures", label: "Devis & Factures", icon: FileText },
  { href: "/clients", label: "Clients", icon: Users },
  { href: "/ouvrages", label: "Mes ouvrages", icon: Wrench },
  { href: "https://apps.tiime.fr", label: "Tiime", icon: Calculator, externe: true },
  { href: "https://invoicehome.com", label: "Invoice Home", icon: FileSpreadsheet, externe: true },
];

const FOURNISSEUR_LIENS: LienNav[] = [
  { href: "/catalogue", label: "Catalogue Prix", icon: Package },
  { href: "/materiaux", label: "Demandes matériaux", icon: PackagePlus },
  { href: "/devis-materiaux", label: "Devis matériaux", icon: Euro },
];

function estActif(pathname: string | null, href: string) {
  return pathname === href || !!pathname?.startsWith(href + "/");
}

function NavLink({
  href,
  label,
  icon: Icon,
  active,
  onNavigate,
}: {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  active: boolean;
  onNavigate?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      className={cn(
        "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
        active
          ? "bg-ardoise-800/80 text-white"
          : "text-ardoise-400 hover:bg-ardoise-800/50 hover:text-ardoise-100"
      )}
    >
      <span
        className={cn(
          "absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-full bg-tuile-500 transition-opacity",
          active ? "opacity-100" : "opacity-0"
        )}
      />
      <Icon
        className={cn(
          "h-[18px] w-[18px] transition-colors",
          active ? "text-tuile-400" : "text-ardoise-500 group-hover:text-ardoise-300"
        )}
        strokeWidth={2}
      />
      {label}
    </Link>
  );
}

function NavExterneLink({ href, label, icon: Icon }: LienNav) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-ardoise-400 transition-all hover:bg-ardoise-800/50 hover:text-ardoise-100"
    >
      <Icon
        className="h-[18px] w-[18px] text-ardoise-500 transition-colors group-hover:text-ardoise-300"
        strokeWidth={2}
      />
      {label}
      <ExternalLink className="ml-auto h-3.5 w-3.5 text-ardoise-600" />
    </a>
  );
}

function NavGroup({
  label,
  icon: Icon,
  liens,
  pathname,
  onNavigate,
}: {
  label: string;
  icon: typeof LayoutDashboard;
  liens: LienNav[];
  pathname: string | null;
  onNavigate?: () => void;
}) {
  const active = liens.some((l) => !l.externe && estActif(pathname, l.href));
  const [ouvert, setOuvert] = useState(active);

  useEffect(() => {
    if (active) setOuvert(true);
  }, [active]);

  return (
    <div>
      <button
        onClick={() => setOuvert((v) => !v)}
        className={cn(
          "group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
          active
            ? "bg-ardoise-800/80 text-white"
            : "text-ardoise-400 hover:bg-ardoise-800/50 hover:text-ardoise-100"
        )}
      >
        <span
          className={cn(
            "absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-full bg-tuile-500 transition-opacity",
            active ? "opacity-100" : "opacity-0"
          )}
        />
        <Icon
          className={cn(
            "h-[18px] w-[18px] transition-colors",
            active ? "text-tuile-400" : "text-ardoise-500 group-hover:text-ardoise-300"
          )}
          strokeWidth={2}
        />
        {label}
        <ChevronDown
          className={cn(
            "ml-auto h-4 w-4 text-ardoise-500 transition-transform",
            ouvert && "rotate-180"
          )}
        />
      </button>

      {ouvert && (
        <div className="mt-0.5 space-y-0.5 border-l border-ardoise-800 pl-3">
          {liens.map((l) =>
            l.externe ? (
              <NavExterneLink key={l.href} {...l} />
            ) : (
              <NavLink
                key={l.href}
                href={l.href}
                label={l.label}
                icon={l.icon}
                active={estActif(pathname, l.href)}
                onNavigate={onNavigate}
              />
            )
          )}
        </div>
      )}
    </div>
  );
}

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { logout } = useAuth();

  return (
    <div className="flex h-full flex-col bg-ardoise-950">
      <div className="px-5 py-6">
        <div className="min-w-0">
          <p className="truncate font-display text-lg font-bold leading-tight">
            <span className="text-white">KBM</span>
            <span className="text-tuile-500">Toiture</span>
          </p>
          <p className="mt-0.5 text-[11px] font-medium uppercase tracking-wider text-ardoise-500">
            Gestion
          </p>
        </div>
      </div>

      <nav className="flex-1 space-y-0.5 px-3 py-2">
        {NAV_HAUT.map(({ href, label, icon }) => (
          <NavLink
            key={href}
            href={href}
            label={label}
            icon={icon}
            active={estActif(pathname, href)}
            onNavigate={onNavigate}
          />
        ))}

        <NavGroup
          label="Facturation"
          icon={Receipt}
          liens={FACTURATION_LIENS}
          pathname={pathname}
          onNavigate={onNavigate}
        />

        <NavGroup
          label="Fournisseur"
          icon={Truck}
          liens={FOURNISSEUR_LIENS}
          pathname={pathname}
          onNavigate={onNavigate}
        />

        {NAV_BAS.map(({ href, label, icon }) => (
          <NavLink
            key={href}
            href={href}
            label={label}
            icon={icon}
            active={estActif(pathname, href)}
            onNavigate={onNavigate}
          />
        ))}
      </nav>

      <div className="border-t border-ardoise-800/70 p-3">
        <button
          onClick={() => logout()}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-ardoise-500 transition-colors hover:bg-ardoise-800/50 hover:text-ardoise-100"
        >
          <LogOut className="h-[18px] w-[18px]" />
          Déconnexion
        </button>
      </div>
    </div>
  );
}
