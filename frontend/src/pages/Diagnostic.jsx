import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import PublicHeader from "@/components/PublicHeader";
import Footer from "@/components/Footer";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { ArrowRight, ArrowLeft, Sparkles } from "lucide-react";
import { toast } from "sonner";

export default function Diagnostic() {
  const [questions, setQuestions] = useState([]);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const { user, refreshUser } = useAuth();
  const nav = useNavigate();

  useEffect(() => {
    api.get("/diagnostic/questions").then((r) => setQuestions(r.data.questions || []));
  }, []);

  if (questions.length === 0) {
    return (
      <div className="min-h-screen bg-stone-50">
        <PublicHeader />
        <div className="max-w-2xl mx-auto px-6 py-24 text-center text-stone-500">Chargement…</div>
      </div>
    );
  }

  const q = questions[step];
  const total = questions.length;
  const setAnswer = (val) => setAnswers((a) => ({ ...a, [q.id]: val }));

  const canNext = answers[q.id] !== undefined && answers[q.id] !== "";

  const submit = async () => {
    if (!user) {
      toast.info("Connectez-vous pour enregistrer votre diagnostic");
      localStorage.setItem("ellia_pending_diag", JSON.stringify(answers));
      nav("/connexion");
      return;
    }
    setLoading(true);
    try {
      const payload = { answers: Object.entries(answers).map(([qid, v]) => ({ question_id: qid, value: v })) };
      const r = await api.post("/diagnostic/submit", payload);
      setResult(r.data);
      await refreshUser();
    } catch (err) {
      toast.error("Erreur lors du diagnostic");
    } finally { setLoading(false); }
  };

  if (result) {
    const p = result.profile;
    const m = result.recommended_module;
    return (
      <div className="min-h-screen bg-stone-50 grain">
        <PublicHeader />
        <div className="max-w-3xl mx-auto px-6 py-16">
          <p className="small-caps text-brand-700">Votre diagnostic</p>
          <h1 className="font-heading text-4xl lg:text-5xl font-semibold mt-3">Profil : {p.level}</h1>
          <p className="mt-4 text-stone-600 text-lg">{p.label}</p>
          <Card className="mt-8 p-8 bg-white border-stone-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="small-caps">Score global</p>
                <div className="font-heading text-6xl font-semibold mt-2">{p.score}<span className="text-stone-300 text-3xl">/100</span></div>
              </div>
              <Sparkles className="w-10 h-10 text-brand-700" />
            </div>
            <div className="mt-6 h-2 bg-stone-100 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-brand-500 to-brand-700" style={{ width: `${p.score}%` }} />
            </div>
            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="small-caps mb-1">Blocage principal</p>
                <p className="font-medium">{p.primary_blocker || "Non précisé"}</p>
              </div>
              <div>
                <p className="small-caps mb-1">Module recommandé</p>
                <p className="font-medium">{m?.title || "Module 4 — Structure du discours"}</p>
              </div>
            </div>
          </Card>
          {m && (
            <Card className="mt-6 p-8 bg-stone-950 text-stone-50 border-stone-950">
              <p className="small-caps text-brand-500">Recommandation</p>
              <h2 className="font-heading text-2xl font-semibold mt-2">{m.title}</h2>
              <p className="mt-3 text-stone-300">{m.description}</p>
              <div className="mt-6 flex flex-col sm:flex-row gap-3">
                <Button
                  className="bg-brand-500 hover:bg-brand-600 text-stone-950"
                  onClick={() => nav(`/modules/${m.id}`)}
                  data-testid="diag-go-module"
                >
                  Voir le module <ArrowRight className="ml-2 w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  className="border-stone-700 text-stone-50 hover:bg-stone-900"
                  onClick={() => nav("/espace")}
                  data-testid="diag-go-dashboard"
                >
                  Mon tableau de bord
                </Button>
              </div>
            </Card>
          )}
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50 grain">
      <PublicHeader />
      <div className="max-w-2xl mx-auto px-6 py-12 lg:py-16">
        <div className="flex items-center justify-between mb-8">
          <span className="small-caps">Question {step + 1} / {total}</span>
          <button
            type="button"
            className="text-xs text-stone-500 hover:text-stone-900"
            onClick={() => nav("/")}
            data-testid="diag-cancel"
          >Annuler</button>
        </div>
        <div className="h-1 bg-stone-200 rounded-full overflow-hidden mb-12">
          <div className="h-full bg-brand-700 transition-all" style={{ width: `${((step) / total) * 100}%` }} />
        </div>
        <h1 className="font-heading text-3xl lg:text-4xl font-semibold tracking-tight" data-testid={`diag-q-${q.id}`}>
          {q.label}
        </h1>

        <div className="mt-10">
          {q.type === "single" && (
            <div className="space-y-3">
              {q.options.map((opt) => {
                const selected = answers[q.id] === opt;
                return (
                  <button
                    key={opt}
                    onClick={() => setAnswer(opt)}
                    data-testid={`diag-opt-${q.id}-${opt.replace(/[^a-z0-9]/gi, "")}`}
                    className={`w-full text-left px-5 py-4 rounded-lg border transition-all ${
                      selected
                        ? "border-brand-700 bg-brand-50 text-stone-950"
                        : "border-stone-200 bg-white hover:border-stone-300"
                    }`}
                  >
                    <span className="font-medium">{opt}</span>
                  </button>
                );
              })}
            </div>
          )}
          {q.type === "scale" && (
            <div className="mt-6 px-2">
              <Slider
                value={[answers[q.id] || q.min]}
                onValueChange={(v) => setAnswer(v[0])}
                min={q.min}
                max={q.max}
                step={1}
                data-testid={`diag-scale-${q.id}`}
              />
              <div className="mt-6 flex items-center justify-between text-sm text-stone-500">
                <span>{q.min}</span>
                <span className="font-heading text-4xl font-semibold text-stone-950">{answers[q.id] || q.min}</span>
                <span>{q.max}</span>
              </div>
            </div>
          )}
        </div>

        <div className="mt-12 flex items-center justify-between">
          <Button
            variant="ghost"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0}
            data-testid="diag-prev"
          >
            <ArrowLeft className="w-4 h-4 mr-1" /> Précédent
          </Button>
          {step < total - 1 ? (
            <Button
              onClick={() => setStep((s) => s + 1)}
              disabled={!canNext}
              className="bg-brand-700 hover:bg-brand-800 text-white"
              data-testid="diag-next"
            >
              Suivant <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
          ) : (
            <Button
              onClick={submit}
              disabled={!canNext || loading}
              className="bg-brand-700 hover:bg-brand-800 text-white"
              data-testid="diag-submit"
            >
              Voir mon profil <Sparkles className="w-4 h-4 ml-2" />
            </Button>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
}
