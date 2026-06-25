import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import PublicHeader from "@/components/PublicHeader";
import Footer from "@/components/Footer";
import JanaWave from "@/components/JanaWave";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowRight, CheckCircle2, Sparkles, Mic, Target, Award, Users } from "lucide-react";
import { motion } from "framer-motion";
import { api, fmtFCFA } from "@/lib/api";

const HERO_IMG = "https://images.unsplash.com/photo-1582115422763-db7417d14db2?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1ODR8MHwxfHNlYXJjaHwxfHxwcm9mZXNzaW9uYWwlMjBhZnJpY2FuJTIwbWFuJTIwd29tYW4lMjBwdWJsaWMlMjBzcGVha2luZyUyMHByZXNlbnRhdGlvbnxlbnwwfHx8YmxhY2tfYW5kX3doaXRlfDE3ODI0MzA1MTh8MA&ixlib=rb-4.1.0&q=85";
const TESTI_IMG = "https://images.unsplash.com/photo-1573167627769-e201a7ddf409?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1ODR8MHwxfHNlYXJjaHwzfHxwcm9mZXNzaW9uYWwlMjBhZnJpY2FuJTIwbWFuJTIwd29tYW4lMjBwdWJsaWMlMjBzcGVha2luZyUyMHByZXNlbnRhdGlvbnxlbnwwfHx8YmxhY2tfYW5kX3doaXRlfDE3ODI0MzA1MTh8MA&ixlib=rb-4.1.0&q=85";

export default function Home() {
  const nav = useNavigate();
  const [modules, setModules] = useState([]);
  useEffect(() => {
    api.get("/modules").then((r) => setModules(r.data.modules || [])).catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-stone-50 grain">
      <PublicHeader />

      {/* HERO */}
      <section className="relative max-w-7xl mx-auto px-6 lg:px-10 py-16 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7">
            <p className="small-caps text-brand-700" data-testid="hero-tagline">COACHING IA × VALIDATION OKANI</p>
            <h1 className="font-heading mt-4 text-5xl lg:text-7xl font-semibold tracking-tighter text-stone-950 leading-[1.02]">
              La prise de parole,<br />
              <span className="relative inline-block">
                <span className="relative z-10">méthodiquement.</span>
                <span className="absolute left-0 right-0 bottom-1 h-3 bg-brand/30 -z-0 rounded-sm" />
              </span>
            </h1>
            <p className="mt-6 text-lg text-stone-600 max-w-xl leading-relaxed">
              ELLIA est l'application qui prépare les professionnels francophones africains
              aux entretiens, soutenances et présentations. 8 modules de 28 jours, exercices
              quotidiens 25 min, feedback IA et certification humaine OKANI.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <Button
                size="lg"
                className="bg-brand-700 hover:bg-brand-800 text-white h-12 px-6"
                onClick={() => nav("/diagnostic")}
                data-testid="hero-cta-diagnostic"
              >
                Faire mon diagnostic <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="h-12 px-6 border-stone-300"
                onClick={() => nav("/tests")}
                data-testid="hero-cta-test"
              >
                Test grandeur nature
              </Button>
            </div>
            <div className="mt-8 flex flex-wrap gap-6 text-sm text-stone-600">
              {["Diagnostic IA en 2 min", "Feedback chaque exercice", "Mobile Money"].map((t) => (
                <div key={t} className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-forest-700" />
                  {t}
                </div>
              ))}
            </div>
          </div>
          <div className="lg:col-span-5 relative">
            <div className="relative aspect-[4/5] rounded-2xl overflow-hidden bg-stone-900">
              <img src={HERO_IMG} alt="Professionnel en présentation" className="absolute inset-0 w-full h-full object-cover opacity-70" />
              <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/40 to-transparent" />
              <div className="absolute top-6 left-6 right-6 flex items-start justify-between">
                <div className="bg-white/95 backdrop-blur-sm rounded-lg px-3 py-1.5 text-xs font-medium text-stone-900">
                  JANA · IA Coach
                </div>
                <span className="inline-flex items-center gap-1.5 bg-stone-950/80 text-white text-xs px-3 py-1.5 rounded-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-forest-500 animate-pulse" /> Live
                </span>
              </div>
              <div className="absolute bottom-6 left-6 right-6">
                <p className="text-white/80 text-sm mb-2 small-caps">Score moyen</p>
                <p className="text-white font-heading text-5xl font-semibold">87<span className="text-white/50 text-2xl">/100</span></p>
                <div className="mt-3 h-1 bg-white/20 rounded-full overflow-hidden">
                  <div className="h-full bg-brand-500" style={{ width: "87%" }} />
                </div>
              </div>
            </div>
            <div className="absolute -left-6 -bottom-6 hidden lg:block">
              <JanaWave size={140} active />
            </div>
          </div>
        </div>
      </section>

      {/* VALUE STRIPS */}
      <section className="border-y border-stone-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 py-8 grid grid-cols-2 lg:grid-cols-4 gap-8">
          {[
            { icon: Mic, n: "8", l: "Modules thématiques" },
            { icon: Target, n: "28j", l: "Programme par module" },
            { icon: Award, n: "J14 / J28", l: "Évaluations strictes" },
            { icon: Users, n: "OKANI", l: "Validation experte" },
          ].map((s, i) => (
            <div key={i} className="flex items-center gap-4">
              <s.icon className="w-6 h-6 text-brand-700" />
              <div>
                <div className="font-heading text-2xl font-semibold text-stone-950">{s.n}</div>
                <div className="text-xs text-stone-500">{s.l}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* TROIS PISTES */}
      <section className="max-w-7xl mx-auto px-6 lg:px-10 py-20 lg:py-32">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-4">
            <p className="small-caps text-brand-700">3 portes d'entrée</p>
            <h2 className="font-heading text-4xl lg:text-5xl tracking-tighter mt-3 font-semibold">
              Choisissez votre <br />point d'entrée.
            </h2>
            <p className="mt-4 text-stone-600">
              Que vous ayez 2 minutes ou 2 mois, ELLIA s'adapte. Diagnostic rapide,
              module structuré, ou test sous pression — à vous de jouer.
            </p>
          </div>
          <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { n: "01", t: "Diagnostic", d: "8 questions, profil personnalisé, recommandation de module.", to: "/diagnostic", testid: "card-diagnostic" },
              { n: "02", t: "Modules", d: "28 jours de pratique. Diction, structure, présence, improvisation.", to: "/modules", testid: "card-modules" },
              { n: "03", t: "Test grandeur nature", d: "Entretien, soutenance, jury, présentation — sous pression.", to: "/tests", testid: "card-tests" },
            ].map((c) => (
              <Link
                key={c.n}
                to={c.to}
                data-testid={c.testid}
                className="group block p-7 bg-white rounded-xl border border-stone-200 hover:-translate-y-1 hover:shadow-xl hover:border-brand-700 transition-all"
              >
                <div className="flex items-start justify-between">
                  <span className="font-heading text-3xl font-semibold text-stone-300 group-hover:text-brand-700 transition-colors">{c.n}</span>
                  <ArrowRight className="w-5 h-5 text-stone-400 group-hover:text-brand-700 group-hover:translate-x-1 transition-all" />
                </div>
                <div className="mt-12">
                  <h3 className="font-heading text-xl font-medium text-stone-950">{c.t}</h3>
                  <p className="mt-2 text-sm text-stone-600 leading-relaxed">{c.d}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 8 MODULES */}
      <section className="bg-stone-950 text-stone-50">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 py-20 lg:py-32">
          <div className="flex items-end justify-between flex-wrap gap-4 mb-12">
            <div>
              <p className="small-caps text-brand-500">8 thématiques</p>
              <h2 className="font-heading text-4xl lg:text-5xl tracking-tighter mt-3 font-semibold">
                Une compétence par module.
              </h2>
            </div>
            <Button variant="outline" className="border-stone-700 text-stone-50 hover:bg-stone-800" onClick={() => nav("/modules")} data-testid="see-all-modules">
              Voir les modules
            </Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {modules.slice(0, 8).map((m) => (
              <Link
                to={`/modules/${m.id}`}
                key={m.id}
                className="group p-6 rounded-xl bg-stone-900 border border-stone-800 hover:border-brand-500 transition-all"
                data-testid={`home-module-${m.number}`}
              >
                <div className="flex items-center justify-between mb-10">
                  <span className="font-mono text-xs text-stone-500">M0{m.number}</span>
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: m.color }} />
                </div>
                <h3 className="font-heading text-lg font-medium leading-snug">{m.title}</h3>
                <p className="text-xs text-stone-400 mt-2 leading-relaxed line-clamp-2">{m.description}</p>
                <div className="mt-6 text-xs flex items-center gap-2 text-brand-500 group-hover:gap-3 transition-all">
                  28 jours <ArrowRight className="w-3 h-3" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* MÉTHODE */}
      <section className="max-w-7xl mx-auto px-6 lg:px-10 py-20 lg:py-32 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-5 relative">
          <div className="aspect-[3/4] rounded-2xl overflow-hidden bg-stone-900 grain">
            <img src={TESTI_IMG} alt="Présentation professionnelle" className="w-full h-full object-cover" />
          </div>
          <Card className="absolute -right-4 bottom-8 hidden lg:block p-5 border-stone-200 w-64 bg-white shadow-xl">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="w-4 h-4 text-brand-700" />
              <span className="small-caps">Feedback IA</span>
            </div>
            <p className="text-sm leading-relaxed text-stone-700">
              "Vous avez réduit vos 'euh' de 12 à 3. Travaillez maintenant le contact visuel."
            </p>
          </Card>
        </div>
        <div className="lg:col-span-7">
          <p className="small-caps text-brand-700">Méthode 25 minutes / jour</p>
          <h2 className="font-heading text-4xl lg:text-5xl tracking-tighter mt-3 font-semibold">
            Pratique délibérée,<br />progrès mesurés.
          </h2>
          <div className="mt-10 space-y-6">
            {[
              { t: "Accueil (2 min)", d: "Objectif du jour, rappel du score précédent." },
              { t: "Échauffement (3 min)", d: "Respiration, articulation, posture — préparer le corps et la voix." },
              { t: "Exercice guidé (10 min)", d: "Consigne précise par Jana. Avec exemples et contraintes (pas de 'euh', silences calibrés)." },
              { t: "Enregistrement (6 min)", d: "Audio ou vidéo. L'IA transcrit et analyse en temps réel." },
              { t: "Feedback + retake (4 min)", d: "Score, forces, axes d'amélioration. Micro-reprise immédiate." },
            ].map((s, i) => (
              <div key={i} className="flex gap-4 group">
                <span className="font-mono text-xs text-stone-400 pt-1.5">0{i + 1}</span>
                <div className="border-l-2 border-stone-200 group-hover:border-brand-700 pl-6 pb-2 transition-colors">
                  <h3 className="font-heading text-lg font-medium">{s.t}</h3>
                  <p className="text-sm text-stone-600 mt-1">{s.d}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA FINAL */}
      <section className="max-w-7xl mx-auto px-6 lg:px-10 mb-20">
        <div className="bg-stone-950 text-stone-50 rounded-3xl p-10 lg:p-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center grain">
          <div className="lg:col-span-7">
            <p className="small-caps text-brand-500">Prêt·e ?</p>
            <h2 className="font-heading text-4xl lg:text-5xl tracking-tighter mt-3 font-semibold">
              Démarrez par 2 minutes de diagnostic. C'est gratuit.
            </h2>
            <p className="mt-4 text-stone-300">
              Recevez votre profil + le module recommandé. Aucune carte bancaire demandée.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <Button
                size="lg"
                className="bg-brand-500 hover:bg-brand-600 text-stone-950 h-12 px-6"
                onClick={() => nav("/diagnostic")}
                data-testid="cta-final-diagnostic"
              >
                Faire mon diagnostic gratuit <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="border-stone-700 text-stone-50 hover:bg-stone-800 h-12 px-6"
                onClick={() => nav("/tarifs")}
                data-testid="cta-final-pricing"
              >
                Voir les tarifs
              </Button>
            </div>
          </div>
          <div className="lg:col-span-5 flex justify-center">
            <JanaWave size={220} active tone="dark" />
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
