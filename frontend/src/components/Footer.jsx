import React from "react";
import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="bg-ink-900 text-stone-300 mt-24 relative overflow-hidden">
      <div className="absolute inset-0 bg-aurora opacity-30 pointer-events-none" />
      <div className="max-w-7xl mx-auto px-6 lg:px-10 py-16 grid grid-cols-1 md:grid-cols-4 gap-10 relative z-10">
        <div className="md:col-span-2">
          <div className="font-heading text-3xl font-semibold text-white">ELLIA</div>
          <p className="mt-3 text-stone-400 max-w-md leading-relaxed">
            Coaching IA + validation humaine OKANI. La méthode premium pour préparer
            les entretiens, soutenances et présentations qui comptent.
          </p>
          <p className="mt-6 small-caps text-gold-400">Made for francophone Africa</p>
        </div>
        <div>
          <p className="small-caps text-gold-400 mb-3">Parcours</p>
          <ul className="space-y-2 text-stone-400 text-sm">
            <li><Link to="/parcours/diagnostic" className="hover:text-gold-300">Diagnostic IA</Link></li>
            <li><Link to="/parcours/test" className="hover:text-gold-300">Test grandeur nature</Link></li>
          </ul>
        </div>
        <div>
          <p className="small-caps text-gold-400 mb-3">Compte</p>
          <ul className="space-y-2 text-stone-400 text-sm">
            <li><Link to="/connexion" className="hover:text-gold-300">Connexion WhatsApp</Link></li>
            <li><Link to="/espace" className="hover:text-gold-300">Mon espace</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-stone-500 relative z-10">
        © {new Date().getFullYear()} ELLIA — Tous droits réservés. Partenaire OKANI.
      </div>
    </footer>
  );
}
