# 🏠 Wuro Am — Immobilier au Sénégal

&gt; **Wuro Am** (*"Notre Maison" en Peul/Pulaar*) est la plateforme immobilière de référence pour le Sénégal. Conçue pour la diaspora, les locaux et les investisseurs étrangers, elle connecte acheteurs et agents immobiliers certifiés en toute confiance.

[![Next.js](https://img.shields.io/badge/Frontend-Next.js_14-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![Django](https://img.shields.io/badge/Backend-Django_5-green?style=flat-square&logo=django)](https://www.djangoproject.com/)
[![TypeScript](https://img.shields.io/badge/Lang-TypeScript-blue?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/License-MIT-yellow?style=flat-square)](LICENSE)

---

## ✨ Pourquoi Wuro Am ?

Au Sénégal, trouver un bien immobilier fiable est un défi. Entre les arnaques, les faux mandats et les photos retouchées, la confiance est rare. **Wuro Am** résout ça avec :

- 🔒 **Agents certifiés** — Vérification d'identité et badge de confiance
- 💬 **Chat intégré** — Discussion directe avec l'agent
- 🌍 **Visites virtuelles** — Matterport / Kuula pour visiter depuis Paris ou New York
- 💳 **Paiement mobile** — Intégration Wave & Orange Money
- 🤖 **Recommandations intelligentes** — Algorithme de scoring basé sur vos favoris

---

## 🚀 Fonctionnalités

### Déjà disponibles
| Feature | Description |
|---------|-------------|
| 🗺️ **Carte interactive** | Localisation précise des biens sur Leaflet |
| 💬 **Chat temps réel** | Messagerie intégrée entre clients et agents |
| 🔐 **Auth multi-rôles** | Client vs Agent vs Admin avec redirections intelligentes |
| 🏆 **Avis & Notation** | Système d'étoiles 1-5 avec commentaires |
| 🤖 **Recommandations IA** | Scoring pondéré (type, ville, prix, surface) |
| 📸 **Visites virtuelles** | Intégration iframe Matterport / Kuula |
| 💳 **Paiement Wave/OM** | Paiement sécurisé pour réservations |
| 📊 **Dashboard Agent** | Stats, biens, changement de statut |
| ❤️ **Favoris** | Sauvegarde et comparaison de biens |
| 🏅 **Badge Agent Vérifié** | KYC avec pièce d'identité |

### En cours / Roadmap
- [ ] 📱 PWA complète (offline mode, installation)
- [ ] 🔍 Recherche avancée (filtres URL-sync, range slider)
- [ ] 🌍 i18n — Français, Wolof, Anglais
- [ ] 📅 Prise de rendez-vous intégrée
- [ ] 🔔 Alertes WhatsApp pour nouveaux biens
- [ ] 🏘️ Guide des quartiers (Dakar, Thiès, Saly)

---

## 🏗️ Architecture

Monorepo séparé en deux applications :
wuro-am/
├── 📁 backend/          # Django REST Framework
│   ├── biens/           # Modèles Bien, Image, Localisation, Avis
│   ├── users/           # Auth custom JWT, AgentVerification
│   └── requirements.txt
│
└── 📁 frontend/         # Next.js 14 (App Router)
├── app/             # Routes, pages, layouts
├── components/      # UI shadcn/ui + custom
├── hooks/           # TanStack Query
└── stores/          # Zustand (auth, UI)



---

## 🛠️ Installation locale

### Prérequis
- Python 3.11+
- Node.js 20+
- PostgreSQL (ou SQLite pour le dev)

### 1. Backend (Django)

```bash
cd backend

# Créer l'environnement virtuel
python -m venv venv
venv\Scripts\activate  # Windows
# source venv/bin/activate  # Mac/Linux

# Dépendances
pip install -r requirements.txt

# Base de données
python manage.py migrate
python manage.py createsuperuser

# Lancer
python manage.py runserver





cd frontend

# Dépendances
npm install

# Variables d'environnement
cp .env.example .env.local

# Lancer
npm run dev





DEBUG=True
SECRET_KEY=your-secret-key-here
DATABASE_URL=sqlite:///db.sqlite3
ALLOWED_HOSTS=localhost,127.0.0.1
CORS_ALLOWED_ORIGINS=http://localhost:3000



frontend/.env.local
NEXT_PUBLIC_API_URL=http://localhost:8000/api
NEXT_PUBLIC_WS_URL=ws://localhost:8000/ws

📦 Déploiement
| Service                 | Usage    | Config                     |
| ----------------------- | -------- | -------------------------- |
| **Vercel**              | Frontend | Root Directory: `frontend` |
| **Railway / Render**    | Backend  | Root Directory: `backend`  |
| **AWS S3 / Cloudinary** | Médias   | `MEDIA_URL`                |

Build production

# Frontend
cd frontend && npm run build

# Backend (collecte static + migrations)
cd backend && python manage.py collectstatic && python manage.py migrate


🧪 Comptes de test
| Rôle   | Username  | Password   |
| ------ | --------- | ---------- |
| Admin  | `admin`   | `admin123` |
| Agent  | `agent1`  | `test1234` |
| Client | `client1` | `test1234` |

🤝 Contribution
Les contributions sont les bienvenues !
Fork le projet
Crée ta branche (git checkout -b feature/ma-feature)
Commit (git commit -m 'feat: ajout de...')
Push (git push origin feature/ma-feature)
Ouvre une Pull Request
📄 Licence
Ce projet est sous licence MIT. Voir le fichier LICENSE.
🙏 Remerciements
La communauté sénégalaise de la tech
Les agents immobiliers de Dakar et Thiès pour leurs retours terrain
La diaspora pour la patience et la confiance
<p align="center">
  <strong>🇬🇳 Wuro Am — Ma maison, c'est ici.</strong>
</p>
```