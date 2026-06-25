import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Mic, Square, ArrowRight, ArrowLeft, RotateCcw, Send, Loader2, Award } from "lucide-react";
import { useRecorder } from "@/lib/useRecorder";
import JanaWave from "@/components/JanaWave";
import { toast } from "sonner";

export default function TestSession() {
  const { sessionId } = useParams();
  const nav = useNavigate();
  const [sess, setSess] = useState(null);
  const [step, setStep] = useState(0); // question index
  const [answers, setAnswers] = useState([]); // [{question, transcript, duration_sec}]
  const [draft, setDraft] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [evaluation, setEvaluation] = useState(null);
  const rec = useRecorder({ video: false });

  useEffect(() => {
    api.get(`/tests/sessions/${sessionId}`).then((r) => {
      setSess(r.data);
      if (r.data.evaluation) setEvaluation(r.data.evaluation);
    });
  }, [sessionId]);

  useEffect(() => {
    if (!rec.recording && rec.blob && step < (sess?.questions?.length || 0)) {
      setDraft((rec.transcript + " " + rec.interimTranscript).trim());
    }
  }, [rec.recording, rec.blob, rec.transcript, rec.interimTranscript, step, sess]);

  if (!sess) return <div className="min-h-screen flex items-center justify-center text-stone-500">Chargement…</div>;

  // === EVALUATION SCREEN ===
  if (evaluation) {
    const score = evaluation.global_score || 0;
    const crit = evaluation.criteria || {};
    return (
      <div className="min-h-screen bg-stone-50 grain">
        <div className="max-w-4xl mx-auto px-6 py-12">
          <p className="small-caps text-brand-700">Rapport final · {sess.test_title}</p>
          <h1 className="font-heading text-4xl lg:text-5xl font-semibold mt-3">Mention : {evaluation.grade}</h1>
          <Card className="mt-8 p-8 border-stone-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="small-caps">Score global</p>
                <p className="font-heading text-6xl font-semibold mt-2">{score}<span className="text-stone-300 text-3xl">/100</span></p>
              </div>
              <Award className="w-12 h-12 text-brand-700" />
            </div>
            <Progress value={score} className="mt-6 h-2" />
          </Card>

          <h2 className="font-heading text-2xl font-semibold mt-10 mb-4">Détail par critère</h2>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {[
              { k: "clarte", l: "Clarté" }, { k: "structure", l: "Structure" },
              { k: "vocabulaire", l: "Vocabulaire" }, { k: "presence", l: "Présence" },
              { k: "gestion_stress", l: "Gestion stress" },
            ].map((c) => (
              <Card key={c.k} className="p-5 text-center">
                <p className="small-caps">{c.l}</p>
                <p className="font-heading text-3xl font-semibold mt-2">{crit[c.k] ?? 0}<span className="text-stone-300 text-sm">/20</span></p>
                <Progress value={((crit[c.k] ?? 0) / 20) * 100} className="mt-2 h-1" />
              </Card>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-8">
            <Card className="p-6">
              <p className="small-caps text-forest-700 mb-3">Points forts</p>
              <ul className="space-y-2 text-sm">
                {(evaluation.strengths || []).map((s, i) => <li key={i}>• {s}</li>)}
              </ul>
            </Card>
            <Card className="p-6">
              <p className="small-caps text-brand-700 mb-3">Axes d'amélioration</p>
              <ul className="space-y-2 text-sm">
                {(evaluation.improvements || []).map((s, i) => <li key={i}>• {s}</li>)}
              </ul>
            </Card>
          </div>

          <Card className="mt-4 p-7 bg-stone-950 text-stone-50 border-stone-950">
            <p className="small-caps text-brand-500 mb-3">Synthèse Jana</p>
            <p className="leading-relaxed">{evaluation.final_report}</p>
          </Card>

          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <Button variant="outline" onClick={() => nav("/espace")} data-testid="test-back-dashboard">
              Retour au tableau de bord
            </Button>
            <Button onClick={() => nav("/tests")} className="bg-brand-700 hover:bg-brand-800 text-white" data-testid="test-other">
              Tenter un autre test <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // === QUESTION / RECORDING SCREEN ===
  const questions = sess.questions || [];
  const currentQ = questions[step];
  const done = answers.length;

  const saveAnswer = () => {
    if (!draft.trim()) { toast.error("Veuillez fournir une réponse"); return; }
    const next = [...answers, { question: currentQ, transcript: draft.trim(), duration_sec: rec.duration }];
    setAnswers(next);
    setDraft("");
    rec.reset();
    if (step + 1 < questions.length) setStep(step + 1);
    else finalize(next);
  };

  const finalize = async (allAnswers) => {
    setSubmitting(true);
    try {
      const r = await api.post(`/tests/sessions/${sessionId}/submit`, { answers: allAnswers });
      setEvaluation(r.data.evaluation);
    } catch {
      toast.error("Erreur lors de l'évaluation");
    } finally { setSubmitting(false); }
  };

  if (submitting) {
    return (
      <div className="min-h-screen bg-stone-950 text-stone-50 flex items-center justify-center">
        <div className="text-center">
          <JanaWave size={200} active tone="dark" />
          <p className="mt-6 small-caps text-brand-500">Jana évalue votre prestation…</p>
          <p className="mt-2 text-stone-300">Analyse multidimensionnelle de vos {answers.length} réponses</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-950 text-stone-50">
      <div className="max-w-3xl mx-auto px-6 py-8">
        <button onClick={() => nav("/tests")} className="text-sm text-stone-400 hover:text-stone-100 inline-flex items-center gap-1" data-testid="test-quit">
          <ArrowLeft className="w-4 h-4" /> Quitter le test
        </button>
        <div className="mt-6 flex items-center justify-between">
          <p className="small-caps text-brand-500">{sess.test_title}</p>
          <span className="text-sm font-mono">Question {step + 1} / {questions.length}</span>
        </div>
        <div className="mt-2 h-1 bg-stone-800 rounded-full overflow-hidden">
          <div className="h-full bg-brand-500" style={{ width: `${(done / questions.length) * 100}%` }} />
        </div>

        <Card className="mt-8 p-7 bg-stone-900 border-stone-800">
          <p className="small-caps text-stone-400">Question</p>
          <h2 className="font-heading text-2xl mt-3 leading-snug">{currentQ}</h2>
        </Card>

        <div className="mt-8 text-center">
          <div className="flex justify-center"><JanaWave size={150} active={rec.recording} tone="dark" /></div>
          <div className="mt-4 font-mono text-3xl font-semibold">
            {String(Math.floor(rec.duration / 60)).padStart(2, "0")}:{String(Math.floor(rec.duration % 60)).padStart(2, "0")}
          </div>
          <div className="mt-6 flex justify-center gap-3">
            {!rec.recording ? (
              <Button onClick={rec.start} className="bg-brand-500 hover:bg-brand-600 text-stone-950 h-11 px-6" data-testid="test-record-start">
                <Mic className="w-4 h-4 mr-2" /> Démarrer l'enregistrement
              </Button>
            ) : (
              <Button onClick={rec.stop} className="bg-brand-700 hover:bg-brand-800 text-white h-11 px-6" data-testid="test-record-stop">
                <Square className="w-4 h-4 mr-2" /> Arrêter
              </Button>
            )}
            {(rec.blob || draft) && !rec.recording && (
              <Button variant="outline" onClick={() => { rec.reset(); setDraft(""); }} className="border-stone-700 text-stone-100 hover:bg-stone-900" data-testid="test-record-reset">
                <RotateCcw className="w-4 h-4 mr-2" /> Refaire
              </Button>
            )}
          </div>
          {rec.error && <p className="text-red-400 text-sm mt-3">{rec.error}</p>}
        </div>

        <div className="mt-8">
          <p className="small-caps text-stone-400 mb-2">Votre réponse (transcription éditable)</p>
          <Textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={6}
            placeholder="Votre réponse apparaîtra ici pendant l'enregistrement…"
            className="bg-stone-900 border-stone-800 text-stone-100"
            data-testid="test-answer-textarea"
          />
        </div>

        <Button
          onClick={saveAnswer}
          disabled={draft.trim().length < 5 || rec.recording}
          className="mt-6 w-full bg-brand-500 hover:bg-brand-600 text-stone-950 h-11"
          data-testid="test-next-question"
        >
          {step + 1 < questions.length ? <>Question suivante <ArrowRight className="w-4 h-4 ml-2" /></> : <><Send className="w-4 h-4 mr-2" /> Soumettre et recevoir le rapport</>}
        </Button>
      </div>
    </div>
  );
}
