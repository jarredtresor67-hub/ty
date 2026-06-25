# ELLIA — PRD (Coaching IA pour la prise de parole)

## Problem statement (original, en français)

Application web/mobile de préparation professionnelle avec IA pour le marché francophone africain.
3 fonctionnalités :
1. **Diagnostic** : questionnaire, profil + module recommandé
2. **Modules d'apprentissage** : 8 modules × 28 jours d'exercices quotidiens (25 min), évaluations à J14 et J28
3. **Tests grandeur nature** : entretien, soutenance, présentation orale, simulation de jury — payants, simulation IA + grille + rapport

Pages : accueil, diagnostic, modules, tests, tarifs, inscription/connexion, espace utilisateur, espace admin.
Design : professionnel, moderne, sobre, EdTech/SaaS.

## User choices (recueillis via ask_human)

- **IA** : Claude Sonnet 4.5 (`claude-sonnet-4-5-20250929` via emergentintegrations)
- **Enregistrement** : Audio + Vidéo (MediaRecorder + SpeechRecognition browser pour la transcription FR)
- **Paiement** : Mobile Money (Orange Money / Wave / MTN) **MOCKÉ** pour le MVP
- **Auth** : Numéro WhatsApp + OTP **MOCKÉ** (code retourné dans la réponse JSON et affiché en démo)
- **Tarifs** : FCFA selon le PDF (Diagnostic 0/5 000, Module 20 000, Pack 35 000, Premium OKANI 80 000, Tests 20-30 000)

## Architecture

- **Backend** : FastAPI + MongoDB (motor), JWT (jose), Pydantic, emergentintegrations pour Claude
- **Frontend** : React 19 + react-router-dom + shadcn/ui + Tailwind + framer-motion + sonner + axios
- **Auth** : JWT signé avec JWT_SECRET (env). Token stocké localStorage. Header `Authorization: Bearer`.
- **Seed automatique au démarrage** : 8 modules × 28 exercices (mini-test J14, final J28), 4 tests, 5 plans, 1 admin (+22500000000).

## Implémenté (2026-02-XX, MVP v1)

✅ Page d'accueil avec hero, 3 portes d'entrée, 8 modules, méthode 25 min, CTA final
✅ Auth WhatsApp OTP (mocké) — admin/user roles
✅ Diagnostic 8 questions → profil (Débutant/Intermédiaire/Avancé) + recommandation
✅ Catalogue 8 modules + détails (28 jours avec mini-test J14 & final J28) + déverrouillage payant
✅ Page exercice : brief → échauffement (20s) → enregistrement audio/vidéo + transcription live → review → feedback IA Claude (score, forces, faiblesses, recommandations)
✅ 4 tests grandeur nature : description + paiement Mobile Money mocké + simulation 3 questions + rapport IA (mention, criteria, synthèse)
✅ Page tarifs (5 plans FCFA)
✅ Tableau de bord utilisateur : progression, score moyen, module en cours, prochain exercice, recommandations IA quotidiennes, paiements
✅ Espace admin : 6 onglets (Utilisateurs, Paiements, Scores, Modules CRUD, Tests CRUD, Plans/Tarifs)
✅ Toutes les pages avec `data-testid` exhaustifs
✅ Design sobre, terracotta/forêt, fonts Outfit + IBM Plex Sans (non génériques)

## Tests
- Backend : 20/20 pytest réussis incluant vrais appels Claude Sonnet 4.5
- Frontend : flow OTP, admin tabs, navigation — 100%
- Rapport : `/app/test_reports/iteration_1.json`

## Backlog / Next actions

### P0 (next sprint)
- Intégration mobile money réelle (CinetPay ou PayDunya) — actuellement mocké
- Intégration WhatsApp Business API (Twilio ou 360dialog) — OTP actuellement mocké
- Upload + storage des enregistrements audio/vidéo (Object Storage Emergent)

### P1
- Visualisation gestuelle vidéo (analyse posture/regard) — actuellement seul le transcript est analysé
- Page admin : édition complète des exercices (CRUD par jour)
- Certification OKANI : workflow de validation humaine à J14/J28
- Rapports PDF téléchargeables (test grandeur nature)

### P2
- App mobile native (React Native / Expo)
- Notifications WhatsApp de rappel quotidien
- Multilingue : wolof, bambara, lingala
- Communauté : leaderboard, défis hebdo

## Personas
- **Étudiant·e** préparant soutenance / oral d'admission
- **Jeune diplômé·e** en recherche d'emploi (entretiens)
- **Entrepreneur·e** francophone Afrique (pitchs)
- **Salarié·e / Manager** souhaitant gagner en impact oratoire

## Comptes de test
Voir `/app/memory/test_credentials.md`.
