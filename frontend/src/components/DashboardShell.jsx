import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { LayoutDashboard, BookOpen, ClipboardCheck, CreditCard, Shield, LogOut, User } from "lucide-react";

const ITEMS = [
  { to: "/espace", label: "Tableau de bord", icon: LayoutDashboard, testid: "side-dashboard" },
  { to: "/modules", label: "Modules", icon: BookOpen, testid: "side-modules" },
  { to: "/tests", label: "Tests", icon: ClipboardCheck, testid: "side-tests" },
  { to: "/tarifs", label: "Tarifs", icon: CreditCard, testid: "side-pricing" },
];

export default function DashboardShell({ children, title, subtitle }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  return (
    <div className="min-h-screen bg-stone-50">
      <aside className="hidden lg:flex fixed left-0 top-0 bottom-0 w-64 bg-white border-r border-stone-200 flex-col">
        <div className="p-6 border-b border-stone-200">
          <NavLink to="/" className="flex items-center gap-2" data-testid="side-brand">
            <span className="inline-block w-7 h-7 rounded-md bg-stone-950 relative overflow-hidden">
              <span className="absolute inset-0 flex items-end justify-center gap-0.5 pb-1">
                <i className="block w-0.5 h-1.5 bg-[#F59E0B]" />
                <i className="block w-0.5 h-3 bg-[#C2410C]" />
                <i className="block w-0.5 h-2 bg-white" />
                <i className="block w-0.5 h-3.5 bg-[#C2410C]" />
                <i className="block w-0.5 h-2 bg-[#F59E0B]" />
              </span>
            </span>
            <span className="font-heading text-lg font-semibold">ELLIA</span>
          </NavLink>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {ITEMS.map((i) => (
            <NavLink
              key={i.to}
              to={i.to}
              data-testid={i.testid}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                  isActive ? "bg-stone-950 text-white" : "text-stone-700 hover:bg-stone-100"
                }`
              }
            >
              <i.icon className="w-4 h-4" />
              {i.label}
            </NavLink>
          ))}
          {user?.role === "admin" && (
            <NavLink
              to="/admin"
              data-testid="side-admin"
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                  isActive ? "bg-brand-700 text-white" : "text-brand-700 hover:bg-brand-50"
                }`
              }
            >
              <Shield className="w-4 h-4" />
              Administration
            </NavLink>
          )}
        </nav>
        <div className="p-4 border-t border-stone-200">
          <div className="flex items-center gap-3 p-2">
            <div className="w-9 h-9 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center">
              <User className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium truncate">{user?.name || "Utilisateur"}</div>
              <div className="text-xs text-stone-500 truncate">{user?.phone_whatsapp}</div>
            </div>
            <button
              onClick={() => { logout(); nav("/"); }}
              className="p-2 text-stone-500 hover:text-stone-900"
              data-testid="side-logout"
              aria-label="Déconnexion"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
      <main className="lg:pl-64">
        <div className="max-w-6xl mx-auto px-6 lg:px-10 py-8 lg:py-12">
          {(title || subtitle) && (
            <div className="mb-8 lg:mb-10">
              {subtitle && <p className="small-caps text-brand-700">{subtitle}</p>}
              {title && <h1 className="font-heading text-3xl lg:text-4xl font-semibold tracking-tight mt-2">{title}</h1>}
            </div>
          )}
          {children}
        </div>
      </main>
    </div>
  );
}
