import React from "react";
import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="border-t border-stone-200 bg-stone-50 mt-24">
      <div className="max-w-7xl mx-auto px-6 lg:px-10 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div className="md:col-span-2">
          <div className="font-heading text-2xl font-semibold text-stone-950">ELLIA</div>
          <p className="mt-3 text-stone-600 max-w-md">
            Coaching IA + validation humaine OKANI. Préparez vos entretiens, soutenances et présentations
            avec un programme structuré sur 28 jours.
          </p>
          <p className="mt-6 small-caps">Made for francophone Africa</p>
        </div>
        <div>
          <p className="small-caps mb-3">Plateforme</p>
          <ul className="space-y-2 text-stone-600">
            <li><Link to="/diagnostic" className="hover:text-brand-700">Diagnostic</Link></li>
            <li><Link to="/modules" className="hover:text-brand-700">Modules</Link></li>
            <li><Link to="/tests" className="hover:text-brand-700">Tests grandeur nature</Link></li>
            <li><Link to="/tarifs" className="hover:text-brand-700">Tarifs</Link></li>
          </ul>
        </div>
        <div>
          <p className="small-caps mb-3">Compte</p>
          <ul className="space-y-2 text-stone-600">
            <li><Link to="/connexion" className="hover:text-brand-700">Connexion WhatsApp</Link></li>
            <li><Link to="/espace" className="hover:text-brand-700">Mon espace</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-stone-200 py-5 text-center text-xs text-stone-500">
        © {new Date().getFullYear()} ELLIA — Tous droits réservés. Partenaire OKANI.
      </div>
    </footer>
  );
}
