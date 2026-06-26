import React from "react";
import { useNavigate } from "react-router-dom";
import PublicHeader from "@/components/PublicHeader";
import Footer from "@/components/Footer";
import JanaWave from "@/components/JanaWave";
import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles, Mic, Video, Award } from "lucide-react";
import { motion } from "framer-motion";

const fadeIn = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] } },
};
const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } },
};

export default function Home() {
  const nav = useNavigate();

  return (
    <div className="min-h-screen bg-stone-50 relative overflow-hidden">
      {/* Premium aurora background */}
      <div className="absolute inset-0 bg-aurora opacity-40 animate-aurora-shift pointer-events-none" />
      <div className="absolute top-0 inset-x-0 h-[600px] bg-gradient-to-b from-brand-50/40 via-transparent to-transparent pointer-events-none" />

      <PublicHeader />

      <main className="relative z-10">
        {/* HERO + 2 CHOICES */}
        <section className="max-w-6xl mx-auto px-6 lg:px-10 pt-16 lg:pt-28 pb-24">
          <motion.div initial="hidden" animate="show" variants={stagger} className="text-center max-w-3xl mx-auto">
            <motion.div variants={fadeIn} className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/60 backdrop-blur border border-brand-200/50 mb-8">
              <span className="w-2 h-2 rounded-full bg-gold-500 animate-pulse" />
              <span className="text-xs font-medium text-brand-800 tracking-wide">COACHING IA · VALIDATION OKANI</span>
            </motion.div>
            <motion.h1 variants={fadeIn} className="font-heading text-5xl md:text-6xl lg:text-7xl font-semibold tracking-tighter text-ink-900 leading-[1.02]">
              Votre voix mérite<br />
              <span className="text-shimmer-gold italic">d'être travaillée.</span>
            </motion.h1>
            <motion.p variants={fadeIn} className="mt-6 text-lg text-stone-600 leading-relaxed max-w-2xl mx-auto">
              ELLIA prépare les professionnels francophones aux moments de parole décisifs.
              Choisissez votre point d'entrée — un parcours guidé s'ouvre à vous.
            </motion.p>
          </motion.div>

          {/* TWO CHOICES */}
          <motion.div
            initial="hidden"
            animate="show"
            variants={stagger}
            className="mt-16 grid grid-cols-1 md:grid-cols-2 gap-6"
          >
            <motion.button
              variants={fadeIn}
              whileHover={{ y: -6 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              onClick={() => nav("/parcours/diagnostic")}
              data-testid="home-choice-diagnostic"
              className="group relative text-left p-10 rounded-3xl bg-white border border-stone-200 overflow-hidden shadow-premium hover:shadow-violet-glow transition-all"
            >
              <div className="absolute -right-20 -top-20 w-64 h-64 rounded-full bg-brand-100 group-hover:scale-125 transition-transform duration-700" />
              <div className="absolute -right-10 -bottom-10 w-40 h-40 rounded-full bg-gold-100/60 group-hover:scale-110 transition-transform duration-700" />
              <div className="relative z-10">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs text-brand-600 tracking-widest">01</span>
                  <span className="h-px flex-1 bg-gradient-to-r from-brand-300 to-transparent" />
                </div>
                <h2 className="font-heading text-4xl font-semibold mt-6 text-ink-900">
                  Diagnostic
                </h2>
                <p className="text-brand-700 mt-1 italic">Je commence par me situer.</p>
                <p className="mt-6 text-stone-600 leading-relaxed">
                  En <strong className="text-ink-900">8 minutes</strong>, l'IA analyse votre voix
                  à travers <strong>3 étapes</strong> : lecture imposée, présentation libre,
                  question imprévue. Vous repartez avec votre <em>profil dominant</em>, vos blocages
                  et un programme sur mesure.
                </p>
                <div className="mt-8 flex items-center gap-3">
                  <div className="flex items-center gap-2 text-xs text-stone-500">
                    <Mic className="w-4 h-4" /> Audio
                  </div>
                  <span className="text-stone-300">·</span>
                  <div className="flex items-center gap-2 text-xs text-stone-500">
                    <Video className="w-4 h-4" /> Vidéo
                  </div>
                </div>
                <div className="mt-8 inline-flex items-center gap-2 text-brand-700 font-medium group-hover:gap-4 transition-all">
                  Commencer le diagnostic <ArrowRight className="w-4 h-4" />
                </div>
              </div>
            </motion.button>

            <motion.button
              variants={fadeIn}
              whileHover={{ y: -6 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              onClick={() => nav("/parcours/test")}
              data-testid="home-choice-test"
              className="group relative text-left p-10 rounded-3xl bg-ink-900 text-white border border-ink-800 overflow-hidden shadow-premium hover:shadow-gold-glow transition-all"
            >
              <div className="absolute inset-0 bg-aurora opacity-50 group-hover:opacity-70 transition-opacity duration-700" />
              <div className="absolute -right-20 -top-20 w-64 h-64 rounded-full bg-brand-700/40 group-hover:scale-125 transition-transform duration-700 blur-3xl" />
              <div className="relative z-10">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs text-gold-400 tracking-widest">02</span>
                  <span className="h-px flex-1 bg-gradient-to-r from-gold-500/50 to-transparent" />
                </div>
                <h2 className="font-heading text-4xl font-semibold mt-6">
                  Test grandeur nature
                </h2>
                <p className="text-gold-400 mt-1 italic">J'ai un oral imminent.</p>
                <p className="mt-6 text-stone-300 leading-relaxed">
                  Simulation <strong className="text-white">en vidéo</strong> avec un interlocuteur IA
                  qui interagit avec vous en <strong>temps réel</strong>. Entretien, soutenance, pitch,
                  jury : vous repartez avec un <em>rapport noté</em> par critère.
                </p>
                <div className="mt-8 flex items-center gap-3">
                  <div className="flex items-center gap-2 text-xs text-stone-400">
                    <Video className="w-4 h-4" /> Vidéo obligatoire
                  </div>
                  <span className="text-stone-700">·</span>
                  <div className="flex items-center gap-2 text-xs text-stone-400">
                    <Award className="w-4 h-4" /> Rapport noté
                  </div>
                </div>
                <div className="mt-8 inline-flex items-center gap-2 text-gold-400 font-medium group-hover:gap-4 transition-all">
                  Choisir mon test <ArrowRight className="w-4 h-4" />
                </div>
              </div>
            </motion.button>
          </motion.div>

          {/* Tiny help line */}
          <motion.div
            variants={fadeIn}
            initial="hidden"
            animate="show"
            transition={{ delay: 0.6 }}
            className="mt-10 text-center text-sm text-stone-500"
          >
            Vous hésitez ? Le diagnostic est <strong className="text-brand-700">offert</strong> et prend 8 minutes.
          </motion.div>
        </section>

        {/* QUIET TRUST STRIP */}
        <section className="border-y border-stone-200/60 bg-white/60 backdrop-blur">
          <div className="max-w-6xl mx-auto px-6 lg:px-10 py-10 grid grid-cols-2 md:grid-cols-4 gap-8">
            {[
              { n: "8", l: "Modules thématiques" },
              { n: "28j", l: "Par programme" },
              { n: "IA + Expert", l: "Double validation" },
              { n: "FCFA", l: "Mobile Money" },
            ].map((s, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="text-center"
              >
                <div className="font-heading text-3xl font-semibold text-ink-900">{s.n}</div>
                <div className="text-xs text-stone-500 mt-1 tracking-wide">{s.l}</div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* PHILOSOPHY — minimal, no overload */}
        <section className="max-w-3xl mx-auto px-6 py-24 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
          >
            <p className="small-caps text-gold-600">Notre philosophie</p>
            <h2 className="font-heading text-4xl lg:text-5xl font-semibold tracking-tighter mt-4 text-ink-900">
              On ne révèle l'arbre<br />
              qu'à celui qui plante.
            </h2>
            <p className="mt-6 text-stone-600 leading-relaxed">
              Ici, vous ne voyez pas tout d'un coup. Vous avancez. Une étape, puis l'autre.
              C'est ainsi qu'on apprend à parler — c'est ainsi qu'on apprend à se former.
            </p>
            <div className="mt-10 flex justify-center">
              <JanaWave size={140} active />
            </div>
          </motion.div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
