import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ArrowLeft, MessageCircle, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";

export default function Auth() {
  const [phone, setPhone] = useState("+221");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState("phone"); // phone | code
  const [loading, setLoading] = useState(false);
  const [demoCode, setDemoCode] = useState("");
  const { login } = useAuth();
  const nav = useNavigate();

  const sendOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const r = await api.post("/auth/whatsapp/send-otp", { phone_whatsapp: phone, name });
      setDemoCode(r.data.demo_code);
      setStep("code");
      toast.success("Code envoyé (mode démo)");
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Erreur");
    } finally { setLoading(false); }
  };

  const verifyOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const r = await api.post("/auth/whatsapp/verify", { phone_whatsapp: phone, code });
      login(r.data.token, r.data.user);
      toast.success(`Bienvenue ${r.data.user.name}`);
      if (r.data.user.role === "admin") nav("/admin");
      else if (!r.data.user.diagnostic_done) nav("/diagnostic");
      else nav("/espace");
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Code incorrect");
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-stone-50 grain">
      <div className="max-w-7xl mx-auto px-6 py-6">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-stone-600 hover:text-stone-900" data-testid="back-home">
          <ArrowLeft className="w-4 h-4" /> Retour
        </Link>
      </div>
      <div className="max-w-md mx-auto px-6 mt-8">
        <Card className="p-8 border-stone-200 bg-white">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-lg bg-forest-50 text-forest-700 flex items-center justify-center">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-heading text-xl font-semibold">Connexion WhatsApp</h1>
              <p className="text-xs text-stone-500">Aucun mot de passe — un code par message</p>
            </div>
          </div>

          {step === "phone" && (
            <form onSubmit={sendOtp} className="space-y-4">
              <div>
                <Label htmlFor="name">Nom (première connexion)</Label>
                <Input
                  id="name"
                  type="text"
                  placeholder="Aïssatou Diop"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1.5"
                  data-testid="auth-name-input"
                />
              </div>
              <div>
                <Label htmlFor="phone">Numéro WhatsApp (avec indicatif)</Label>
                <Input
                  id="phone"
                  type="tel"
                  required
                  placeholder="+221 77 000 00 00"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1.5"
                  data-testid="auth-phone-input"
                />
                <p className="mt-1.5 text-xs text-stone-500">Ex : +221 (Sénégal), +225 (Côte d'Ivoire), +237 (Cameroun)</p>
              </div>
              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-brand-700 hover:bg-brand-800 text-white h-11"
                data-testid="auth-send-otp-btn"
              >
                {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Recevoir mon code
              </Button>
              <p className="text-center text-xs text-stone-500 pt-2">
                Compte admin démo : <span className="font-mono">+22500000000</span>
              </p>
            </form>
          )}

          {step === "code" && (
            <form onSubmit={verifyOtp} className="space-y-4">
              <Alert className="bg-amber-50 border-amber-200">
                <AlertDescription className="text-amber-900 text-xs">
                  <span className="font-semibold">Mode démo :</span> votre code est <span className="font-mono text-base ml-1">{demoCode}</span>
                </AlertDescription>
              </Alert>
              <div>
                <Label htmlFor="code">Code à 6 chiffres</Label>
                <Input
                  id="code"
                  type="text"
                  inputMode="numeric"
                  pattern="\d{6}"
                  maxLength={6}
                  required
                  placeholder="123456"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                  className="mt-1.5 text-center text-2xl tracking-widest font-mono h-14"
                  data-testid="auth-code-input"
                />
              </div>
              <Button
                type="submit"
                disabled={loading || code.length !== 6}
                className="w-full bg-brand-700 hover:bg-brand-800 text-white h-11"
                data-testid="auth-verify-btn"
              >
                {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Valider et entrer
              </Button>
              <button
                type="button"
                className="block w-full text-center text-xs text-stone-500 hover:text-stone-900"
                onClick={() => { setStep("phone"); setCode(""); }}
                data-testid="auth-back-btn"
              >
                Changer de numéro
              </button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
