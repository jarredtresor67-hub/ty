import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { Menu, X, ArrowUpRight } from "lucide-react";
import { useState } from "react";

const NAV = [
  { to: "/", label: "Accueil" },
  { to: "/diagnostic", label: "Diagnostic" },
  { to: "/modules", label: "Modules" },
  { to: "/tests", label: "Tests grandeur nature" },
  { to: "/tarifs", label: "Tarifs" },
];

export default function PublicHeader() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-6 lg:px-10 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group" data-testid="brand-link">
          <span className="inline-block w-7 h-7 rounded-md bg-stone-950 relative overflow-hidden">
            <span className="absolute inset-0 flex items-end justify-center gap-0.5 pb-1">
              <i className="block w-0.5 h-1.5 bg-[#F59E0B]" />
              <i className="block w-0.5 h-3 bg-[#C2410C]" />
              <i className="block w-0.5 h-2 bg-white" />
              <i className="block w-0.5 h-3.5 bg-[#C2410C]" />
              <i className="block w-0.5 h-2 bg-[#F59E0B]" />
            </span>
          </span>
          <span className="font-heading font-semibold tracking-tight text-lg text-stone-950">ELLIA</span>
          <span className="hidden sm:inline small-caps ml-2 text-stone-400">× OKANI</span>
        </Link>
        <nav className="hidden lg:flex items-center gap-1">
          {NAV.map((n) => {
            const active = loc.pathname === n.to;
            return (
              <Link
                key={n.to}
                to={n.to}
                data-testid={`nav-${n.to.replace("/", "") || "home"}`}
                className={`px-3 py-2 text-sm font-medium transition-colors ${
                  active ? "text-stone-950" : "text-stone-600 hover:text-stone-950"
                }`}
              >
                {n.label}
                {active && <span className="block h-0.5 bg-brand mt-1 rounded-full" />}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-2">
          {user ? (
            <>
              <Button
                variant="ghost"
                onClick={() => nav("/espace")}
                className="hidden sm:inline-flex"
                data-testid="header-dashboard-btn"
              >
                Mon espace
              </Button>
              {user.role === "admin" && (
                <Button
                  variant="outline"
                  onClick={() => nav("/admin")}
                  className="hidden sm:inline-flex"
                  data-testid="header-admin-btn"
                >
                  Admin
                </Button>
              )}
              <Button
                variant="outline"
                onClick={() => { logout(); nav("/"); }}
                data-testid="header-logout-btn"
              >
                Déconnexion
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="ghost"
                onClick={() => nav("/connexion")}
                data-testid="header-login-btn"
              >
                Connexion
              </Button>
              <Button
                onClick={() => nav("/connexion")}
                className="bg-brand-700 hover:bg-brand-800 text-white"
                data-testid="header-signup-btn"
              >
                Commencer <ArrowUpRight className="w-4 h-4 ml-1" />
              </Button>
            </>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setOpen(!open)}
            data-testid="mobile-menu-btn"
          >
            {open ? <X /> : <Menu />}
          </Button>
        </div>
      </div>
      {open && (
        <div className="lg:hidden border-t border-stone-200 bg-white">
          <div className="max-w-7xl mx-auto px-6 py-3 flex flex-col">
            {NAV.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                onClick={() => setOpen(false)}
                className="py-3 text-stone-700 hover:text-brand-700"
                data-testid={`mobile-nav-${n.to.replace("/", "") || "home"}`}
              >
                {n.label}
              </Link>
            ))}
            {user && (
              <Link to="/espace" className="py-3 text-stone-700" onClick={() => setOpen(false)} data-testid="mobile-nav-espace">
                Mon espace
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
