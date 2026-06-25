import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api, fmtFCFA } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import DashboardShell from "@/components/DashboardShell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { CheckCircle2, Lock, Play, Award, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function ModuleDetail() {
  const { id } = useParams();
  const [mod, setMod] = useState(null);
  const [paying, setPaying] = useState(false);
  const { refreshUser } = useAuth();
  const nav = useNavigate();

  const load = async () => {
    try {
      const r = await api.get(`/modules/${id}`);
      setMod(r.data);
    } catch {
      toast.error("Module introuvable");
    }
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [id]);

  const buy = async () => {
    setPaying(true);
    try {
      await api.post("/payments/checkout", { item_type: "module", item_id: id, method: "orange_money" });
      toast.success("Paiement validé (mode démo) — module débloqué !");
      await refreshUser();
      await load();
    } catch (err) {
      toast.error("Paiement échoué");
    } finally { setPaying(false); }
  };

  if (!mod) {
    return (
      <DashboardShell title="Chargement…">
        <div className="text-stone-500">Chargement du module…</div>
      </DashboardShell>
    );
  }

  const completed = mod.progress?.completed_days || [];
  const currentDay = mod.progress?.current_day || 1;

  return (
    <DashboardShell
      subtitle={`Module ${mod.number} · ${mod.theme}`}
      title={mod.title}
    >
      <Card className="p-7 mb-8 border-stone-200">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <p className="text-stone-600 leading-relaxed">{mod.description}</p>
            <div className="mt-6 grid grid-cols-3 gap-4">
              <div>
                <p className="small-caps">Progression</p>
                <p className="font-heading text-2xl font-semibold mt-1">{mod.progress?.percent || 0}%</p>
                <Progress value={mod.progress?.percent || 0} className="mt-2 h-1" />
              </div>
              <div>
                <p className="small-caps">Score moyen</p>
                <p className="font-heading text-2xl font-semibold mt-1">{mod.progress?.average_score || 0}<span className="text-stone-300">/100</span></p>
              </div>
              <div>
                <p className="small-caps">Jour actuel</p>
                <p className="font-heading text-2xl font-semibold mt-1">J{currentDay}<span className="text-stone-300">/28</span></p>
              </div>
            </div>
          </div>
          <div className="lg:border-l lg:pl-6 border-stone-200">
            <p className="small-caps">Accès</p>
            <p className="font-heading text-3xl font-semibold mt-2">{fmtFCFA(mod.price_fcfa)}</p>
            {mod.purchased ? (
              <div className="mt-3 inline-flex items-center gap-2 text-sm text-forest-700">
                <CheckCircle2 className="w-4 h-4" /> Module débloqué
              </div>
            ) : (
              <Button
                className="mt-3 w-full bg-brand-700 hover:bg-brand-800 text-white"
                onClick={buy}
                disabled={paying}
                data-testid="module-buy-btn"
              >
                {paying && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Débloquer ce module
              </Button>
            )}
            <p className="text-xs text-stone-500 mt-2">Paiement Mobile Money — mode démo</p>
          </div>
        </div>
      </Card>

      <h2 className="font-heading text-2xl font-semibold mb-5">Programme — 28 jours</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {(mod.exercises || []).map((e) => {
          const done = completed.includes(e.day);
          const isCurrent = e.day === currentDay;
          const locked = !mod.purchased && e.day > 1;
          const isMidTest = e.kind === "mini_test";
          const isFinal = e.kind === "final_test";
          return (
            <Card
              key={e.id}
              className={`p-4 border transition-all ${
                done ? "border-forest-500 bg-forest-50/40" :
                isCurrent ? "border-brand-700 shadow-md" :
                locked ? "border-stone-200 opacity-60" : "border-stone-200"
              }`}
              data-testid={`day-card-${e.day}`}
            >
              <div className="flex items-start justify-between">
                <span className="font-mono text-xs text-stone-500">J{String(e.day).padStart(2, "0")}</span>
                {done ? <CheckCircle2 className="w-4 h-4 text-forest-700" /> :
                  locked ? <Lock className="w-4 h-4 text-stone-400" /> :
                  isMidTest || isFinal ? <Award className="w-4 h-4 text-brand-700" /> :
                  <Play className="w-4 h-4 text-stone-400" />}
              </div>
              <h3 className="font-heading text-sm font-medium mt-2 leading-snug">{e.title}</h3>
              <p className="text-xs text-stone-500 mt-1 line-clamp-2">{e.objective}</p>
              {(isMidTest || isFinal) && (
                <span className="inline-block mt-2 px-2 py-0.5 text-[10px] font-semibold rounded bg-brand-700 text-white tracking-wider">
                  {isMidTest ? "MINI-TEST" : "FINAL"}
                </span>
              )}
              <Button
                size="sm"
                variant={isCurrent && !locked ? "default" : "outline"}
                className={`mt-3 w-full ${isCurrent && !locked ? "bg-stone-950 text-white hover:bg-stone-800" : ""}`}
                disabled={locked}
                onClick={() => nav(`/exercices/${e.id}`)}
                data-testid={`day-start-${e.day}`}
              >
                {done ? "Refaire" : locked ? "Verrouillé" : "Démarrer"}
              </Button>
            </Card>
          );
        })}
      </div>
    </DashboardShell>
  );
}
