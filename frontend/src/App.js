import React, { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "@/lib/auth";
import { Toaster } from "sonner";
import "@/App.css";

import Home from "@/pages/Home";
import Auth from "@/pages/Auth";
import Diagnostic from "@/pages/Diagnostic";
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
          <Route path="/connexion" element={<Auth />} />
          <Route path="/diagnostic" element={<Diagnostic />} />
          <Route path="/modules" element={<Modules />} />
          <Route path="/modules/:id" element={<Protected><ModuleDetail /></Protected>} />
          <Route path="/exercices/:id" element={<Protected><Exercise /></Protected>} />
          <Route path="/tests" element={<Tests />} />
          <Route path="/tests/:id" element={<TestDetail />} />
          <Route path="/tests/session/:sessionId" element={<Protected><TestSession /></Protected>} />
          <Route path="/tarifs" element={<Pricing />} />
          <Route path="/espace" element={<Protected><Dashboard /></Protected>} />
          <Route path="/admin" element={<Protected adminOnly><Admin /></Protected>} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
