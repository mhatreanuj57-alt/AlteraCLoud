<div align="center">

# ⬛ ALTERA CLOUD

**A brutalist cloud storage facility — web + desktop**

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Database-3FCF8E?logo=supabase&logoColor=white)
![Electron](https://img.shields.io/badge/Electron-Desktop-47848F?logo=electron&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)
[![Stars](https://img.shields.io/github/stars/a18-n03/AlteraCLoud?style=flat&color=FFD700)](https://github.com/a18-n03/AlteraCLoud/stargazers)

</div>

---

AlteraCloud is a full-stack file storage and sharing platform. Upload, organize, preview, share and summarize your files from a zero-nonsense, brutalist UI — in the browser or as a native desktop app.

## Features

- 🔐 **Email authentication** — secure sessions via Supabase (email confirmation flow included)
- 📁 **File management** — upload with validation, collections, section tabs, recently viewed
- 🔍 **Smart search** — instant filtering across files and collections
- 👁️ **Previews** — quick preview modal, text/highlighted previews, signed URLs
- ✨ **AI summaries** — one-click document summarization via a Supabase Edge Function (`ai-summarize`)
- 🔗 **Public share links** — tokenized `/s/<token>` share pages for any file
- 📦 **Batch downloads** — select multiple files and download as a ZIP
- ↩️ **Undo delete** — soft-delete with undo toast
- 🛡️ **Admin panel** — role-based access with an admin dashboard
- 🖥️ **Desktop app** — packaged for Windows via Electron
- 📄 **Privacy / Terms / Download pages** — production-ready legal & distribution pages

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS |
| State | Zustand-style stores (`authStore`, `uiStore`) |
| Backend | Supabase (Postgres, Storage, Auth, Edge Functions) |
| Desktop | Electron + electron-builder |
| Deploy | Vercel |

## Getting started

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env.local
#    Fill in VITE_SUPABASE_* and VITE_FIREBASE_* values

# 3. Run the web app
npm run dev

# 4. Or build the Windows desktop app
npm run electron:build
```

## Project structure

```
src/
├── components/     # ui, files, auth, admin, layout modules
├── pages/          # Landing, Dashboard, Share, Admin, Download, Privacy, Terms
├── store/          # authStore, uiStore
├── lib/            # edgeFunction, getSignedUrl, validateFile, textPreview...
└── types/
supabase/           # migrations + edge functions (incl. ai-summarize)
electron/           # desktop shell
server.ts           # local Express dev server
```

## Design

Brutalist by conviction: black borders, mono type, red accents, no rounded corners, no gradients. The interface is the brand.

---

<div align="center">
<sub>Built by <a href="https://github.com/a18-n03">Anuj Mhatre</a></sub>
</div>
