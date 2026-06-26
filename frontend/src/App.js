import React, { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "@/lib/auth";
import { Toaster } from "sonner";
import "@/App.css";

import Home from "@/pages/Home";
import Auth from "@/pages/Auth";
import DiagnosticJourney from "@/pages/DiagnosticJourney";
import TestJourney from "@/pages/TestJourney";
import Modules from "@/pages/Modules";
import ModuleDetail from "@/pages/ModuleDetail";
import Exercise from "@/pages/Exercise";
import Tests from "@/pages/Tests";
import TestDetail from "@/pages/TestDetail";
import TestSession from "@/pages/TestSession";
import Pricing from "@/pages/Pricing";
import Dashboard from "@/pages/Dashboard";
import Admin from "@/pages/Admin";

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

function Protected({ children, adminOnly = false }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center text-stone-500">Chargement…</div>;
  if (!user) return <Navigate to="/connexion" replace />;
  if (adminOnly && user.role !== "admin") return <Navigate to="/espace" replace />;
  return children;
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ScrollTop />
        <Toaster position="top-right" richColors />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/parcours/diagnostic" element={<DiagnosticJourney />} />
          <Route path="/parcours/test" element={<TestJourney />} />
          <Route path="/connexion" element={<Auth />} />
          {/* Inside user space */}
          <Route path="/modules" element={<Protected><Modules /></Protected>} />
          <Route path="/modules/:id" element={<Protected><ModuleDetail /></Protected>} />
          <Route path="/exercices/:id" element={<Protected><Exercise /></Protected>} />
          <Route path="/tests" element={<Protected><Tests /></Protected>} />
          <Route path="/tests/:id" element={<Protected><TestDetail /></Protected>} />
          <Route path="/tests/session/:sessionId" element={<Protected><TestSession /></Protected>} />
          <Route path="/tarifs" element={<Protected><Pricing /></Protected>} />
          <Route path="/espace" element={<Protected><Dashboard /></Protected>} />
          <Route path="/admin" element={<Protected adminOnly><Admin /></Protected>} />
          {/* Legacy redirects */}
          <Route path="/diagnostic" element={<Navigate to="/parcours/diagnostic" replace />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
