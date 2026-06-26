import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardShell from "@/components/DashboardShell";
import { api, fmtFCFA } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ArrowRight, Sparkles, Award, BookOpen, ClipboardCheck, TrendingUp, Flame } from "lucide-react";
import Layla from "@/components/Layla";
import { LevelProgressRing, StreakBadge } from "@/components/Gamification";
import { motion } from "framer-motion";

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [game, setGame] = useState(null);
  const nav = useNavigate();
  useEffect(() => {
    api.get("/dashboard").then((r) => setData(r.data));
    api.get("/gamification/me").then((r) => setGame(r.data));
  }, []);

  if (!data) return <DashboardShell title="Chargement…"><div className="text-stone-500">…</div></DashboardShell>;

  const { user, progress, next_exercise, average_score, exercises_done, recent_submissions, payments, test_sessions, recommendations } = data;
  const laylaState = !user.diagnostic_done ? "welcome" : (game?.streak >= 3 ? "encouragement" : "recommendation");

  return (
    <DashboardShell
      subtitle={`Bonjour ${user.name?.split(" ")[0] || "vous"}`}
      title={user.profile ? `Profil : ${user.profile.level}` : "Tableau de bord"}
    >
      {/* HERO with Layla + Level */}
      <Card className="p-7 mb-6 border-brand-200 bg-gradient-to-br from-white via-brand-50/30 to-gold-50/30 overflow-hidden relative">
        <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-gold-100/40 blur-2xl" />
        <div className="relative flex flex-col md:flex-row gap-6 items-center md:items-start">
          <Layla state={laylaState} size={140} message={game?.encouragement || "Bienvenue dans votre espace."} bubblePosition="right" />
          <div className="ml-auto flex flex-col md:flex-row items-center gap-6">
            {game && (
              <>
                <LevelProgressRing levelInfo={game.level} size={120} />
                <div className="text-center md:text-left">
                  <p className="small-caps text-brand-700">{game.level.current.name}</p>
                  <p className="font-heading text-2xl font-semibold text-ink-900">{game.xp} XP</p>
                  {game.level.next && (
                    <p className="text-xs text-stone-500 mt-0.5">{game.level.xp_to_next} XP pour {game.level.next.name}</p>
                  )}
                  {game.streak > 0 && <div className="mt-2"><StreakBadge days={game.streak} /></div>}
                </div>
              </>
            )}
          </div>
        </div>
      </Card>

      {!user.diagnostic_done && (
        <Card className="p-6 mb-6 border-brand-700 bg-brand-50/50">
          <div className="flex items-start justify-between flex-wrap gap-4">
            <div>
              <p className="font-medium">Faites votre diagnostic pour personnaliser votre parcours.</p>
              <p className="text-sm text-stone-600 mt-1">8 minutes pour identifier votre profil dominant.</p>
            </div>
            <Button onClick={() => nav("/parcours/diagnostic")} className="bg-brand-700 hover:bg-brand-800 text-white" data-testid="dash-go-diag">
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
            <p className="small-caps">Streak</p>
            <Flame className="w-4 h-4 text-orange-500" />
          </div>
          <p className="font-heading text-3xl font-semibold mt-2">{game?.streak || 0}<span className="text-stone-300 text-base"> {game?.streak === 1 ? "jour" : "jours"}</span></p>
        </Card>
        <Card className="p-5 border-stone-200">
          <div className="flex items-center justify-between">
            <p className="small-caps">Badges</p>
            <Award className="w-4 h-4 text-gold-600" />
          </div>
          <p className="font-heading text-3xl font-semibold mt-2">{game?.badges?.filter(b => b.earned).length || 0}<span className="text-stone-300 text-base">/{game?.badges?.length || 0}</span></p>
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
                <div className="mt-6 p-4 rounded-lg bg-gradient-to-r from-brand-50 to-gold-50 border border-brand-200 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-stone-500">Prochain exercice</p>
                    <p className="font-medium mt-0.5">{next_exercise.title}</p>
                  </div>
                  <Button onClick={() => nav(`/exercices/${next_exercise.id}`)} className="bg-ink-900 text-white hover:bg-ink-800" data-testid="dash-next-exo">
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
                <Button onClick={() => nav("/parcours/diagnostic")} className="bg-brand-700 hover:bg-brand-800 text-white" data-testid="dash-empty-diag">Diagnostic</Button>
                <Button variant="outline" onClick={() => nav("/modules")} data-testid="dash-empty-modules">Voir modules</Button>
              </div>
            </>
          )}
        </Card>

        {/* AI RECOS */}
        <Card className="p-7 bg-ink-900 text-stone-50 border-ink-900 relative overflow-hidden">
          <div className="absolute inset-0 bg-aurora opacity-30 pointer-events-none" />
          <div className="relative">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="w-4 h-4 text-gold-400" />
              <p className="small-caps text-gold-400">Recommandations Jana</p>
            </div>
            <ul className="space-y-4">
              {recommendations.map((r, i) => (
                <li key={i} className="flex gap-3 text-sm text-stone-200">
                  <span className="font-mono text-xs text-gold-400 pt-0.5">0{i + 1}</span>
                  <span className="leading-relaxed">{r}</span>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </div>

      {/* BADGES SHOWCASE */}
      {game && (
        <Card className="mt-6 p-7 border-stone-200">
          <div className="flex items-center justify-between mb-5">
            <p className="small-caps text-gold-700">Vos badges</p>
            <span className="text-xs text-stone-500">{game.badges.filter(b => b.earned).length}/{game.badges.length}</span>
          </div>
          <div className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-12 gap-3">
            {game.badges.map((b) => (
              <motion.div
                key={b.id}
                whileHover={{ scale: 1.1 }}
                className={`relative p-3 rounded-xl text-center transition-all ${b.earned ? "bg-gradient-to-br from-gold-100 to-brand-100 border-2 border-gold-400" : "bg-stone-50 border border-stone-200 opacity-40 grayscale"}`}
                title={`${b.name} — ${b.desc}`}
                data-testid={`badge-${b.id}`}
              >
                <div className="text-3xl">{b.icon}</div>
                <p className="text-[10px] mt-1 leading-tight font-medium text-ink-900">{b.name}</p>
              </motion.div>
            ))}
          </div>
        </Card>
      )}

      {/* RECENT SUBMISSIONS */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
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
                  <span className={`font-mono text-sm font-semibold ${s.score >= 70 ? "text-gold-700" : s.score >= 50 ? "text-brand-700" : "text-stone-500"}`}>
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
