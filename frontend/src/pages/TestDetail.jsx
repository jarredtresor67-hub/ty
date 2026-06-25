import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import PublicHeader from "@/components/PublicHeader";
import Footer from "@/components/Footer";
import { api, fmtFCFA } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckCircle2, Loader2, Smartphone, ArrowRight } from "lucide-react";
import { toast } from "sonner";

export default function TestDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { user, refreshUser } = useAuth();
  const [t, setT] = useState(null);
  const [paying, setPaying] = useState(false);
  const [starting, setStarting] = useState(false);
  const [method, setMethod] = useState("orange_money");

  useEffect(() => {
    api.get(`/tests/${id}`).then((r) => setT(r.data)).catch(() => toast.error("Test introuvable"));
  }, [id]);

  if (!t) {
    return (
      <div className="min-h-screen">
        <PublicHeader />
        <div className="max-w-3xl mx-auto px-6 py-24 text-stone-500">Chargement…</div>
      </div>
    );
  }

  const isOwned = user?.purchased_tests?.includes(t.id);

  const pay = async () => {
    if (!user) { nav("/connexion"); return; }
    setPaying(true);
    try {
      await api.post("/payments/checkout", { item_type: "test", item_id: t.id, method });
      toast.success("Paiement validé (mode démo) — test débloqué !");
      await refreshUser();
    } catch { toast.error("Paiement échoué"); }
    finally { setPaying(false); }
  };

  const start = async () => {
    setStarting(true);
    try {
      const r = await api.post(`/tests/${t.id}/start`);
      nav(`/tests/session/${r.data.id}`);
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Impossible de démarrer le test");
    } finally { setStarting(false); }
  };

  return (
    <div className="min-h-screen bg-stone-50 grain">
      <PublicHeader />
      <section className="max-w-3xl mx-auto px-6 lg:px-10 py-16 lg:py-20">
        <p className="small-caps text-brand-700">{t.type.toUpperCase()}</p>
        <h1 className="font-heading text-4xl lg:text-5xl font-semibold tracking-tighter mt-2">{t.title}</h1>
        <p className="mt-4 text-stone-600 text-lg leading-relaxed">{t.description}</p>

        <Card className="mt-10 p-7 border-stone-200">
          <h2 className="font-heading text-lg font-semibold">Déroulé du test</h2>
          <ul className="mt-4 space-y-3 text-sm text-stone-700">
            <li className="flex gap-3"><span className="font-mono text-xs text-stone-400 pt-1">01</span>L'IA Jana génère 3 questions adaptées</li>
            <li className="flex gap-3"><span className="font-mono text-xs text-stone-400 pt-1">02</span>Vous répondez à chaque question en parlant à voix haute</li>
            <li className="flex gap-3"><span className="font-mono text-xs text-stone-400 pt-1">03</span>L'IA évalue : clarté, structure, vocabulaire, présence, gestion du stress</li>
            <li className="flex gap-3"><span className="font-mono text-xs text-stone-400 pt-1">04</span>Vous recevez un rapport final + mention (Insuffisant → Excellent)</li>
          </ul>
        </Card>

        {!isOwned ? (
          <Card className="mt-6 p-7 border-stone-200">
            <h2 className="font-heading text-lg font-semibold">Paiement</h2>
            <p className="font-heading text-3xl font-semibold mt-2">{fmtFCFA(t.price_fcfa)}</p>
            <div className="mt-5">
              <p className="small-caps mb-2">Méthode Mobile Money</p>
              <Select value={method} onValueChange={setMethod}>
                <SelectTrigger className="w-full" data-testid="test-payment-method">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="orange_money">Orange Money</SelectItem>
                  <SelectItem value="wave">Wave</SelectItem>
                  <SelectItem value="mtn">MTN Mobile Money</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button
              onClick={pay}
              disabled={paying}
              className="mt-5 w-full bg-brand-700 hover:bg-brand-800 text-white h-11"
              data-testid="test-pay-btn"
            >
              {paying ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Smartphone className="w-4 h-4 mr-2" />}
              Payer {fmtFCFA(t.price_fcfa)}
            </Button>
            <p className="text-xs text-stone-500 mt-3">Mode démo : le paiement est simulé. Aucun débit réel.</p>
          </Card>
        ) : (
          <Card className="mt-6 p-7 border-forest-500 bg-forest-50/40">
            <div className="flex items-center gap-3 text-forest-700">
              <CheckCircle2 className="w-5 h-5" />
              <p className="font-medium">Test débloqué — vous pouvez démarrer dès maintenant.</p>
            </div>
            <Button
              onClick={start}
              disabled={starting}
              className="mt-5 w-full bg-stone-950 hover:bg-stone-800 text-white h-11"
              data-testid="test-start-btn"
            >
              {starting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
              Démarrer la simulation <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </Card>
        )}
      </section>
      <Footer />
    </div>
  );
}
