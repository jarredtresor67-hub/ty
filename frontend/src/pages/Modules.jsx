import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import PublicHeader from "@/components/PublicHeader";
import Footer from "@/components/Footer";
import { api, fmtFCFA } from "@/lib/api";
import { ArrowRight, Lock, CheckCircle2 } from "lucide-react";
import { useAuth } from "@/lib/auth";

export default function Modules() {
  const [modules, setModules] = useState([]);
  const { user } = useAuth();
  useEffect(() => {
    api.get("/modules").then((r) => setModules(r.data.modules || []));
  }, []);
  const purchased = user?.purchased_modules || [];
  const recId = user?.recommended_module_id;

  return (
    <div className="min-h-screen bg-stone-50 grain">
      <PublicHeader />
      <section className="max-w-7xl mx-auto px-6 lg:px-10 py-16 lg:py-20">
        <p className="small-caps text-brand-700">8 modules · 28 jours chacun</p>
        <h1 className="font-heading text-4xl lg:text-6xl font-semibold tracking-tighter mt-3">Modules d'apprentissage</h1>
        <p className="mt-4 text-stone-600 text-lg max-w-2xl">
          Chaque module est un parcours guidé de 28 jours, structuré en exercices quotidiens de 25 minutes.
          Évaluation intermédiaire à J14, validation finale à J28.
        </p>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {modules.map((m) => {
            const isOwned = purchased.includes(m.id);
            const isRec = m.id === recId;
            return (
              <Link
                key={m.id}
                to={`/modules/${m.id}`}
                className="group relative p-6 bg-white border border-stone-200 rounded-xl hover:-translate-y-1 hover:shadow-xl hover:border-stone-900 transition-all"
                data-testid={`module-card-${m.number}`}
              >
                {isRec && !isOwned && (
                  <span className="absolute -top-2 right-4 bg-brand-700 text-white text-xs font-semibold px-2 py-0.5 rounded-full">
                    Recommandé
                  </span>
                )}
                <div className="flex items-center justify-between">
                  <span className="font-heading text-3xl font-semibold text-stone-300 group-hover:text-stone-900 transition-colors">
                    {String(m.number).padStart(2, "0")}
                  </span>
                  {isOwned ? (
                    <CheckCircle2 className="w-5 h-5 text-forest-700" />
                  ) : (
                    <Lock className="w-4 h-4 text-stone-400" />
                  )}
                </div>
                <div className="mt-12">
                  <span
                    className="inline-block px-2 py-0.5 text-xs font-medium rounded mb-2"
                    style={{ background: `${m.color}15`, color: m.color }}
                  >
                    {m.theme}
                  </span>
                  <h3 className="font-heading text-lg font-medium text-stone-950 leading-snug">{m.title}</h3>
                  <p className="text-sm text-stone-500 mt-2 line-clamp-3 leading-relaxed">{m.description}</p>
                </div>
                <div className="mt-6 pt-4 border-t border-stone-100 flex items-center justify-between">
                  <span className="text-sm font-medium">{fmtFCFA(m.price_fcfa)}</span>
                  <ArrowRight className="w-4 h-4 text-stone-400 group-hover:text-brand-700 group-hover:translate-x-1 transition-all" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>
      <Footer />
    </div>
  );
}
