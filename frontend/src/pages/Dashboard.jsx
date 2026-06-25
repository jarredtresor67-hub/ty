import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardShell from "@/components/DashboardShell";
import { api, fmtFCFA } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ArrowRight, Sparkles, Award, BookOpen, ClipboardCheck, TrendingUp } from "lucide-react";

export default function Dashboard() {
  const [data, setData] = useState(null);
  const nav = useNavigate();
  useEffect(() => {
    api.get("/dashboard").then((r) => setData(r.data));
  }, []);

  if (!data) return <DashboardShell title="Chargement…"><div className="text-stone-500">…</div></DashboardShell>;

  const { user, progress, next_exercise, average_score, exercises_done, recent_submissions, payments, test_sessions, recommendations } = data;

  return (
    <DashboardShell
      subtitle={`Bonjour ${user.name?.split(" ")[0] || "vous"}`}
      title={user.profile ? `Profil : ${user.profile.level}` : "Tableau de bord"}
    >
      {!user.diagnostic_done && (
        <Card className="p-6 mb-6 border-brand-700 bg-brand-50/50">
          <div className="flex items-start justify-between flex-wrap gap-4">
            <div>
              <p className="font-medium">Faites votre diagnostic pour personnaliser votre parcours.</p>
              <p className="text-sm text-stone-600 mt-1">2 minutes pour identifier votre blocage principal.</p>
            </div>
            <Button onClick={() => nav("/diagnostic")} className="bg-brand-700 hover:bg-brand-800 text-white" data-testid="dash-go-diag">
              Démarrer <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        </Card>
      )}

      {/* STATS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Card className="p-5 border-stone-200">
          <div className="flex items-center justify-between">
            <p className="small-caps">Score moyen</p>
            <TrendingUp className="w-4 h-4 text-brand-700" />
          </div>
          <p className="font-heading text-3xl font-semibold mt-2">{average_score}<span className="text-stone-300 text-base">/100</span></p>
        </Card>
        <Card className="p-5 border-stone-200">
          <div className="flex items-center justify-between">
            <p className="small-caps">Exercices faits</p>
            <BookOpen className="w-4 h-4 text-brand-700" />
          </div>
          <p className="font-heading text-3xl font-semibold mt-2">{exercises_done}</p>
        </Card>
        <Card className="p-5 border-stone-200">
          <div className="flex items-center justify-between">
            <p className="small-caps">Tests passés</p>
            <ClipboardCheck className="w-4 h-4 text-brand-700" />
          </div>
          <p className="font-heading text-3xl font-semibold mt-2">{(test_sessions || []).filter((t) => t.status === "completed").length}</p>
        </Card>
        <Card className="p-5 border-stone-200">
          <div className="flex items-center justify-between">
            <p className="small-caps">Profil</p>
            <Award className="w-4 h-4 text-brand-700" />
          </div>
          <p className="font-heading text-xl font-semibold mt-2">{user.profile?.level || "—"}</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* CURRENT MODULE & NEXT EX */}
        <Card className="lg:col-span-2 p-7 border-stone-200">
          {progress ? (
            <>
              <p className="small-caps text-brand-700">Module en cours</p>
              <h2 className="font-heading text-2xl font-semibold mt-2">{progress.module_title}</h2>
              <p className="text-sm text-stone-500 mt-1">{progress.module_theme}</p>
              <div className="mt-5 grid grid-cols-3 gap-4">
                <div>
                  <p className="small-caps">Progression</p>
                  <p className="font-heading text-xl font-semibold mt-1">{progress.percent}%</p>
                </div>
                <div>
                  <p className="small-caps">Jour</p>
                  <p className="font-heading text-xl font-semibold mt-1">J{progress.current_day}<span className="text-stone-300 text-sm">/28</span></p>
                </div>
                <div>
                  <p className="small-caps">Score moyen</p>
                  <p className="font-heading text-xl font-semibold mt-1">{progress.average_score}<span className="text-stone-300 text-sm">/100</span></p>
                </div>
              </div>
              <Progress value={progress.percent} className="mt-4 h-1.5" />
              {next_exercise && (
                <div className="mt-6 p-4 rounded-lg bg-stone-50 border border-stone-200 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-stone-500">Prochain exercice</p>
                    <p className="font-medium mt-0.5">{next_exercise.title}</p>
                  </div>
                  <Button onClick={() => nav(`/exercices/${next_exercise.id}`)} className="bg-stone-950 text-white hover:bg-stone-800" data-testid="dash-next-exo">
                    Démarrer <ArrowRight className="w-4 h-4 ml-1" />
                  </Button>
                </div>
              )}
            </>
          ) : (
            <>
              <p className="small-caps text-brand-700">Aucun module en cours</p>
              <h2 className="font-heading text-2xl font-semibold mt-2">Démarrez un module</h2>
              <p className="text-stone-600 mt-2">Faites votre diagnostic ou explorez le catalogue des 8 modules.</p>
              <div className="mt-4 flex gap-3 flex-wrap">
                <Button onClick={() => nav("/diagnostic")} className="bg-brand-700 hover:bg-brand-800 text-white" data-testid="dash-empty-diag">Diagnostic</Button>
                <Button variant="outline" onClick={() => nav("/modules")} data-testid="dash-empty-modules">Voir modules</Button>
              </div>
            </>
          )}
        </Card>

        {/* AI RECOS */}
        <Card className="p-7 bg-stone-950 text-stone-50 border-stone-950">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-4 h-4 text-brand-500" />
            <p className="small-caps text-brand-500">Recommandations Jana</p>
          </div>
          <ul className="space-y-4">
            {recommendations.map((r, i) => (
              <li key={i} className="flex gap-3 text-sm text-stone-200">
                <span className="font-mono text-xs text-stone-500 pt-0.5">0{i + 1}</span>
                <span className="leading-relaxed">{r}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {/* RECENT SUBMISSIONS */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6 border-stone-200">
          <p className="small-caps mb-4">Derniers exercices</p>
          {recent_submissions.length === 0 ? (
            <p className="text-sm text-stone-500">Aucun exercice encore. Démarrez un module !</p>
          ) : (
            <ul className="space-y-3">
              {recent_submissions.slice(0, 6).map((s) => (
                <li key={s.id} className="flex items-center justify-between border-b border-stone-100 pb-2 last:border-0">
                  <div>
                    <p className="text-sm font-medium">Jour {s.day}</p>
                    <p className="text-xs text-stone-500">{new Date(s.created_at).toLocaleDateString("fr-FR")}</p>
                  </div>
                  <span className={`font-mono text-sm font-semibold ${s.score >= 70 ? "text-forest-700" : s.score >= 50 ? "text-brand-700" : "text-stone-500"}`}>
                    {s.score}/100
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card className="p-6 border-stone-200">
          <p className="small-caps mb-4">Paiements</p>
          {payments.length === 0 ? (
            <p className="text-sm text-stone-500">Aucun paiement.</p>
          ) : (
            <ul className="space-y-3">
              {payments.slice(0, 6).map((p) => (
                <li key={p.id} className="flex items-center justify-between border-b border-stone-100 pb-2 last:border-0">
                  <div>
                    <p className="text-sm font-medium">{p.item_title}</p>
                    <p className="text-xs text-stone-500">{p.method} · {new Date(p.created_at).toLocaleDateString("fr-FR")}</p>
                  </div>
                  <span className="font-mono text-sm">{fmtFCFA(p.amount_fcfa)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </DashboardShell>
  );
}
