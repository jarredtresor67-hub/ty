import React, { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import { api, fmtFCFA } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Trash2, Plus, Save, Edit2, Users, CreditCard, BarChart3, BookOpen, ClipboardCheck } from "lucide-react";
import { toast } from "sonner";

export default function Admin() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [modules, setModules] = useState([]);
  const [tests, setTests] = useState([]);
  const [plans, setPlans] = useState([]);
  const [editingPrices, setEditingPrices] = useState({});

  const loadAll = async () => {
    const [s, u, p, sc, m, t, pl] = await Promise.all([
      api.get("/admin/stats"), api.get("/admin/users"), api.get("/admin/payments"),
      api.get("/admin/scores"), api.get("/modules"), api.get("/tests"), api.get("/pricing")
    ]);
    setStats(s.data); setUsers(u.data.users); setPayments(p.data.payments);
    setSubmissions(sc.data.submissions); setModules(m.data.modules);
    setTests(t.data.tests); setPlans(pl.data.plans);
  };

  useEffect(() => { loadAll(); }, []);

  const savePrice = async (type, id) => {
    const val = editingPrices[id];
    if (!val && val !== 0) return;
    try {
      await api.put(`/admin/${type}/${id}/price`, { price_fcfa: Number(val) });
      toast.success("Tarif mis à jour");
      setEditingPrices((p) => { const c = { ...p }; delete c[id]; return c; });
      loadAll();
    } catch { toast.error("Erreur"); }
  };

  if (!stats) return <DashboardShell title="Chargement…"><div className="text-stone-500">…</div></DashboardShell>;

  return (
    <DashboardShell subtitle="Espace administrateur" title="Administration ELLIA">
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        <StatCard icon={Users} label="Utilisateurs" value={stats.users} />
        <StatCard icon={CreditCard} label="Paiements" value={stats.payments_count} />
        <StatCard icon={BarChart3} label="Revenus" value={fmtFCFA(stats.revenue_fcfa)} small />
        <StatCard icon={BookOpen} label="Exercices faits" value={stats.exercises_completed} />
        <StatCard icon={ClipboardCheck} label="Tests passés" value={stats.tests_completed} />
      </div>

      <Tabs defaultValue="users" className="w-full">
        <TabsList className="bg-stone-100">
          <TabsTrigger value="users" data-testid="admin-tab-users">Utilisateurs</TabsTrigger>
          <TabsTrigger value="payments" data-testid="admin-tab-payments">Paiements</TabsTrigger>
          <TabsTrigger value="scores" data-testid="admin-tab-scores">Scores</TabsTrigger>
          <TabsTrigger value="modules" data-testid="admin-tab-modules">Modules</TabsTrigger>
          <TabsTrigger value="tests" data-testid="admin-tab-tests">Tests</TabsTrigger>
          <TabsTrigger value="plans" data-testid="admin-tab-plans">Tarifs / Plans</TabsTrigger>
        </TabsList>

        <TabsContent value="users">
          <Card className="border-stone-200 mt-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nom</TableHead><TableHead>WhatsApp</TableHead>
                  <TableHead>Profil</TableHead><TableHead>Diag.</TableHead>
                  <TableHead>Rôle</TableHead><TableHead>Inscription</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((u) => (
                  <TableRow key={u.id} data-testid={`row-user-${u.phone_whatsapp}`}>
                    <TableCell className="font-medium">{u.name}</TableCell>
                    <TableCell className="font-mono text-xs">{u.phone_whatsapp}</TableCell>
                    <TableCell>{u.profile?.level || "—"}</TableCell>
                    <TableCell>{u.diagnostic_done ? "✓" : "—"}</TableCell>
                    <TableCell><span className={`text-xs px-2 py-0.5 rounded ${u.role === "admin" ? "bg-brand-700 text-white" : "bg-stone-100 text-stone-700"}`}>{u.role}</span></TableCell>
                    <TableCell className="text-xs text-stone-500">{new Date(u.created_at).toLocaleDateString("fr-FR")}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="payments">
          <Card className="border-stone-200 mt-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead><TableHead>Article</TableHead>
                  <TableHead>Type</TableHead><TableHead>Méthode</TableHead>
                  <TableHead>Montant</TableHead><TableHead>Statut</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="text-xs">{new Date(p.created_at).toLocaleString("fr-FR")}</TableCell>
                    <TableCell className="font-medium">{p.item_title}</TableCell>
                    <TableCell><span className="text-xs px-2 py-0.5 rounded bg-stone-100">{p.item_type}</span></TableCell>
                    <TableCell className="text-xs">{p.method}</TableCell>
                    <TableCell className="font-mono">{fmtFCFA(p.amount_fcfa)}</TableCell>
                    <TableCell><span className="text-xs text-forest-700">✓ {p.status}</span></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="scores">
          <Card className="border-stone-200 mt-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead><TableHead>Utilisateur</TableHead>
                  <TableHead>Jour</TableHead><TableHead>Score</TableHead><TableHead>Durée</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {submissions.slice(0, 50).map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="text-xs">{new Date(s.created_at).toLocaleString("fr-FR")}</TableCell>
                    <TableCell className="font-mono text-xs">{s.user_id.slice(0, 8)}…</TableCell>
                    <TableCell>J{s.day}</TableCell>
                    <TableCell className={`font-mono font-semibold ${s.score >= 70 ? "text-forest-700" : "text-brand-700"}`}>{s.score}/100</TableCell>
                    <TableCell className="text-xs">{s.duration_sec?.toFixed(1)}s</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="modules">
          <div className="mt-4 flex justify-end mb-4">
            <CreateModuleDialog onCreated={loadAll} />
          </div>
          <Card className="border-stone-200">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead><TableHead>Titre</TableHead>
                  <TableHead>Thème</TableHead><TableHead>Tarif</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {modules.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell>{m.number}</TableCell>
                    <TableCell className="font-medium">{m.title}</TableCell>
                    <TableCell className="text-xs text-stone-500">{m.theme}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          value={editingPrices[m.id] ?? m.price_fcfa}
                          onChange={(e) => setEditingPrices((p) => ({ ...p, [m.id]: e.target.value }))}
                          className="w-32 h-8"
                          data-testid={`module-price-${m.number}`}
                        />
                        <Button size="sm" variant="outline" onClick={() => savePrice("modules", m.id)} data-testid={`module-price-save-${m.number}`}>
                          <Save className="w-3 h-3" />
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="ghost" className="text-red-600" onClick={async () => {
                        if (!window.confirm("Supprimer ce module ?")) return;
                        await api.delete(`/admin/modules/${m.id}`); loadAll();
                      }} data-testid={`module-delete-${m.number}`}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="tests">
          <div className="mt-4 flex justify-end mb-4">
            <CreateTestDialog onCreated={loadAll} />
          </div>
          <Card className="border-stone-200">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead><TableHead>Titre</TableHead>
                  <TableHead>Tarif</TableHead><TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tests.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell><span className="text-xs px-2 py-0.5 rounded bg-stone-100">{t.type}</span></TableCell>
                    <TableCell className="font-medium">{t.title}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          value={editingPrices[t.id] ?? t.price_fcfa}
                          onChange={(e) => setEditingPrices((p) => ({ ...p, [t.id]: e.target.value }))}
                          className="w-32 h-8"
                          data-testid={`test-price-${t.type}`}
                        />
                        <Button size="sm" variant="outline" onClick={() => savePrice("tests", t.id)} data-testid={`test-price-save-${t.type}`}>
                          <Save className="w-3 h-3" />
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="ghost" className="text-red-600" onClick={async () => {
                        if (!window.confirm("Supprimer ce test ?")) return;
                        await api.delete(`/admin/tests/${t.id}`); loadAll();
                      }} data-testid={`test-delete-${t.type}`}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="plans">
          <Card className="border-stone-200 mt-4">
            <Table>
              <TableHeader>
                <TableRow><TableHead>Plan</TableHead><TableHead>Tarif</TableHead><TableHead /></TableRow>
              </TableHeader>
              <TableBody>
                {plans.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">{p.name}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          value={editingPrices[p.id] ?? p.price_fcfa}
                          onChange={(e) => setEditingPrices((pr) => ({ ...pr, [p.id]: e.target.value }))}
                          className="w-32 h-8"
                          data-testid={`plan-price-${p.type}`}
                        />
                        <Button size="sm" variant="outline" onClick={() => savePrice("plans", p.id)} data-testid={`plan-price-save-${p.type}`}>
                          <Save className="w-3 h-3" />
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell />
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>
      </Tabs>
    </DashboardShell>
  );
}

function StatCard({ icon: Icon, label, value, small }) {
  return (
    <Card className="p-5 border-stone-200">
      <div className="flex items-center justify-between">
        <p className="small-caps">{label}</p>
        <Icon className="w-4 h-4 text-brand-700" />
      </div>
      <p className={`font-heading font-semibold mt-2 ${small ? "text-xl" : "text-3xl"}`}>{value}</p>
    </Card>
  );
}

function CreateModuleDialog({ onCreated }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ number: 9, title: "", theme: "", description: "", color: "#C2410C", price_fcfa: 20000 });
  const submit = async (e) => {
    e.preventDefault();
    try {
      await api.post("/admin/modules", { ...form, number: Number(form.number), price_fcfa: Number(form.price_fcfa) });
      toast.success("Module créé");
      setOpen(false); onCreated();
    } catch { toast.error("Erreur"); }
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-brand-700 hover:bg-brand-800 text-white" data-testid="admin-create-module"><Plus className="w-4 h-4 mr-1" /> Nouveau module</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Nouveau module</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Numéro</Label><Input type="number" value={form.number} onChange={(e) => setForm({ ...form, number: e.target.value })} required /></div>
            <div><Label>Tarif (FCFA)</Label><Input type="number" value={form.price_fcfa} onChange={(e) => setForm({ ...form, price_fcfa: e.target.value })} required /></div>
          </div>
          <div><Label>Titre</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></div>
          <div><Label>Thème</Label><Input value={form.theme} onChange={(e) => setForm({ ...form, theme: e.target.value })} required /></div>
          <div><Label>Description</Label><Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required /></div>
          <div><Label>Couleur (hex)</Label><Input value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} /></div>
          <Button type="submit" className="w-full bg-brand-700 text-white">Créer</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function CreateTestDialog({ onCreated }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ type: "entretien", title: "", description: "", price_fcfa: 20000, duration_min: 15 });
  const submit = async (e) => {
    e.preventDefault();
    try {
      await api.post("/admin/tests", { ...form, price_fcfa: Number(form.price_fcfa), duration_min: Number(form.duration_min) });
      toast.success("Test créé");
      setOpen(false); onCreated();
    } catch { toast.error("Erreur"); }
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-brand-700 hover:bg-brand-800 text-white" data-testid="admin-create-test"><Plus className="w-4 h-4 mr-1" /> Nouveau test</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Nouveau test grandeur nature</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <div><Label>Type</Label><Input value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} required /></div>
          <div><Label>Titre</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></div>
          <div><Label>Description</Label><Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Tarif (FCFA)</Label><Input type="number" value={form.price_fcfa} onChange={(e) => setForm({ ...form, price_fcfa: e.target.value })} required /></div>
            <div><Label>Durée (min)</Label><Input type="number" value={form.duration_min} onChange={(e) => setForm({ ...form, duration_min: e.target.value })} required /></div>
          </div>
          <Button type="submit" className="w-full bg-brand-700 text-white">Créer</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
