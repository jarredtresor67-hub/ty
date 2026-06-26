import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { ArrowLeft, Mic, Square, Video, RotateCcw, Send, Loader2, CheckCircle2, AlertCircle, Clock } from "lucide-react";
import { useRecorder } from "@/lib/useRecorder";
import JanaWave from "@/components/JanaWave";
import Layla from "@/components/Layla";
import { ConfettiBurst, LevelUpModal, BadgeUnlockToast, XPGainFloater } from "@/components/Gamification";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";

export default function Exercise() {
  const { id } = useParams();
  const nav = useNavigate();
  const [exo, setExo] = useState(null);
  const [phase, setPhase] = useState("brief"); // brief | warmup | record | review | feedback
  const [warmupSec, setWarmupSec] = useState(20);
  const [useVideo, setUseVideo] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [editTranscript, setEditTranscript] = useState("");

  const rec = useRecorder({ video: useVideo });

  useEffect(() => {
    api.get(`/exercises/${id}`).then((r) => setExo(r.data)).catch(() => toast.error("Exercice introuvable"));
  }, [id]);

  // warmup countdown
  useEffect(() => {
    if (phase !== "warmup") return;
    if (warmupSec <= 0) { setPhase("record"); return; }
    const t = setTimeout(() => setWarmupSec((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, warmupSec]);

  // when recording stops, move to review
  useEffect(() => {
    if (phase === "record" && !rec.recording && rec.blob) {
      setEditTranscript((rec.transcript + " " + rec.interimTranscript).trim());
      setPhase("review");
    }
  }, [rec.recording, rec.blob, rec.transcript, rec.interimTranscript, phase]);

  if (!exo) {
    return <div className="min-h-screen flex items-center justify-center text-stone-500">Chargement…</div>;
  }

  const startRecording = async () => {
    setWarmupSec(20);
    setPhase("warmup");
  };

  const submit = async () => {
    setSubmitting(true);
    try {
      // Upload recording in background (best-effort)
      let recordingId = null;
      if (rec.blob) {
        try {
          const fd = new FormData();
          fd.append("file", rec.blob, `exo-${id}.webm`);
          fd.append("context", `exercise_day_${exo.day}`);
          const up = await api.post("/recordings/upload", fd, { headers: { "Content-Type": "multipart/form-data" } });
          recordingId = up.data.id;
        } catch (e) { /* non-blocking */ }
      }
      const r = await api.post(`/exercises/${id}/submit`, {
        transcript: editTranscript,
        duration_sec: rec.duration,
        has_recording: !!rec.blob,
        recording_mime: rec.blob?.type,
      });
      setFeedback(r.data.feedback);
      setXpGained(r.data.xp_gained || 0);
      setNewBadges(r.data.new_badges || []);
      if (r.data.level_up) {
        // Fetch new level info for the modal
        try {
          const g = await api.get("/gamification/me");
          setLevelUp(g.data.level);
        } catch {}
      }
      if ((r.data.feedback?.score || 0) >= 75) {
        setShowConfetti(true);
      }
      if (r.data.new_badges?.length > 0) {
        setShownBadge(r.data.new_badges[0]);
      }
      await refreshUser();
      setPhase("feedback");
    } catch (err) {
      toast.error("Erreur lors de l'évaluation IA");
    } finally { setSubmitting(false); }
  };

  const retry = () => {
    rec.reset(); setEditTranscript(""); setFeedback(null); setPhase("brief");
  };

  // ========== FEEDBACK PHASE ==========
  if (phase === "feedback" && feedback) {
    const score = feedback.score || 0;
    const laylaState = score >= 85 ? "celebration" : score >= 70 ? "success" : score >= 50 ? "encouragement" : "error";
    return (
      <div className="min-h-screen bg-stone-50 grain">
        <ConfettiBurst trigger={showConfetti} />
        <XPGainFloater amount={xpGained} trigger={xpGained > 0} />
        <LevelUpModal open={!!levelUp} levelInfo={levelUp} onClose={() => setLevelUp(null)} />
        <BadgeUnlockToast badge={shownBadge} onDone={() => setShownBadge(null)} />
        <div className="max-w-3xl mx-auto px-6 py-10">
          <Link to={-1} onClick={(e) => { e.preventDefault(); nav(-1); }} className="text-sm text-stone-500 hover:text-stone-900 inline-flex items-center gap-1" data-testid="exo-back">
            <ArrowLeft className="w-4 h-4" /> Retour
          </Link>

          <div className="mt-6 flex flex-col md:flex-row items-center gap-6">
            <Layla state={laylaState} size={160} message={feedback.summary} bubblePosition="right" />
            <div className="flex-1">
              <p className="small-caps text-brand-700">Feedback IA</p>
              <h1 className="font-heading text-4xl lg:text-5xl font-semibold mt-2">{score}<span className="text-stone-300 text-2xl">/100</span></h1>
              {xpGained > 0 && (
                <div className="mt-2 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold-100 text-gold-900 text-sm font-semibold">
                  ✨ +{xpGained} XP
                </div>
              )}
            </div>
          </div>

          <Progress value={score} className="mt-6 h-2" />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
            <Card className="p-6">
              <p className="small-caps text-forest-700 mb-3">Points forts</p>
              <ul className="space-y-2 text-sm">
                {(feedback.strengths || []).map((s, i) => (
                  <li key={i} className="flex gap-2"><CheckCircle2 className="w-4 h-4 text-gold-600 shrink-0 mt-0.5" />{s}</li>
                ))}
              </ul>
            </Card>
            <Card className="p-6">
              <p className="small-caps text-brand-700 mb-3">Axes d'amélioration</p>
              <ul className="space-y-2 text-sm">
                {(feedback.weaknesses || []).map((s, i) => (
                  <li key={i} className="flex gap-2"><AlertCircle className="w-4 h-4 text-brand-700 shrink-0 mt-0.5" />{s}</li>
                ))}
              </ul>
            </Card>
          </div>
          <Card className="mt-4 p-6 bg-ink-900 text-white border-ink-800">
            <p className="small-caps text-gold-400 mb-3">Recommandations Jana</p>
            <ul className="space-y-3 text-sm">
              {(feedback.recommendations || []).map((s, i) => (
                <li key={i} className="flex gap-3">
                  <span className="font-mono text-xs text-gold-400 pt-0.5">0{i + 1}</span>
                  <span className="text-stone-200">{s}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 pt-4 border-t border-white/10 text-xs text-stone-400">
              Mots-parasites détectés : <span className="font-mono text-gold-400">{feedback.filler_words_detected ?? 0}</span>
            </div>
          </Card>

          {newBadges.length > 0 && (
            <Card className="mt-4 p-6 bg-gradient-to-br from-gold-50 to-brand-50 border-gold-300">
              <p className="small-caps text-gold-700 mb-3">Nouveaux badges débloqués 🎉</p>
              <div className="flex flex-wrap gap-3">
                {newBadges.map((b) => (
                  <div key={b.id} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white border border-gold-300">
                    <span className="text-2xl">{b.icon}</span>
                    <div>
                      <p className="font-semibold text-sm text-ink-900">{b.name}</p>
                      <p className="text-xs text-stone-500">{b.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <Button onClick={retry} variant="outline" className="border-stone-300" data-testid="exo-retry">
              <RotateCcw className="w-4 h-4 mr-2" /> Refaire l'exercice
            </Button>
            <Button onClick={() => nav(`/modules/${exo.module_id}`)} className="bg-brand-700 hover:bg-brand-800 text-white" data-testid="exo-next-day">
              Continuer le module
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // ========== BRIEF / WARMUP / RECORD / REVIEW ==========
  return (
    <div className="min-h-screen bg-stone-950 text-stone-50">
      <div className="max-w-3xl mx-auto px-6 py-8">
        <button onClick={() => nav(-1)} className="text-sm text-stone-400 hover:text-stone-100 inline-flex items-center gap-1" data-testid="exo-back">
          <ArrowLeft className="w-4 h-4" /> Quitter
        </button>
        <p className="small-caps text-brand-500 mt-6">Jour {exo.day} · {exo.kind === "final_test" ? "Évaluation finale" : exo.kind === "mini_test" ? "Mini-test" : "Exercice"}</p>
        <h1 className="font-heading text-3xl lg:text-4xl font-semibold mt-2">{exo.title}</h1>

        {phase === "brief" && (
          <div className="mt-10 space-y-6">
            <Card className="p-6 bg-stone-900 border-stone-800">
              <p className="small-caps mb-2 text-stone-400">Objectif</p>
              <p className="text-stone-100">{exo.objective}</p>
            </Card>
            <Card className="p-6 bg-stone-900 border-stone-800">
              <p className="small-caps mb-2 text-stone-400">Échauffement</p>
              <p className="text-stone-100">{exo.warmup}</p>
            </Card>
            <Card className="p-6 bg-stone-900 border-stone-800">
              <p className="small-caps mb-2 text-stone-400">Consigne</p>
              <p className="text-stone-100 leading-relaxed">{exo.prompt}</p>
            </Card>

            {!rec.supported && (
              <Card className="p-4 bg-amber-950/40 border-amber-900 text-amber-200 text-sm">
                Votre navigateur ne supporte pas l'enregistrement. Vous pouvez quand même soumettre une transcription manuelle.
              </Card>
            )}
            {!rec.speechSupported && rec.supported && (
              <Card className="p-4 bg-amber-950/40 border-amber-900 text-amber-200 text-sm">
                Transcription automatique non disponible sur ce navigateur. Vous pourrez éditer la transcription après l'enregistrement.
              </Card>
            )}

            <div className="flex flex-wrap gap-3">
              <Button variant={!useVideo ? "default" : "outline"} className={!useVideo ? "bg-brand-700 text-white" : "border-stone-700 text-stone-100 hover:bg-stone-900"} onClick={() => setUseVideo(false)} data-testid="exo-mode-audio">
                <Mic className="w-4 h-4 mr-1" /> Audio
              </Button>
              <Button variant={useVideo ? "default" : "outline"} className={useVideo ? "bg-brand-700 text-white" : "border-stone-700 text-stone-100 hover:bg-stone-900"} onClick={() => setUseVideo(true)} data-testid="exo-mode-video">
                <Video className="w-4 h-4 mr-1" /> Audio + Vidéo
              </Button>
            </div>

            <Button onClick={startRecording} size="lg" className="bg-brand-500 hover:bg-brand-600 text-stone-950 h-12 w-full md:w-auto" data-testid="exo-start-warmup">
              <Clock className="w-4 h-4 mr-2" /> Démarrer (20s d'échauffement)
            </Button>
          </div>
        )}

        {phase === "warmup" && (
          <div className="mt-10 text-center">
            <p className="small-caps text-brand-500">Échauffement</p>
            <p className="mt-4 text-stone-300 max-w-md mx-auto">{exo.warmup}</p>
            <div className="mt-12 font-mono text-7xl font-semibold">{warmupSec}<span className="text-stone-700 text-3xl">s</span></div>
            <Button variant="outline" className="mt-8 border-stone-700 text-stone-100 hover:bg-stone-900" onClick={() => setPhase("record")} data-testid="exo-skip-warmup">
              Passer directement à l'enregistrement
            </Button>
          </div>
        )}

        {phase === "record" && (
          <RecordPhase rec={rec} useVideo={useVideo} />
        )}

        {phase === "review" && (
          <div className="mt-10 space-y-6">
            <p className="small-caps text-brand-500">Relecture & soumission</p>
            <Card className="p-5 bg-stone-900 border-stone-800">
              {rec.previewUrl && useVideo && (
                <video src={rec.previewUrl} controls className="w-full max-h-72 rounded mb-4 bg-black" data-testid="exo-preview-video" />
              )}
              {rec.previewUrl && !useVideo && (
                <audio src={rec.previewUrl} controls className="w-full" data-testid="exo-preview-audio" />
              )}
              <p className="text-xs text-stone-400 mt-3">Durée : {rec.duration.toFixed(1)}s</p>
            </Card>
            <div>
              <p className="small-caps mb-2 text-stone-400">Transcription (modifiable)</p>
              <Textarea
                value={editTranscript}
                onChange={(e) => setEditTranscript(e.target.value)}
                placeholder="Écrivez ou corrigez votre prise de parole ici..."
                rows={8}
                className="bg-stone-900 border-stone-800 text-stone-100"
                data-testid="exo-transcript"
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <Button variant="outline" className="border-stone-700 text-stone-100 hover:bg-stone-900" onClick={retry} data-testid="exo-restart">
                <RotateCcw className="w-4 h-4 mr-2" /> Recommencer
              </Button>
              <Button
                onClick={submit}
                disabled={submitting || editTranscript.trim().length < 10}
                className="bg-brand-500 hover:bg-brand-600 text-stone-950 flex-1"
                data-testid="exo-submit"
              >
                {submitting ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Analyse IA en cours…</> : <><Send className="w-4 h-4 mr-2" /> Soumettre pour évaluation</>}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function RecordPhase({ rec, useVideo }) {
  useEffect(() => { if (!rec.recording) rec.start(); /* eslint-disable-next-line */ }, []);
  return (
    <div className="mt-10 text-center">
      <div className="flex flex-col items-center">
        <JanaWave size={200} active tone="dark" />
        <div className="mt-6 font-mono text-5xl font-semibold">
          {String(Math.floor(rec.duration / 60)).padStart(2, "0")}:{String(Math.floor(rec.duration % 60)).padStart(2, "0")}
        </div>
        <p className="small-caps text-brand-500 mt-2 flex items-center gap-2 justify-center">
          <span className="w-2 h-2 rounded-full bg-brand-500 animate-pulse" /> ENREGISTREMENT EN COURS
        </p>
      </div>
      <div className="mt-8 max-w-md mx-auto text-left bg-stone-900 border border-stone-800 rounded-lg p-5 min-h-[100px]">
        <p className="small-caps text-stone-500 mb-2">Transcription en direct</p>
        <p className="text-stone-200 leading-relaxed text-sm">
          {rec.transcript || <span className="text-stone-600">Parlez…</span>}
          <span className="text-stone-500"> {rec.interimTranscript}</span>
        </p>
      </div>
      {rec.error && <p className="mt-4 text-red-400 text-sm">{rec.error}</p>}
      <Button
        size="lg"
        onClick={rec.stop}
        className="mt-8 bg-brand-700 hover:bg-brand-800 text-white h-12 px-8"
        data-testid="exo-stop"
      >
        <Square className="w-4 h-4 mr-2" /> Arrêter l'enregistrement
      </Button>
    </div>
  );
}
