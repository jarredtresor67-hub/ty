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
import JanaWave from "@/components/JanaWave";
import {
  ArrowRight, ArrowLeft, Video, CheckCircle2, Sparkles, Loader2, Smartphone,
  MessageCircle, Bot, Clock, Briefcase, GraduationCap, Presentation, ScrollText
} from "lucide-react";
import { toast } from "sonner";

const transition = { duration: 0.5, ease: [0.22, 1, 0.36, 1] };
const slideIn = {
  hidden: { opacity: 0, x: 30 },
  show: { opacity: 1, x: 0, transition },
  exit: { opacity: 0, x: -30, transition: { duration: 0.3 } },
};

const STEPS = ["welcome", "context", "recommend", "explain", "auth", "payment", "ready"];

const ICONS = {
  entretien: Briefcase,
  soutenance: GraduationCap,
  presentation: Presentation,
  jury: ScrollText,
};

export default function TestJourney() {
  const nav = useNavigate();
  const { user, login, refreshUser } = useAuth();
  const [step, setStep] = useState(0);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [recommendation, setRecommendation] = useState(null);

  useEffect(() => {
    api.get("/test-journey/questions").then((r) => setQuestions(r.data.questions || []));
  }, []);

  const next = () => setStep((s) => Math.min(s + 1, STEPS.length - 1));
  const back = () => setStep((s) => Math.max(0, s - 1));
  const current = STEPS[step];

  return (
    <div className="min-h-screen bg-ink-900 text-white relative overflow-hidden">
      <div className="absolute inset-0 bg-aurora opacity-50 animate-aurora-shift" />
      <header className="relative z-20 bg-ink-900/60 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <button onClick={() => nav("/")} className="text-sm text-stone-400 hover:text-white flex items-center gap-1" data-testid="test-exit">
            <ArrowLeft className="w-4 h-4" /> Quitter
          </button>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs text-gold-400">{step + 1} / {STEPS.length}</span>
            <div className="w-32 h-1 bg-white/10 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-gold-500 to-brand-500"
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
            {current === "welcome" && <WelcomeTest onNext={next} />}
            {current === "context" && (
              <ContextStep
                questions={questions}
                answers={answers}
                setAnswers={setAnswers}
                onNext={async () => {
                  try {
                    const payload = { answers: Object.entries(answers).map(([k, v]) => ({ question_id: k, value: v })) };
                    const r = await api.post("/test-journey/recommend", payload);
                    setRecommendation(r.data);
                    next();
                  } catch { toast.error("Erreur"); }
                }}
                onBack={back}
              />
            )}
            {current === "recommend" && (
              <RecommendStep recommendation={recommendation} onNext={next} onBack={back} />
            )}
            {current === "explain" && (
              <ExplainStep onNext={next} onBack={back} />
            )}
            {current === "auth" && (
              <AuthStepDark user={user} login={login} onNext={next} />
            )}
            {current === "payment" && (
              <PaymentStepDark
                test={recommendation?.recommended_test}
                onNext={async () => {
                  if (recommendation?.recommended_test?.id) {
                    try {
                      await api.post("/payments/checkout", {
                        item_type: "test",
                        item_id: recommendation.recommended_test.id,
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
            {current === "ready" && (
              <ReadyStep
                test={recommendation?.recommended_test}
                onStart={async () => {
                  try {
                    const r = await api.post(`/tests/${recommendation.recommended_test.id}/start`);
                    nav(`/tests/session/${r.data.id}`);
                  } catch (e) {
                    toast.error(e?.response?.data?.detail || "Impossible de démarrer");
                  }
                }}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}

function WelcomeTest({ onNext }) {
  return (
    <div className="text-center py-12">
      <div className="inline-flex justify-center mb-6"><JanaWave size={140} active tone="dark" /></div>
      <p className="small-caps text-gold-400">Parcours test grandeur nature</p>
      <h1 className="font-heading text-5xl lg:text-6xl font-semibold tracking-tighter mt-3 text-white">
        Sous pression.<br />
        <span className="text-shimmer-gold italic">Comme en vrai.</span>
      </h1>
      <p className="mt-6 text-stone-300 text-lg max-w-xl mx-auto leading-relaxed">
        Vous avez un oral imminent. Pas de temps pour 28 jours de formation. Faites une simulation grandeur nature
        avec Jana — votre <strong className="text-white">interlocutrice IA</strong> qui interagit en temps réel.
      </p>
      <Button onClick={onNext} size="lg" className="mt-12 bg-gold-500 hover:bg-gold-600 text-ink-900 font-semibold h-12 px-8" data-testid="test-start">
        Commencer <ArrowRight className="w-4 h-4 ml-2" />
      </Button>
    </div>
  );
}

function ContextStep({ questions, answers, setAnswers, onNext, onBack }) {
  const [idx, setIdx] = useState(0);
  if (!questions.length) return <div className="text-center text-stone-400 py-12">Chargement…</div>;
  const q = questions[idx];
  const v = answers[q.id];
  return (
    <div className="max-w-2xl mx-auto py-8">
      <p className="small-caps text-gold-400">Étape 1 · Votre contexte</p>
      <h2 className="font-heading text-3xl lg:text-4xl font-semibold mt-3 text-white">{q.label}</h2>
      <p className="text-xs text-stone-400 mt-2">Question {idx + 1} / {questions.length}</p>
      <div className="mt-8 space-y-3">
        {q.options.map((opt) => {
          const selected = v === opt;
          return (
            <motion.button
              key={opt}
              whileTap={{ scale: 0.98 }}
              onClick={() => setAnswers({ ...answers, [q.id]: opt })}
              data-testid={`test-ctx-${q.id}-${opt.replace(/[^a-z0-9]/gi, "")}`}
              className={`w-full text-left p-5 rounded-xl border-2 transition-all ${
                selected ? "border-gold-500 bg-gold-500/10 shadow-gold-glow" : "border-white/10 bg-ink-800/50 hover:border-white/30"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`font-medium ${selected ? "text-gold-300" : "text-white"}`}>{opt}</span>
                {selected && <CheckCircle2 className="w-5 h-5 text-gold-400" />}
              </div>
            </motion.button>
          );
        })}
      </div>
      <div className="mt-10 flex items-center justify-between">
        <Button variant="ghost" onClick={idx === 0 ? onBack : () => setIdx(idx - 1)} className="text-stone-300 hover:text-white hover:bg-white/5">
          <ArrowLeft className="w-4 h-4 mr-1" /> Retour
        </Button>
        <Button
          disabled={!v}
          onClick={() => idx + 1 < questions.length ? setIdx(idx + 1) : onNext()}
          className="bg-gold-500 hover:bg-gold-600 text-ink-900 font-semibold"
          data-testid="test-ctx-next"
        >
          {idx + 1 < questions.length ? "Suivant" : "Voir ma recommandation"} <ArrowRight className="w-4 h-4 ml-1" />
        </Button>
      </div>
    </div>
  );
}

function RecommendStep({ recommendation, onNext, onBack }) {
  if (!recommendation?.recommended_test) {
    return <div className="text-center text-stone-300 py-12">Aucun test trouvé.</div>;
  }
  const t = recommendation.recommended_test;
  const Icon = ICONS[t.type] || Briefcase;
  return (
    <div className="py-6">
      <p className="small-caps text-gold-400">Étape 2 · Notre recommandation</p>
      <h2 className="font-heading text-4xl lg:text-5xl font-semibold mt-3 text-white">
        Le test fait pour vous.
      </h2>

      <Card className="mt-10 p-8 bg-gradient-to-br from-ink-800 to-ink-900 border-gold-500/30 relative overflow-hidden">
        <div className="absolute -right-20 -top-20 w-64 h-64 rounded-full bg-gold-500/10 blur-3xl" />
        <div className="relative">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-gold-500 to-gold-700 flex items-center justify-center">
              <Icon className="w-7 h-7 text-ink-900" />
            </div>
            <div>
              <p className="small-caps text-gold-400">{t.type.toUpperCase()}</p>
              <h3 className="font-heading text-3xl font-semibold mt-1 text-white">{t.title}</h3>
            </div>
          </div>
          <p className="mt-5 text-stone-300 leading-relaxed">{t.description}</p>
          {recommendation.urgency_msg && (
            <div className="mt-5 p-4 rounded-lg bg-gold-500/10 border border-gold-500/30">
              <div className="flex items-start gap-2 text-gold-200 text-sm">
                <Clock className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>{recommendation.urgency_msg}</span>
              </div>
            </div>
          )}
          <div className="mt-6 pt-5 border-t border-white/10 flex items-center justify-between">
            <div>
              <p className="small-caps text-stone-400">Durée du test</p>
              <p className="font-heading text-xl font-semibold text-white mt-1">{t.duration_min} min</p>
            </div>
            <div>
              <p className="small-caps text-stone-400">Tarif</p>
              <p className="font-heading text-2xl font-semibold text-gold-400 mt-1">{fmtFCFA(t.price_fcfa)}</p>
            </div>
          </div>
        </div>
      </Card>

      <div className="mt-10 flex items-center justify-between">
        <Button variant="ghost" onClick={onBack} className="text-stone-300 hover:text-white hover:bg-white/5"><ArrowLeft className="w-4 h-4 mr-1" /> Retour</Button>
        <Button onClick={onNext} className="bg-gold-500 hover:bg-gold-600 text-ink-900 font-semibold" data-testid="test-rec-next">
          Comment ça se passe ? <ArrowRight className="w-4 h-4 ml-1" />
        </Button>
      </div>
    </div>
  );
}

function ExplainStep({ onNext, onBack }) {
  return (
    <div className="py-6">
      <p className="small-caps text-gold-400">Étape 3 · Comment ça se passe</p>
      <h2 className="font-heading text-4xl lg:text-5xl font-semibold mt-3 text-white">
        Une simulation <span className="text-shimmer-gold italic">vivante</span>.
      </h2>

      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-5">
        <Card className="p-7 bg-ink-800/60 border-white/10 backdrop-blur">
          <Video className="w-7 h-7 text-gold-400 mb-3" />
          <h3 className="font-heading text-xl font-semibold text-white">Test en vidéo</h3>
          <p className="mt-3 text-stone-300 text-sm leading-relaxed">
            Caméra activée. Posture, regard, gestuelle, voix : tout est analysé. Comme face à un vrai jury.
          </p>
        </Card>
        <Card className="p-7 bg-ink-800/60 border-white/10 backdrop-blur">
          <Bot className="w-7 h-7 text-gold-400 mb-3" />
          <h3 className="font-heading text-xl font-semibold text-white">Interlocuteur IA temps réel</h3>
          <p className="mt-3 text-stone-300 text-sm leading-relaxed">
            Jana pose les questions, écoute, relance, déstabilise si besoin. Ça vit. Ça réagit.
          </p>
        </Card>
      </div>

      <Card className="mt-5 p-7 bg-gradient-to-br from-brand-900/40 to-ink-900 border-brand-500/30">
        <p className="small-caps text-gold-400 mb-4">Déroulé</p>
        <ol className="space-y-4">
          {[
            "Connexion caméra + micro (5 secondes)",
            "Jana se présente et vous met en confiance",
            "3 questions ciblées selon votre contexte",
            "Vous répondez à chacune (1-2 min)",
            "Évaluation par 5 critères + rapport noté",
          ].map((s, i) => (
            <li key={i} className="flex gap-3 text-stone-200">
              <span className="font-mono text-xs text-gold-400 mt-1">0{i + 1}</span>
              <span>{s}</span>
            </li>
          ))}
        </ol>
      </Card>

      <div className="mt-10 flex items-center justify-between">
        <Button variant="ghost" onClick={onBack} className="text-stone-300 hover:text-white hover:bg-white/5"><ArrowLeft className="w-4 h-4 mr-1" /> Retour</Button>
        <Button onClick={onNext} className="bg-gold-500 hover:bg-gold-600 text-ink-900 font-semibold" data-testid="test-explain-next">
          Je m'inscris <ArrowRight className="w-4 h-4 ml-1" />
        </Button>
      </div>
    </div>
  );
}

function AuthStepDark({ user, login, onNext }) {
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
      <p className="small-caps text-gold-400">Étape 4 · Inscription</p>
      <h2 className="font-heading text-4xl font-semibold mt-3 text-white">Votre numéro WhatsApp.</h2>
      <p className="mt-3 text-stone-300">On vous envoie un code de connexion. Pas de mot de passe.</p>

      <Card className="mt-8 p-7 bg-ink-800/60 backdrop-blur border-white/10">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-gold-500 to-gold-700 flex items-center justify-center"><MessageCircle className="w-5 h-5 text-ink-900" /></div>
          <p className="font-medium text-white">Connexion WhatsApp</p>
        </div>
        {stage === "phone" ? (
          <>
            <div className="space-y-3">
              <div>
                <Label className="text-stone-300">Votre prénom</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Aïssatou" className="mt-1.5 bg-ink-900 border-white/20 text-white" data-testid="test-auth-name" />
              </div>
              <div>
                <Label className="text-stone-300">Numéro WhatsApp</Label>
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+221 77 000 00 00" className="mt-1.5 bg-ink-900 border-white/20 text-white" data-testid="test-auth-phone" />
              </div>
            </div>
            <Button onClick={sendOtp} disabled={loading || phone.length < 6} className="mt-5 w-full bg-gold-500 hover:bg-gold-600 text-ink-900 font-semibold h-11" data-testid="test-auth-send-otp">
              {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <MessageCircle className="w-4 h-4 mr-2" />}
              Recevoir mon code
            </Button>
          </>
        ) : (
          <>
            <Alert className="bg-gold-500/10 border-gold-500/30 mb-4">
              <AlertDescription className="text-gold-200 text-xs">
                <span className="font-semibold">Mode démo :</span> votre code est <span className="font-mono text-base ml-1 text-gold-300">{demoCode}</span>
              </AlertDescription>
            </Alert>
            <Label className="text-stone-300">Code à 6 chiffres</Label>
            <Input
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              maxLength={6}
              className="mt-1.5 text-center text-2xl tracking-widest font-mono h-14 bg-ink-900 border-white/20 text-white"
              data-testid="test-auth-code"
            />
            <Button onClick={verifyOtp} disabled={loading || code.length !== 6} className="mt-4 w-full bg-gold-500 hover:bg-gold-600 text-ink-900 font-semibold h-11" data-testid="test-auth-verify">
              {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Valider
            </Button>
          </>
        )}
      </Card>
    </div>
  );
}

function PaymentStepDark({ test, onNext, onBack }) {
  const [method, setMethod] = useState("orange_money");
  const [paying, setPaying] = useState(false);
  const pay = async () => {
    setPaying(true);
    setTimeout(async () => { await onNext(); setPaying(false); }, 1500);
  };
  return (
    <div className="max-w-xl mx-auto py-8">
      <p className="small-caps text-gold-400">Étape 5 · Paiement</p>
      <h2 className="font-heading text-4xl font-semibold mt-3 text-white">Validez votre test.</h2>
      <p className="mt-3 text-stone-300">Paiement Mobile Money — mode démo (aucun débit réel).</p>

      <Card className="mt-8 p-7 bg-ink-800/60 backdrop-blur border-white/10">
        <div className="flex items-center justify-between pb-5 border-b border-white/10">
          <div>
            <p className="small-caps text-stone-400">Test</p>
            <p className="font-heading text-xl font-semibold mt-1 text-white">{test?.title}</p>
          </div>
          <p className="font-heading text-3xl font-semibold text-gold-400">{test ? fmtFCFA(test.price_fcfa) : "—"}</p>
        </div>
        <div className="mt-5">
          <p className="small-caps text-stone-400 mb-3">Méthode</p>
          <div className="grid grid-cols-3 gap-2">
            {[
              { v: "orange_money", l: "Orange Money", c: "from-orange-500 to-orange-700" },
              { v: "wave", l: "Wave", c: "from-blue-500 to-blue-700" },
              { v: "mtn", l: "MTN MoMo", c: "from-yellow-500 to-yellow-700" },
            ].map((m) => (
              <button
                key={m.v}
                onClick={() => setMethod(m.v)}
                data-testid={`test-pay-method-${m.v}`}
                className={`p-3 rounded-lg border-2 text-xs font-medium transition-all ${method === m.v ? "border-gold-500 bg-gold-500/10 text-white" : "border-white/10 bg-ink-900/40 text-stone-300 hover:border-white/30"}`}
              >
                <div className={`w-full h-6 rounded mb-1.5 bg-gradient-to-r ${m.c} opacity-80`} />
                {m.l}
              </button>
            ))}
          </div>
        </div>
        <Button onClick={pay} disabled={paying || !test} className="mt-6 w-full bg-gold-500 hover:bg-gold-600 text-ink-900 font-semibold h-12" data-testid="test-pay-confirm">
          {paying ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Paiement en cours…</> : <><Smartphone className="w-4 h-4 mr-2" /> Payer {test ? fmtFCFA(test.price_fcfa) : ""}</>}
        </Button>
        <p className="text-xs text-stone-500 mt-3 text-center">🔒 Paiement sécurisé · mode démo</p>
      </Card>
      <div className="mt-6 flex justify-start">
        <Button variant="ghost" onClick={onBack} className="text-stone-300 hover:text-white hover:bg-white/5"><ArrowLeft className="w-4 h-4 mr-1" /> Retour</Button>
      </div>
    </div>
  );
}

function ReadyStep({ test, onStart }) {
  return (
    <div className="text-center py-12">
      <motion.div
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 200, damping: 20 }}
        className="inline-flex justify-center mb-6"
      >
        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-gold-500 to-gold-700 flex items-center justify-center shadow-gold-glow">
          <CheckCircle2 className="w-10 h-10 text-ink-900" />
        </div>
      </motion.div>
      <p className="small-caps text-gold-400">Tout est prêt</p>
      <h2 className="font-heading text-5xl font-semibold mt-3 text-white">
        Prenez votre <span className="text-shimmer-gold italic">souffle</span>.
      </h2>
      <p className="mt-6 text-stone-300 max-w-md mx-auto leading-relaxed">
        Vérifiez votre micro, votre caméra et votre éclairage. Quand vous êtes prêt·e, Jana vous attend.
      </p>
      <Button onClick={onStart} size="lg" className="mt-12 bg-gold-500 hover:bg-gold-600 text-ink-900 font-semibold h-12 px-8" data-testid="test-start-now">
        Démarrer le test maintenant <Sparkles className="w-4 h-4 ml-2" />
      </Button>
    </div>
  );
}
