import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import PublicHeader from "@/components/PublicHeader";
import Footer from "@/components/Footer";
import { api, fmtFCFA } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Briefcase, GraduationCap, Presentation, ScrollText, ArrowRight, CheckCircle2 } from "lucide-react";

const ICONS = {
  entretien: Briefcase,
  soutenance: GraduationCap,
  presentation: Presentation,
  jury: ScrollText,
};

export default function Tests() {
  const [tests, setTests] = useState([]);
  const { user } = useAuth();
  const nav = useNavigate();
  const owned = user?.purchased_tests || [];

  useEffect(() => {
    api.get("/tests").then((r) => setTests(r.data.tests || []));
  }, []);

  return (
    <div className="min-h-screen bg-stone-50 grain">
      <PublicHeader />
      <section className="max-w-7xl mx-auto px-6 lg:px-10 py-16 lg:py-20">
        <p className="small-caps text-brand-700">Sous pression. Comme en vrai.</p>
        <h1 className="font-heading text-4xl lg:text-6xl font-semibold tracking-tighter mt-3">Tests grandeur nature</h1>
        <p className="mt-4 text-stone-600 text-lg max-w-2xl">
          Une simulation IA qui pose les vraies questions. Vous parlez. Vous êtes noté·e. Vous repartez avec un rapport pro.
        </p>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-5">
          {tests.map((t) => {
            const Icon = ICONS[t.type] || Briefcase;
            const isOwned = owned.includes(t.id);
            return (
              <Card key={t.id} className="p-7 border-stone-200 hover:border-stone-900 transition-colors group" data-testid={`test-card-${t.type}`}>
                <div className="flex items-start justify-between">
                  <div className="w-12 h-12 rounded-lg bg-stone-950 text-stone-50 flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  {isOwned && <span className="inline-flex items-center gap-1 text-xs text-forest-700"><CheckCircle2 className="w-3 h-3" /> Acheté</span>}
                </div>
                <h3 className="font-heading text-2xl font-semibold mt-6">{t.title}</h3>
                <p className="text-sm text-stone-600 mt-2 leading-relaxed">{t.description}</p>
                <div className="mt-6 pt-4 border-t border-stone-100 flex items-center justify-between">
                  <div>
                    <span className="small-caps">Tarif</span>
                    <p className="font-heading text-xl font-semibold mt-0.5">{fmtFCFA(t.price_fcfa)}</p>
                  </div>
                  <Button
                    onClick={() => nav(`/tests/${t.id}`)}
                    className="bg-stone-950 hover:bg-stone-800 text-white"
                    data-testid={`test-go-${t.type}`}
                  >
                    Voir <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-0.5 transition-transform" />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      </section>
      <Footer />
    </div>
  );
}
