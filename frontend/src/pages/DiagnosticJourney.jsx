import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { api, fmtFCFA } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { useRecorder } from "@/lib/useRecorder";
import JanaWave from "@/components/JanaWave";
import {
  ArrowRight, ArrowLeft, Mic, Video, Square, RotateCcw,
  CheckCircle2, Sparkles, Bot, UserCheck, Loader2, Smartphone, MessageCircle
} from "lucide-react";
import { toast } from "sonner";

const transition = { duration: 0.5, ease: [0.22, 1, 0.36, 1] };
const slideIn = {
  hidden: { opacity: 0, x: 30 },
  show: { opacity: 1, x: 0, transition },
  exit: { opacity: 0, x: -30, transition: { duration: 0.3 } },
};

const STEPS = [
  "welcome",
  "prefilter",
  "mode",
  "stage1",
  "stage2",
  "stage3",
  "analyzing",
  "profile",
  "modules",
  "pricing",
  "auth",
  "payment",
  "onboarding",
];

export default function DiagnosticJourney() {
  const nav = useNavigate();
  const { user, login, refreshUser } = useAuth();
  const [step, setStep] = useState(0);
  const [prefilterQs, setPrefilterQs] = useState([]);
  const [prefilter, setPrefilter] = useState({});
  const [mode, setMode] = useState(null); // "audio" | "video"
  const [lectureText, setLectureText] = useState("");
  const [stages, setStages] = useState([]); // [{stage, transcript, duration_sec}]
  const [unexpectedQ, setUnexpectedQ] = useState("");
  const [profile, setProfile] = useState(null);
  const [coachingChoice, setCoachingChoice] = useState(null); // "ai" | "ai_expert"
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [plans, setPlans] = useState([]);

  useEffect(() => {
    api.get("/diagnostic/prefilter").then((r) => setPrefilterQs(r.data.questions || []));
    api.get("/diagnostic/lecture").then((r) => setLectureText(r.data.text));
    api.get("/pricing").then((r) => setPlans(r.data.plans || []));
  }, []);

  const next = () => setStep((s) => Math.min(s + 1, STEPS.length - 1));
  const back = () => setStep((s) => Math.max(0, s - 1));
  const current = STEPS[step];

  const setStageData = (stageNum, data) => {
    setStages((prev) => {
      const filtered = prev.filter((s) => s.stage !== stageNum);
      return [...filtered, { stage: stageNum, ...data }];
    });
  };

  return (
    <div className="min-h-screen bg-stone-50 relative overflow-hidden">
      <div className="absolute inset-0 bg-aurora opacity-30 pointer-events-none" />
      <header className="relative z-20 bg-white/60 backdrop-blur-xl border-b border-stone-200/60">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <button onClick={() => nav("/")} className="text-sm text-stone-600 hover:text-ink-900 flex items-center gap-1" data-testid="diag-exit">
            <ArrowLeft className="w-4 h-4" /> Quitter
          </button>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs text-stone-500">{step + 1} / {STEPS.length}</span>
            <div className="w-32 h-1 bg-stone-200 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-brand-600 to-gold-500"
                animate={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
                transition={transition}
              />
            </div>
          </div>
        </div>
      </header>

      <main className="relative z-10 max-w-4xl mx-auto px-6 py-10 lg:py-16">
        <AnimatePresence mode="wait">
          <motion.div key={current} variants={slideIn} initial="hidden" animate="show" exit="exit">
            {current === "welcome" && <WelcomeStep onNext={next} />}
            {current === "prefilter" && (
              <PrefilterStep
                questions={prefilterQs}
                values={prefilter}
                setValues={setPrefilter}
                onNext={next}
                onBack={back}
              />
            )}
            {current === "mode" && (
              <ModeStep mode={mode} setMode={setMode} onNext={next} onBack={back} />
            )}
            {current === "stage1" && (
              <Stage1 lectureText={lectureText} mode={mode} onSubmit={(d) => { setStageData(1, d); next(); }} onBack={back} />
            )}
            {current === "stage2" && (
              <Stage2 mode={mode} onSubmit={(d) => { setStageData(2, d); next(); }} onBack={back} />
            )}
            {current === "stage3" && (
              <Stage3
                mode={mode}
                prefilterAnswers={Object.entries(prefilter).map(([k, v]) => ({ question_id: k, value: v }))}
                question={unexpectedQ}
                setQuestion={setUnexpectedQ}
                onSubmit={async (d) => {
                  setStageData(3, d);
                  setStep(STEPS.indexOf("analyzing"));
                  // Compute profile
                  try {
                    const allStages = [...stages.filter((s) => s.stage !== 3), { stage: 3, ...d }];
                    const r = await api.post("/diagnostic/v2/submit", {
                      mode,
                      prefilter: Object.entries(prefilter).map(([k, v]) => ({ question_id: k, value: v })),
                      stages: allStages,
                    });
                    setProfile(r.data);
                    setStep(STEPS.indexOf("profile"));
                  } catch (e) {
                    toast.error("Erreur d'analyse");
                    setStep(STEPS.indexOf("stage3"));
                  }
                }}
                onBack={back}
              />
            )}
            {current === "analyzing" && <AnalyzingStep />}
            {current === "profile" && <ProfileStep profile={profile} onNext={next} />}
            {current === "modules" && (
              <ModulesStep
                profile={profile}
                coachingChoice={coachingChoice}
                setCoachingChoice={setCoachingChoice}
                onNext={next}
              />
            )}
            {current === "pricing" && (
              <PricingStep
                plans={plans}
                coachingChoice={coachingChoice}
                selectedPlan={selectedPlan}
                setSelectedPlan={setSelectedPlan}
                onNext={next}
                onBack={back}
              />
            )}
            {current === "auth" && (
              <AuthStep
                user={user}
                login={login}
                onNext={async () => {
                  if (profile) {
                    try { await api.post("/diagnostic/v2/save", { profile }); } catch {}
                  }
                  next();
                }}
              />
            )}
            {current === "payment" && (
              <PaymentStep
                plan={selectedPlan}
                profile={profile}
                onNext={async () => {
                  if (profile?.recommended_module?.id && selectedPlan?.price_fcfa > 0) {
                    try {
                      await api.post("/payments/checkout", {
                        item_type: "module",
                        item_id: profile.recommended_module.id,
                        method: "orange_money",
                      });
                      await refreshUser();
                    } catch {}
                  }
                  next();
                }}
                onBack={back}
              />
            )}
            {current === "onboarding" && (
              <OnboardingStep profile={profile} coachingChoice={coachingChoice} onFinish={() => nav("/espace")} />
            )}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}

/* ============ Steps ============ */

function WelcomeStep({ onNext }) {
  return (
    <div className="text-center py-12">
      <div className="inline-flex justify-center mb-2">
        <Layla state="welcome" size={200} message="Bonjour ! Je suis Layla. Ensemble, on va situer votre voix." bubblePosition="bottom" />
      </div>
      <p className="small-caps text-gold-600 mt-6">Parcours diagnostic</p>
      <h1 className="font-heading text-5xl lg:text-6xl font-semibold tracking-tighter mt-3 text-ink-900">
        Bienvenue dans le<br />
        <span className="text-shimmer-gold italic">parcours diagnostic</span>.
      </h1>
      <p className="mt-6 text-stone-600 text-lg max-w-xl mx-auto leading-relaxed">
        En quelques minutes, Layla — votre coach IA — va situer votre niveau de prise de parole,
        identifier votre <em>profil dominant</em> et vous recommander un programme sur mesure.
      </p>
      <div className="mt-10 grid grid-cols-3 gap-3 max-w-xl mx-auto text-left">
        {[
          { n: "1", t: "3 questions", d: "Pour vous situer" },
          { n: "2", t: "3 étapes", d: "Lecture, présentation, question" },
          { n: "3", t: "Votre profil", d: "Personnalisé" },
        ].map((s) => (
          <div key={s.n} className="p-4 rounded-xl bg-white/70 backdrop-blur border border-stone-200/60">
            <div className="font-mono text-xs text-brand-600">0{s.n}</div>
            <div className="font-medium text-ink-900 mt-1 text-sm">{s.t}</div>
            <div className="text-xs text-stone-500 mt-0.5">{s.d}</div>
          </div>
        ))}
      </div>
      <Button onClick={onNext} size="lg" className="mt-12 bg-ink-900 hover:bg-ink-800 text-white h-12 px-8" data-testid="diag-start">
        Démarrer <ArrowRight className="w-4 h-4 ml-2" />
      </Button>
    </div>
  );
}

function PrefilterStep({ questions, values, setValues, onNext, onBack }) {
  const [idx, setIdx] = useState(0);
  if (!questions.length) return <div className="text-center text-stone-500 py-12">Chargement…</div>;
  const q = questions[idx];
  const v = values[q.id];

  return (
    <div className="max-w-2xl mx-auto py-8">
      <p className="small-caps text-brand-700">Étape 1 · Profil rapide</p>
      <h2 className="font-heading text-3xl lg:text-4xl font-semibold mt-3 text-ink-900">{q.label}</h2>
      <p className="text-xs text-stone-500 mt-2">Question {idx + 1} / {questions.length}</p>
      <div className="mt-8 space-y-3">
        {q.options.map((opt) => {
          const selected = v === opt;
          return (
            <motion.button
              key={opt}
              whileTap={{ scale: 0.98 }}
              onClick={() => setValues({ ...values, [q.id]: opt })}
              data-testid={`diag-prefilter-${q.id}-${opt.replace(/[^a-z0-9]/gi, "")}`}
              className={`w-full text-left p-5 rounded-xl border-2 transition-all ${
                selected
                  ? "border-brand-600 bg-brand-50/60 shadow-violet-glow"
                  : "border-stone-200 bg-white hover:border-stone-300"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`font-medium ${selected ? "text-brand-900" : "text-ink-900"}`}>{opt}</span>
                {selected && <CheckCircle2 className="w-5 h-5 text-brand-700" />}
              </div>
            </motion.button>
          );
        })}
      </div>
      <div className="mt-10 flex items-center justify-between">
        <Button variant="ghost" onClick={idx === 0 ? onBack : () => setIdx(idx - 1)} data-testid="diag-pref-prev">
          <ArrowLeft className="w-4 h-4 mr-1" /> Retour
        </Button>
        <Button
          disabled={!v}
          onClick={() => idx + 1 < questions.length ? setIdx(idx + 1) : onNext()}
          className="bg-ink-900 hover:bg-ink-800 text-white"
          data-testid="diag-pref-next"
        >
          {idx + 1 < questions.length ? "Suivant" : "Continuer"} <ArrowRight className="w-4 h-4 ml-1" />
        </Button>
      </div>
    </div>
  );
}

function ModeStep({ mode, setMode, onNext, onBack }) {
  return (
    <div className="py-8">
      <p className="small-caps text-brand-700">Étape 2 · Mode de diagnostic</p>
      <h2 className="font-heading text-3xl lg:text-4xl font-semibold mt-3 text-ink-900">Comment souhaitez-vous être analysé·e ?</h2>
      <p className="mt-3 text-stone-600">Dans les deux cas, le déroulé est identique : lecture, présentation, question imprévue. Seule l'analyse change.</p>
      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-5">
        <motion.button
          whileHover={{ y: -4 }}
          onClick={() => setMode("audio")}
          data-testid="diag-mode-audio"
          className={`text-left p-7 rounded-2xl border-2 transition-all bg-white ${mode === "audio" ? "border-brand-600 shadow-violet-glow" : "border-stone-200 hover:border-stone-300"}`}
        >
          <Mic className="w-7 h-7 text-brand-700 mb-4" />
          <h3 className="font-heading text-xl font-semibold text-ink-900">Diagnostic rapide</h3>
          <p className="small-caps text-brand-700 mt-1">Audio · 5 min</p>
          <p className="mt-3 text-sm text-stone-600 leading-relaxed">
            Pour <strong>tester sans pression</strong>. Analyse vocale et verbale : diction, articulation, rythme, structure, fluidité.
          </p>
          <ul className="mt-4 space-y-1.5 text-xs text-stone-500">
            <li>✓ Micro uniquement</li>
            <li>✓ Pas besoin d'éclairage</li>
            <li>✓ Idéal en déplacement</li>
          </ul>
        </motion.button>

        <motion.button
          whileHover={{ y: -4 }}
          onClick={() => setMode("video")}
          data-testid="diag-mode-video"
          className={`text-left p-7 rounded-2xl border-2 transition-all relative overflow-hidden ${mode === "video" ? "bg-ink-900 text-white border-gold-500 shadow-gold-glow" : "bg-ink-900 text-white border-ink-700 hover:border-gold-500/50"}`}
        >
          <div className="absolute top-3 right-3 px-2 py-0.5 rounded-full bg-gold-500 text-ink-900 text-[10px] font-bold tracking-wider">RECOMMANDÉ</div>
          <Video className="w-7 h-7 text-gold-400 mb-4" />
          <h3 className="font-heading text-xl font-semibold">Diagnostic complet</h3>
          <p className="small-caps text-gold-400 mt-1">Vidéo · 8 min</p>
          <p className="mt-3 text-sm text-stone-300 leading-relaxed">
            Pour une <strong className="text-white">vraie analyse de prise de parole</strong>. On ajoute : posture, regard, gestuelle, présence générale.
          </p>
          <ul className="mt-4 space-y-1.5 text-xs text-stone-400">
            <li>✓ Tout du mode audio</li>
            <li>✓ + Analyse non-verbale</li>
            <li>✓ Rapport plus complet</li>
          </ul>
        </motion.button>
      </div>
      <div className="mt-10 flex items-center justify-between">
        <Button variant="ghost" onClick={onBack} data-testid="diag-mode-prev"><ArrowLeft className="w-4 h-4 mr-1" /> Retour</Button>
        <Button disabled={!mode} onClick={onNext} className="bg-ink-900 hover:bg-ink-800 text-white" data-testid="diag-mode-next">
          Commencer l'enregistrement <ArrowRight className="w-4 h-4 ml-1" />
        </Button>
      </div>
    </div>
  );
}

/* === Recording stages === */
function RecordCard({ stageNum, title, instruction, displayContent, mode, onSubmit, onBack, minWords = 10 }) {
  const rec = useRecorder({ video: mode === "video" });
  const [transcript, setTranscript] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!rec.recording && rec.blob) {
      setTranscript((rec.transcript + " " + rec.interimTranscript).trim());
    }
  }, [rec.recording, rec.blob, rec.transcript, rec.interimTranscript]);

  const validate = () => {
    if (transcript.trim().split(/\s+/).length < minWords) {
      toast.error("Veuillez parler plus longuement (au moins quelques phrases)");
      return;
    }
    setSubmitted(true);
    onSubmit({ transcript: transcript.trim(), duration_sec: rec.duration });
  };

  return (
    <div className="py-4">
      <p className="small-caps text-brand-700">Étape {stageNum} / 3</p>
      <h2 className="font-heading text-3xl lg:text-4xl font-semibold mt-3 text-ink-900">{title}</h2>
      <p className="text-stone-600 mt-3">{instruction}</p>

      {displayContent && (
        <Card className="mt-6 p-7 bg-gradient-to-br from-brand-50 to-gold-50 border-brand-200/50">
          <p className="small-caps text-brand-700 mb-3">Lire à voix haute</p>
          <p className="font-heading text-xl leading-relaxed text-ink-900 italic" data-testid={`stage-${stageNum}-content`}>"{displayContent}"</p>
        </Card>
      )}

      <Card className="mt-6 p-7 bg-white border-stone-200">
        <div className="flex flex-col items-center">
          <JanaWave size={140} active={rec.recording} />
          <div className="mt-4 font-mono text-3xl font-semibold text-ink-900">
            {String(Math.floor(rec.duration / 60)).padStart(2, "0")}:{String(Math.floor(rec.duration % 60)).padStart(2, "0")}
          </div>
          <div className="mt-4 flex gap-3">
            {!rec.recording ? (
              <Button
                onClick={rec.start}
                size="lg"
                className="bg-gradient-to-r from-brand-600 to-brand-700 hover:from-brand-700 hover:to-brand-800 text-white h-12 px-7"
                data-testid={`stage-${stageNum}-record-start`}
              >
                {mode === "video" ? <Video className="w-4 h-4 mr-2" /> : <Mic className="w-4 h-4 mr-2" />} Démarrer
              </Button>
            ) : (
              <Button onClick={rec.stop} size="lg" className="bg-gold-500 hover:bg-gold-600 text-ink-900 h-12 px-7" data-testid={`stage-${stageNum}-record-stop`}>
                <Square className="w-4 h-4 mr-2" /> Arrêter
              </Button>
            )}
            {rec.blob && !rec.recording && (
              <Button variant="outline" onClick={() => { rec.reset(); setTranscript(""); }} data-testid={`stage-${stageNum}-reset`}>
                <RotateCcw className="w-4 h-4" />
              </Button>
            )}
          </div>
          {rec.error && <p className="text-red-600 text-sm mt-3">{rec.error}</p>}
        </div>

        {(rec.transcript || rec.interimTranscript || transcript) && (
          <div className="mt-6 p-4 rounded-lg bg-stone-50 border border-stone-200">
            <p className="small-caps mb-2">Transcription en direct</p>
            <p className="text-sm leading-relaxed text-ink-900">
              {rec.recording ? <>{rec.transcript}<span className="text-stone-400">{rec.interimTranscript}</span></> : transcript}
            </p>
          </div>
        )}

        {rec.previewUrl && !rec.recording && (
          mode === "video"
            ? <video src={rec.previewUrl} controls className="mt-4 w-full max-h-60 rounded-lg bg-black" data-testid={`stage-${stageNum}-preview`} />
            : <audio src={rec.previewUrl} controls className="mt-4 w-full" data-testid={`stage-${stageNum}-preview`} />
        )}
      </Card>

      <div className="mt-8 flex items-center justify-between">
        <Button variant="ghost" onClick={onBack} disabled={rec.recording}><ArrowLeft className="w-4 h-4 mr-1" /> Retour</Button>
        <Button
          disabled={!rec.blob || rec.recording || submitted}
          onClick={validate}
          className="bg-ink-900 hover:bg-ink-800 text-white"
          data-testid={`stage-${stageNum}-validate`}
        >
          Valider et continuer <ArrowRight className="w-4 h-4 ml-1" />
        </Button>
      </div>
    </div>
  );
}

function Stage1({ lectureText, mode, onSubmit, onBack }) {
  return (
    <RecordCard
      stageNum={1}
      title="Lecture imposée"
      instruction="Lisez ce texte à voix haute, calmement, distinctement. C'est votre référence de diction."
      displayContent={lectureText}
      mode={mode}
      onSubmit={onSubmit}
      onBack={onBack}
      minWords={20}
    />
  );
}

function Stage2({ mode, onSubmit, onBack }) {
  return (
    <RecordCard
      stageNum={2}
      title="Présentation libre"
      instruction="Présentez-vous en 60 secondes : qui vous êtes, ce que vous faites, et un projet qui vous tient à cœur. Sans notes."
      mode={mode}
      onSubmit={onSubmit}
      onBack={onBack}
      minWords={25}
    />
  );
}

function Stage3({ mode, prefilterAnswers, question, setQuestion, onSubmit, onBack }) {
  useEffect(() => {
    if (!question) {
      api.post("/diagnostic/unexpected-question", { answers: prefilterAnswers }).then((r) => setQuestion(r.data.question || ""));
    }
  }, [question, prefilterAnswers, setQuestion]);
  return (
    <RecordCard
      stageNum={3}
      title="Question imprévue"
      instruction="Répondez en 60-90 secondes. Sans préparation. Comme dans la vie réelle."
      displayContent={question || "…"}
      mode={mode}
      onSubmit={onSubmit}
      onBack={onBack}
      minWords={20}
    />
  );
}

function AnalyzingStep() {
  return (
    <div className="text-center py-24">
      <div className="inline-flex justify-center mb-8"><Layla state="reflection" size={180} /></div>
      <p className="small-caps text-gold-600">Analyse en cours</p>
      <h2 className="font-heading text-3xl lg:text-4xl font-semibold mt-3 text-ink-900">
        Layla étudie votre prise de parole…
      </h2>
      <div className="mt-6 max-w-md mx-auto space-y-2 text-sm text-stone-600">
        {["Transcription des 3 étapes", "Analyse de la diction", "Évaluation de la structure", "Détection des tics verbaux", "Calcul du profil dominant"].map((s, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0.3, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.5, duration: 0.5 }}
            className="flex items-center gap-2 justify-center"
          >
            <Sparkles className="w-3 h-3 text-gold-500" /> {s}
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function ProfileStep({ profile, onNext }) {
  if (!profile) return null;
  const dom = profile.dominant || {};
  const sec = profile.secondary || [];
  const scores = profile.scores || {};
  return (
    <div className="py-6">
      <ConfettiBurst trigger duration={4000} />
      <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
        <Layla state="recommendation" size={160} />
        <div className="flex-1">
          <p className="small-caps text-gold-600">Votre profil oratoire</p>
          <h1 className="font-heading text-5xl lg:text-6xl font-semibold tracking-tighter mt-3 text-ink-900">
            Vous êtes <span className="text-shimmer-gold italic">{dom.name}</span>.
          </h1>
          <p className="mt-6 text-stone-700 text-lg leading-relaxed max-w-2xl">{dom.description}</p>
        </div>
      </div>

      {profile.synthesis && (
        <Card className="mt-8 p-7 bg-ink-900 text-white border-ink-800 relative overflow-hidden">
          <div className="absolute inset-0 bg-aurora opacity-40" />
          <div className="relative">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="w-4 h-4 text-gold-400" />
              <p className="small-caps text-gold-400">Synthèse Layla</p>
            </div>
            <p className="text-stone-100 leading-relaxed">{profile.synthesis}</p>
            {profile.first_action && (
              <div className="mt-5 pt-5 border-t border-white/10">
                <p className="small-caps text-gold-400 mb-2">Première action</p>
                <p className="text-stone-100">{profile.first_action}</p>
              </div>
            )}
          </div>
        </Card>
      )}

      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-5">
        <Card className="p-6 border-stone-200">
          <p className="small-caps text-brand-700 mb-3">Profils secondaires</p>
          {sec.length > 0 ? (
            <ul className="space-y-2">
              {sec.map((n, i) => (
                <li key={i} className="flex items-center gap-2 text-stone-800">
                  <span className="font-mono text-xs text-stone-400">0{i + 1}</span>
                  <span className="font-medium">{n}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-stone-500">Aucun frein secondaire majeur.</p>
          )}
        </Card>
        <Card className="p-6 border-stone-200">
          <p className="small-caps text-brand-700 mb-3">Indicateurs mesurés</p>
          <div className="space-y-3">
            <ScoreLine label="Score global" value={profile.global_score} />
            <ScoreLine label="Fluidité" value={scores.fluency || 0} />
            <ScoreLine label="Structure" value={scores.structure || 0} />
            <ScoreLine label="Gestion du stress" value={scores.stress_management || 0} />
          </div>
          <div className="mt-4 pt-3 border-t border-stone-100 grid grid-cols-2 gap-3 text-xs">
            <div><span className="text-stone-500">Débit :</span> <span className="font-mono text-ink-900">{profile.rate_wpm} mots/min</span></div>
            <div><span className="text-stone-500">Tics verbaux :</span> <span className="font-mono text-ink-900">{profile.filler_count}</span></div>
          </div>
        </Card>
      </div>

      <div className="mt-10 text-center">
        <Button onClick={onNext} size="lg" className="bg-ink-900 hover:bg-ink-800 text-white h-12 px-8" data-testid="diag-profile-next">
          Voir mes recommandations <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      </div>
    </div>
  );
}

function ScoreLine({ label, value }) {
  return (
    <div>
      <div className="flex items-center justify-between text-sm mb-1">
        <span className="text-stone-600">{label}</span>
        <span className="font-mono font-semibold text-ink-900">{value}/100</span>
      </div>
      <div className="h-1.5 bg-stone-100 rounded-full overflow-hidden">
        <motion.div
          className="h-full bg-gradient-to-r from-brand-500 to-gold-500"
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ duration: 1, ease: "easeOut" }}
        />
      </div>
    </div>
  );
}

function ModulesStep({ profile, coachingChoice, setCoachingChoice, onNext }) {
  const recMod = profile?.recommended_module;
  return (
    <div className="py-6">
      <p className="small-caps text-gold-600">Étape 4 · Votre programme</p>
      <h2 className="font-heading text-4xl lg:text-5xl font-semibold mt-3 text-ink-900">
        Deux façons de vous former.
      </h2>
      <p className="mt-3 text-stone-600 max-w-2xl">
        Sur la base de votre profil <strong>{profile?.dominant?.name}</strong>, nous vous recommandons le module
        « <strong>{recMod?.title || "Structure du discours"}</strong> ». Choisissez votre niveau d'accompagnement.
      </p>

      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-5">
        <motion.button
          whileHover={{ y: -4 }}
          onClick={() => setCoachingChoice("ai")}
          data-testid="diag-coaching-ai"
          className={`text-left p-7 rounded-2xl border-2 transition-all bg-white ${coachingChoice === "ai" ? "border-brand-600 shadow-violet-glow" : "border-stone-200 hover:border-stone-300"}`}
        >
          <Bot className="w-7 h-7 text-brand-700 mb-3" />
          <h3 className="font-heading text-2xl font-semibold text-ink-900">100 % IA</h3>
          <p className="small-caps text-brand-700 mt-1">Autonome · accessible</p>
          <p className="mt-3 text-sm text-stone-600 leading-relaxed">
            28 jours d'exercices quotidiens avec feedback IA après chaque enregistrement.
            Évaluations IA à J14 et J28. Vous progressez à votre rythme.
          </p>
          <ul className="mt-4 space-y-1.5 text-xs text-stone-500">
            <li>✓ Feedback IA chaque jour</li>
            <li>✓ Score automatique</li>
            <li>✓ Recommandations personnalisées</li>
          </ul>
        </motion.button>

        <motion.button
          whileHover={{ y: -4 }}
          onClick={() => setCoachingChoice("ai_expert")}
          data-testid="diag-coaching-expert"
          className={`text-left p-7 rounded-2xl border-2 transition-all relative overflow-hidden ${coachingChoice === "ai_expert" ? "bg-ink-900 text-white border-gold-500 shadow-gold-glow" : "bg-ink-900 text-white border-ink-700 hover:border-gold-500/50"}`}
        >
          <div className="absolute top-3 right-3 px-2 py-0.5 rounded-full bg-gold-500 text-ink-900 text-[10px] font-bold tracking-wider">PREMIUM OKANI</div>
          <UserCheck className="w-7 h-7 text-gold-400 mb-3" />
          <h3 className="font-heading text-2xl font-semibold">IA + Expert OKANI</h3>
          <p className="small-caps text-gold-400 mt-1">Coaching humain · certifié</p>
          <p className="mt-3 text-sm text-stone-300 leading-relaxed">
            Tout l'IA + un coach OKANI valide votre passage à <strong className="text-white">J14</strong> et votre
            certification à <strong className="text-white">J28</strong>. Visios incluses.
          </p>
          <ul className="mt-4 space-y-1.5 text-xs text-stone-400">
            <li>✓ Tout du parcours IA</li>
            <li>✓ 2 visios coaching humain</li>
            <li>✓ Certification OKANI</li>
          </ul>
        </motion.button>
      </div>

      <div className="mt-10 flex justify-end">
        <Button disabled={!coachingChoice} onClick={onNext} className="bg-ink-900 hover:bg-ink-800 text-white" data-testid="diag-coaching-next">
          Voir le tarif <ArrowRight className="w-4 h-4 ml-1" />
        </Button>
      </div>
    </div>
  );
}

function PricingStep({ plans, coachingChoice, selectedPlan, setSelectedPlan, onNext, onBack }) {
  // Filter plans by coaching choice
  const relevantPlans = plans.filter((p) =>
    coachingChoice === "ai_expert" ? p.type === "premium" : (p.type === "module" || p.type === "pack")
  );
  useEffect(() => {
    if (!selectedPlan && relevantPlans.length > 0) {
      const def = relevantPlans.find((p) => p.highlight) || relevantPlans[0];
      setSelectedPlan(def);
    }
    // eslint-disable-next-line
  }, [coachingChoice, plans]);

  return (
    <div className="py-6">
      <p className="small-caps text-gold-600">Étape 5 · Tarif</p>
      <h2 className="font-heading text-4xl lg:text-5xl font-semibold mt-3 text-ink-900">
        Votre investissement.
      </h2>
      <p className="mt-3 text-stone-600">
        Paiement <strong>Mobile Money</strong> — Orange Money, Wave, MTN. Aucun engagement, accès à vie au module.
      </p>

      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-4">
        {relevantPlans.map((p) => {
          const selected = selectedPlan?.id === p.id;
          return (
            <motion.button
              key={p.id}
              whileHover={{ y: -3 }}
              onClick={() => setSelectedPlan(p)}
              data-testid={`diag-plan-${p.type}`}
              className={`text-left p-7 rounded-2xl border-2 transition-all relative ${selected ? "border-gold-500 bg-gradient-to-br from-brand-50 to-gold-50 shadow-gold-glow" : "border-stone-200 bg-white hover:border-stone-300"}`}
            >
              {p.highlight && <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-gold-500 text-ink-900 text-[10px] font-bold tracking-wider">RECOMMANDÉ</div>}
              <p className="small-caps text-brand-700">{p.name}</p>
              <p className="font-heading text-4xl font-semibold mt-3 text-ink-900">{fmtFCFA(p.price_fcfa)}</p>
              <ul className="mt-5 space-y-2 text-sm">
                {(p.features || []).map((f, i) => (
                  <li key={i} className="flex gap-2 text-stone-700"><CheckCircle2 className="w-4 h-4 text-gold-600 shrink-0 mt-0.5" />{f}</li>
                ))}
              </ul>
            </motion.button>
          );
        })}
      </div>

      <div className="mt-10 flex items-center justify-between">
        <Button variant="ghost" onClick={onBack}><ArrowLeft className="w-4 h-4 mr-1" /> Retour</Button>
        <Button disabled={!selectedPlan} onClick={onNext} className="bg-ink-900 hover:bg-ink-800 text-white" data-testid="diag-pricing-next">
          Créer mon compte <ArrowRight className="w-4 h-4 ml-1" />
        </Button>
      </div>
    </div>
  );
}

function AuthStep({ user, login, onNext }) {
  const [phone, setPhone] = useState("+221");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [demoCode, setDemoCode] = useState("");
  const [stage, setStage] = useState("phone");
  const [loading, setLoading] = useState(false);

  useEffect(() => { if (user) onNext(); /* eslint-disable-next-line */ }, [user]);

  const sendOtp = async () => {
    setLoading(true);
    try {
      const r = await api.post("/auth/whatsapp/send-otp", { phone_whatsapp: phone, name });
      setDemoCode(r.data.demo_code);
      setStage("code");
    } catch (e) { toast.error(e?.response?.data?.detail || "Erreur"); }
    finally { setLoading(false); }
  };
  const verifyOtp = async () => {
    setLoading(true);
    try {
      const r = await api.post("/auth/whatsapp/verify", { phone_whatsapp: phone, code });
      login(r.data.token, r.data.user);
      toast.success("Compte créé !");
      onNext();
    } catch (e) { toast.error(e?.response?.data?.detail || "Code incorrect"); }
    finally { setLoading(false); }
  };

  return (
    <div className="max-w-md mx-auto py-8">
      <p className="small-caps text-gold-600">Étape 6 · Inscription</p>
      <h2 className="font-heading text-4xl font-semibold mt-3 text-ink-900">Créez votre compte.</h2>
      <p className="mt-3 text-stone-600">Connexion par WhatsApp — aucun mot de passe à retenir.</p>

      <Card className="mt-8 p-7 bg-white border-stone-200">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-brand-100 to-gold-100 flex items-center justify-center"><MessageCircle className="w-5 h-5 text-brand-700" /></div>
          <p className="font-medium text-ink-900">Connexion WhatsApp</p>
        </div>
        {stage === "phone" ? (
          <>
            <div className="space-y-3">
              <div>
                <Label>Votre prénom</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Aïssatou" className="mt-1.5" data-testid="diag-auth-name" />
              </div>
              <div>
                <Label>Numéro WhatsApp (avec indicatif)</Label>
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+221 77 000 00 00" className="mt-1.5" data-testid="diag-auth-phone" />
              </div>
            </div>
            <Button onClick={sendOtp} disabled={loading || phone.length < 6} className="mt-5 w-full bg-ink-900 hover:bg-ink-800 text-white h-11" data-testid="diag-auth-send-otp">
              {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <MessageCircle className="w-4 h-4 mr-2" />}
              Recevoir mon code
            </Button>
          </>
        ) : (
          <>
            <Alert className="bg-gold-50 border-gold-200 mb-4">
              <AlertDescription className="text-gold-900 text-xs">
                <span className="font-semibold">Mode démo :</span> votre code est <span className="font-mono text-base ml-1">{demoCode}</span>
              </AlertDescription>
            </Alert>
            <Label>Code à 6 chiffres</Label>
            <Input
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              maxLength={6}
              className="mt-1.5 text-center text-2xl tracking-widest font-mono h-14"
              data-testid="diag-auth-code"
            />
            <Button onClick={verifyOtp} disabled={loading || code.length !== 6} className="mt-4 w-full bg-ink-900 hover:bg-ink-800 text-white h-11" data-testid="diag-auth-verify">
              {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Valider
            </Button>
          </>
        )}
      </Card>
    </div>
  );
}

function PaymentStep({ plan, profile, onNext, onBack }) {
  const [method, setMethod] = useState("orange_money");
  const [paying, setPaying] = useState(false);
  const pay = async () => {
    setPaying(true);
    setTimeout(async () => { await onNext(); setPaying(false); }, 1500);
  };
  return (
    <div className="max-w-xl mx-auto py-8">
      <p className="small-caps text-gold-600">Étape 7 · Paiement</p>
      <h2 className="font-heading text-4xl font-semibold mt-3 text-ink-900">Dernière étape.</h2>
      <p className="mt-3 text-stone-600">Paiement sécurisé Mobile Money. Mode démo : aucun débit réel.</p>

      <Card className="mt-8 p-7 bg-white border-stone-200">
        <div className="flex items-center justify-between pb-5 border-b border-stone-100">
          <div>
            <p className="small-caps">Plan choisi</p>
            <p className="font-heading text-xl font-semibold mt-1 text-ink-900">{plan?.name}</p>
            {profile?.recommended_module && <p className="text-xs text-stone-500 mt-0.5">Module : {profile.recommended_module.title}</p>}
          </div>
          <p className="font-heading text-3xl font-semibold text-ink-900">{plan ? fmtFCFA(plan.price_fcfa) : "—"}</p>
        </div>

        <div className="mt-5">
          <p className="small-caps mb-3">Méthode</p>
          <div className="grid grid-cols-3 gap-2">
            {[
              { v: "orange_money", l: "Orange Money", c: "from-orange-500 to-orange-700" },
              { v: "wave", l: "Wave", c: "from-blue-500 to-blue-700" },
              { v: "mtn", l: "MTN MoMo", c: "from-yellow-500 to-yellow-700" },
            ].map((m) => (
              <button
                key={m.v}
                onClick={() => setMethod(m.v)}
                data-testid={`diag-pay-method-${m.v}`}
                className={`p-3 rounded-lg border-2 text-xs font-medium transition-all ${method === m.v ? "border-brand-600 bg-brand-50" : "border-stone-200 bg-white hover:border-stone-300"}`}
              >
                <div className={`w-full h-6 rounded mb-1.5 bg-gradient-to-r ${m.c} opacity-80`} />
                {m.l}
              </button>
            ))}
          </div>
        </div>

        <Button onClick={pay} disabled={paying || !plan} className="mt-6 w-full bg-gradient-to-r from-brand-700 to-brand-800 hover:from-brand-800 hover:to-brand-900 text-white h-12" data-testid="diag-pay-confirm">
          {paying ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Paiement en cours…</> : <><Smartphone className="w-4 h-4 mr-2" /> Payer {plan ? fmtFCFA(plan.price_fcfa) : ""}</>}
        </Button>
        <p className="text-xs text-stone-500 mt-3 text-center">🔒 Paiement sécurisé · mode démo (aucun débit réel)</p>
      </Card>
      <div className="mt-6 flex justify-start">
        <Button variant="ghost" onClick={onBack}><ArrowLeft className="w-4 h-4 mr-1" /> Retour</Button>
      </div>
    </div>
  );
}

function OnboardingStep({ profile, coachingChoice, onFinish }) {
  const isExpert = coachingChoice === "ai_expert";
  return (
    <div className="py-8 text-center">
      <ConfettiBurst trigger duration={4000} />
      <div className="inline-flex justify-center mb-4">
        <Layla state="celebration" size={200} message={isExpert ? "Bienvenue dans le parcours Premium OKANI !" : "Bienvenue dans votre parcours ELLIA !"} bubblePosition="bottom" />
      </div>
      <p className="small-caps text-gold-600 mt-4">Bienvenue à bord</p>
      <h2 className="font-heading text-5xl font-semibold mt-3 text-ink-900">
        Voici comment <span className="text-shimmer-gold italic">ça va se passer</span>.
      </h2>

      <div className="mt-10 max-w-2xl mx-auto text-left space-y-4">
        {(isExpert ? [
          { d: "Aujourd'hui", t: "Premier exercice", c: "Vous démarrez J1 du module — exercice de 25 min." },
          { d: "Jour 14", t: "Visio coaching #1", c: "Votre coach OKANI valide votre passage et ajuste les exercices restants." },
          { d: "Jour 28", t: "Visio finale + Certification", c: "Évaluation finale + remise officielle du certificat OKANI." },
          { d: "Au quotidien", t: "Feedback IA", c: "Jana analyse chaque exercice : score, forces, axes d'amélioration." },
        ] : [
          { d: "Aujourd'hui", t: "Premier exercice", c: "Vous démarrez J1 du module — exercice de 25 min." },
          { d: "Chaque jour", t: "25 min de pratique", c: "Accueil → échauffement → exercice → enregistrement → feedback IA." },
          { d: "Jour 14", t: "Mini-test IA", c: "Validation intermédiaire automatique. Seuil : 70/100." },
          { d: "Jour 28", t: "Évaluation finale IA", c: "Test final 5 min. Vous obtenez votre badge ELLIA." },
        ]).map((s, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 + i * 0.15 }}
            className="flex gap-4 p-5 rounded-xl bg-white border border-stone-200"
          >
            <div className="w-20 flex-shrink-0">
              <p className="font-mono text-xs text-brand-700">{s.d}</p>
            </div>
            <div className="flex-1">
              <p className="font-heading text-lg font-semibold text-ink-900">{s.t}</p>
              <p className="text-sm text-stone-600 mt-0.5">{s.c}</p>
            </div>
          </motion.div>
        ))}
      </div>

      <Button onClick={onFinish} size="lg" className="mt-12 bg-gradient-to-r from-brand-700 to-brand-800 hover:from-brand-800 hover:to-brand-900 text-white h-12 px-8" data-testid="diag-finish">
        Accéder à mon espace <ArrowRight className="w-4 h-4 ml-2" />
      </Button>
    </div>
  );
}
