import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import PublicHeader from "@/components/PublicHeader";
import Footer from "@/components/Footer";
import { api, fmtFCFA } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Star } from "lucide-react";

export default function Pricing() {
  const [plans, setPlans] = useState([]);
  const nav = useNavigate();
  useEffect(() => {
    api.get("/pricing").then((r) => setPlans(r.data.plans || []));
  }, []);

  return (
    <div className="min-h-screen bg-stone-50 grain">
      <PublicHeader />
      <section className="max-w-7xl mx-auto px-6 lg:px-10 py-16 lg:py-24">
        <p className="small-caps text-brand-700">Tarifs en FCFA · Mobile Money accepté</p>
        <h1 className="font-heading text-4xl lg:text-6xl font-semibold tracking-tighter mt-3">
          Investissez dans votre voix.
        </h1>
        <p className="mt-4 text-stone-600 text-lg max-w-2xl">
          Du diagnostic gratuit au parcours premium OKANI avec coaching humain — choisissez votre niveau d'engagement.
        </p>

        <div className="mt-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {plans.map((p) => {
            const highlighted = p.highlight;
            return (
              <Card
                key={p.id}
                className={`relative p-6 ${highlighted ? "border-2 border-brand-700 shadow-xl lg:scale-105" : "border-stone-200"}`}
                data-testid={`plan-${p.type}`}
              >
                {highlighted && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-brand-700 text-white text-xs font-semibold px-3 py-1 rounded-full flex items-center gap-1">
                    <Star className="w-3 h-3" /> Recommandé
                  </span>
                )}
                <p className="small-caps">{p.name}</p>
                <p className="font-heading text-3xl font-semibold mt-3">
                  {p.price_fcfa === 0 ? "Gratuit" : fmtFCFA(p.price_fcfa)}
                </p>
                <ul className="mt-5 space-y-2.5 min-h-[160px]">
                  {(p.features || []).map((f, i) => (
                    <li key={i} className="flex gap-2 text-sm text-stone-700">
                      <CheckCircle2 className="w-4 h-4 text-forest-700 shrink-0 mt-0.5" /> {f}
                    </li>
                  ))}
                </ul>
                <Button
                  className={`mt-6 w-full ${highlighted ? "bg-brand-700 hover:bg-brand-800 text-white" : "bg-stone-950 hover:bg-stone-800 text-white"}`}
                  onClick={() => nav(p.type === "diagnostic" ? "/diagnostic" : "/modules")}
                  data-testid={`plan-cta-${p.type}`}
                >
                  {p.cta || "Choisir"}
                </Button>
              </Card>
            );
          })}
        </div>

        <Card className="mt-16 p-10 bg-stone-950 text-stone-50 border-stone-950 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <p className="small-caps text-brand-500">FAQ · Paiement</p>
            <p className="font-heading text-xl mt-2">Quels moyens de paiement ?</p>
            <p className="text-stone-400 text-sm mt-2">Orange Money, Wave, MTN Mobile Money — paiement local sans carte bancaire.</p>
          </div>
          <div>
            <p className="small-caps text-brand-500">FAQ · OKANI</p>
            <p className="font-heading text-xl mt-2">C'est quoi le parcours Premium OKANI ?</p>
            <p className="text-stone-400 text-sm mt-2">Vous validez d'abord J14 avec l'IA. Un coach humain certifié OKANI valide ensuite votre J28.</p>
          </div>
          <div>
            <p className="small-caps text-brand-500">FAQ · Diagnostic</p>
            <p className="font-heading text-xl mt-2">Pourquoi commencer par un diagnostic ?</p>
            <p className="text-stone-400 text-sm mt-2">Il identifie votre blocage principal pour vous orienter vers LE module qui aura le plus d'impact.</p>
          </div>
        </Card>
      </section>
      <Footer />
    </div>
  );
}
