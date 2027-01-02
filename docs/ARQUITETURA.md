## Arquitetura de Arquivos

```
├── index.html          → Landing page (SEO, marketing, pricing)
├── app.html            → Dashboard principal do aluno (SPA)
├── app.js              → Lógica principal (4500+ linhas, monolítico)
├── app.css             → Estilos completos (CSS variables, dark/light theme)
├── auth.html           → Login/cadastro (email + Google OAuth)
├── perfil.html         → Perfil do usuário e plano
├── admin.html          → Painel administrativo (PIN-protected)
├── admin-stripe.html   → Admin de pagamentos Stripe
├── supabase-client.js  → Cliente Supabase (auth, sync, paywall, profiles)
├── stripe-billing.js   → Integração Stripe (plans, checkout, verificação)
├── i18n.js             → Internacionalização PT/EN
├── cookie-consent.js   → Banner de cookies
├── sw.js               → Service Worker v163
├── manifest.json       → PWA manifest
├── vite.config.js      → Config Vite + plugin minifyLegacyJS
├── package.json        → Deps: vite, terser, playwright, html-validate, lighthouse, axe
│
├── lessons/
│   ├── index.json      → Índice leve (metadados, ~320KB) — carrega no boot
│   ├── mod-0.json      → Módulo completo (lazy-loaded sob demanda)
│   └── ...mod-N.json   → 174 módulos no total (com campo `order` para sequencia pedagogica)
├── lessons.json        → Fallback legado (currículo completo, 346KB)
│
├── supabase/
│   └── functions/      → Edge Functions (checkout, webhooks)
├── scripts/            → Scripts de build/automação
├── blog/               → Artigos educacionais (5 posts)
├── assets/             → Ícones, imagens, fontes
├── qa/                 → Testes Playwright
├── .agents/            → 26 agentes IA especializados
│   ├── orchestrator.md → Sistema de orquestração
│   ├── frontend.md, backend.md, mobile.md, devops.md, qa.md
│   ├── uiux.md, branding.md
│   ├── marketing.md, copywriter.md, social.md, traffic.md
│   ├── business.md, monetization.md, data.md
│   ├── legal.md, lgpd.md, copyright.md
│   └── security.md, automation.md, ai-integrations.md
└── .github/workflows/  → CI/CD pipeline
```

---

## Arquitetura do app.js (Mapa de Funções)

O arquivo é monolítico (~4500 linhas). Estas são as seções principais e suas responsabilidades:

### Inicialização (linhas 1-25)
- Safe DOM helper (Proxy para prevenir erros de null)
- Detecção iOS private mode (localStorage wrapper)
- Variáveis globais: `M[]` (módulos), `_modCache{}` (cache)

### Carregamento de Dados (linhas 26-100)
- `loadLessons()` → fetch `lessons/index.json` (Phase 1: metadados)
- `loadFullModule(i)` → fetch `lessons/mod-{i}.json` (Phase 2: conteúdo sob demanda)
- `preloadModules()` → pré-cache de módulos adjacentes
- Fallback chain: index.json → lessons.json → cache

### Disciplinas & Navegação (linhas 100-200)
- 29 disciplinas com cores de acento únicas (DISC_ACCENT map)
- `buildSidebar()`, `toggleDiscGroup()`, `getDiscModules()`
- COLOR_MAP e COLOR_MUTED_MAP para theming por disciplina

### Estado & Persistência (linhas 200-250)
- Storage key: `escola_v2`
- `def()` → defaults, `load()` → parse localStorage, `save()` → persist + queueSync
- Sync com Supabase: debounce 3s, conflict resolution (lessons×3 + XP + timestamp)

### XP & Gamificação (linhas 213-260)
- `addXP(n)` com multiplicador diário
- `totalXP()`, `streak()` com tracking por data
- `ui()` → render dashboard principal

### Módulos & Aulas (linhas 330-510)
- `isModUnlocked(i)` → paywall check
- `renderCards()` → grid de módulos
- `goMod(i)` → navegação para módulo
- `openL(mi,li)` → abrir aula (com lazy loading)
- `ans(mi,li,a)` → responder quiz
- `nextL()`, `prevL()` → navegação entre aulas

### Temas (linhas 516-565)
- Dark/light mode com CSS variables
- `initTheme()`, `toggleTheme()`, `updateThemeUI()`
- MediaQuery listener para preferência do sistema

### Notas (linhas 635-670)
- Sistema de anotações por aula
- `loadNotes()`, `saveNote()`, `toggleNotes()`
- Debounce de 1s no save

### Chat Tutor IA (linhas 674-860)
- `initChat()`, `addBotMsg()`, `askAITutor()`
- Integração Claude API via Supabase session token
- Knowledge base contextual por aula
- **STATUS: Desabilitado (aguardando créditos API)**

### Glossário & Flashcards (linhas 874-915)
- `goGlossary()`, `renderGlossary()`, `goFlashcards()`, `flipFlash()`
- Busca por termo com `findAnswer()`

### Certificados (linhas 918-1073)
- `showCert()` → modal de certificado
- `exportCertImage()` → canvas → PNG
- `exportCertPDF()` → geração PDF
- Certificados de módulo e disciplina

### Daily Quests (linhas 1110-1135)
- `renderDaily()`, `answerDaily()`
- Questão diária com recompensa XP

### Favoritos (linhas 1136-1175)
- Bookmark de aulas favoritas
- Sincronizado com Supabase

### Performance & Analytics (linhas 1215-1310)
- `goPerf()` → dashboard de desempenho
- `analyzeProgress()` → análise de progresso por disciplina
- `renderStudyPlan()` → plano de estudo personalizado

### Onboarding & Avatar (linhas 1249-1260)
- Seleção de avatar
- Fluxo de onboarding para novos usuários

### Paywall (linha 1318)
- `showModulePaywall(modIdx)` → modal paywall
- Integrado com stripe-billing.js

### Compartilhamento Social (linhas 1337-1360)
- `shareWhatsApp()` → textos virais multi-variante
- Convite por WhatsApp com mensagem contextual

### TTS — Text-to-Speech (linhas 1385-1530)
- `toggleTTS()`, `startTTS()`, `pauseTTS()`, `resumeTTS()`
- `speakParagraph()`, `updateTTSUI()`
- Leitura de aulas em voz alta

### Maratonas (linha 1565)
- `startMarathon()` → modo quiz cronometrado

### Missões Semanais (linhas 1612-1660)
- `getWeekId()`, `getMissions()`, `renderMissions()`, `claimMission()`
- Missões com rewards XP

### Multi-perfil & Dashboard Pais (linhas 1667-1800)
- `loadProfiles()`, `switchProfile()` → até 5 perfis por família
- Autenticação por PIN para painel dos pais
- Dashboard com progresso dos filhos

### Badges & Conquistas (linhas 1885-2000)
- `getAllBadges()`, `goBadges()`
- Sistema de conquistas desbloqueáveis
- Modo exame

### Timeline de Atividades (linhas 2001-2010)
- `loadTimeline()`, `logActivity()`
- Histórico de ações do aluno

### Repetição Espaçada (linhas 2192-2245)
- `loadSpaced()`, `initSpaced()`, `spacedAnswer()`
- Algoritmo de revisão por intervalos

### Plano de Estudo & Prep Exame (linhas 2263-2400)
- `goStudyPlan()` → plano customizado
- `renderExamPrepSelector()`, `generateExamPrep()`
- Preparação para avaliações

### Leaderboards (linhas 2524-2760)
- 5 ligas: bronze, prata, ouro, diamante, mestre
- `generateCompetitors()` → simulação local
- `_syncLeaderboardXP()` → sync Supabase (weekly_xp table)
- `renderLeaderboard()` → ranking semanal

### Desafios (linhas 2755-2810)
- `loadChallenges()`, `createChallenge()`, `updateChallengeXP()`
- Desafios entre amigos

### AI Quiz (linhas 2846-2970)
- `startAIQuiz()`, `generateAIQuestions()`, `answerAIQuiz()`
- Geração de perguntas via Claude API
- **STATUS: Desabilitado (aguardando créditos API)**

### Jogo de Investimento (linhas 2990-3115)
- `goGame()`, `gameInvest()`, `renderGameEnd()`
- Mini-game educativo de simulação financeira

### Exportação (linhas 3200-3230)
- `printLesson()` → impressão de aula
- `exportPDF()` → aula em PDF

### SFX & Áudio (linhas 3181-3200)
- Toggle de efeitos sonoros
- Feedback auditivo nas ações

### PWA & Instalação (linhas 3293-3410)
- `beforeinstallprompt` handler
- Modal de instalação customizado
- Detecção de plataforma (iOS, Android, desktop)
- "What's New" notification

### Backup & Importação (linhas 3444-3485)
- `exportBackup()` → JSON com todo progresso
- `importBackup()` → restauração de dados

### Notificações (linhas 3490-3550)
- `requestNotifPermission()`, `scheduleStudyReminder()`
- Push notifications para lembrete de estudo

### Compartilhamento de Progresso (linhas 3550-3665)
- `shareProgress()` → canvas 600x400px com stats visuais
- `downloadShare()` → salva imagem PNG

### Navegação Global (linhas 4160-4250)
- Touch events (swipe mobile)
- Click delegation global
- History API (popstate)
- Keyboard navigation (arrows, Esc)
- Online/offline detection

### Navegação Desktop (helper)
- `renderBackLink(containerId, label, fn)` → link "← Voltar" no topo de views secundárias
- Visível apenas em desktop (>768px), oculto no mobile (bottom nav resolve)
- Usado em: goGlossary, goFlashcards, goPerf, goBadges, goStudyPlan, goGame

### Boot Sequence (linhas 4300+)
- `_waitSupabase` → Promise que resolve quando SDK carrega (timeout 4s para offline)
- `initAfterAuth(user)` → atualiza UI após login no app.html
- `DOMContentLoaded` → loadLessons → await auth → ui() → deferred init
- Auth flow → Supabase sign-in/sign-up com guards `typeof sbClient !== 'undefined'`
- OAuth callback: polling com backoff (20×250ms) em vez de timeout fixo
- Hash parser: protegido contra collision OAuth vs `#module-N`

---

## Service Worker (sw.js v163)

### Estratégia de Cache
- **Install:** pré-cache CORE_ASSETS (HTML, JS, ícones, index.json, manifest.json) — SEM skipWaiting (SW fica em waiting)
- **Navigation:** Network-first com fallback para cache, offline.html como último recurso
- **Assets estáticos:** Stale-while-revalidate
- **Fontes:** Cache-first (nunca expira)
- **Lessons:** Lazy-loaded, cached no primeiro acesso (174 módulos)
- **Google Auth URLs:** Skip (sem cache para evitar poluição)

### Atualização (Política Permanente)
- `skipWaiting()` APENAS no message handler (quando user clica "Atualizar")
- `clients.claim()` no activate
- Limpa caches antigos automaticamente (prefixo `escola-`)
- Banner de update aparece quando novo SW está em waiting
- Botão 🔄 no top bar pulsa quando há update disponível
- Polling `reg.update()` a cada 60s detecta novas versões
- Pull-to-refresh bloqueado (overscroll-behavior-y: contain)

---

## Admin Panel (admin.html)

### Acesso
- **URL:** `escolaliberal.com.br/admin.html`
- **Auth:** PIN `[ADMIN_PIN]` (sessionStorage, bloqueia após 5 tentativas)
- **PWA:** manifest-admin.json separado (tema gold #d4a843, ícone escudo)

### Abas
| Aba | Conteúdo |
|-----|----------|
| 📊 Dashboard | Stats gerais, cadastros/dia, top users, funil de retenção, disciplinas |
| 👥 Usuários | Tabela completa, filtros, busca |
| 🔔 Push & Lembretes | Push manual + 5 regras automáticas (inatividade, streak, etc.) |
| ⚡ Eventos XP | Criar eventos de XP multiplicado |
| 💳 Billing | Paywall toggle, planos Stripe, receita |
| 📦 Exportar | XML/CSV/JSON com filtros e campos selecionáveis + leads |
| 📋 Logs | Log de atividades admin |
| 📍 Geografia | Mapa de alunos por estado/região do Brasil |
| 📱 Instalações | Métricas PWA, dispositivos, navegadores |
| 🎯 Impacto | Dashboard executivo para pitch gov (horas, retenção, crescimento) |
| 🛡️ Segurança | Erros JS, integridade de conteúdo, age tamper, brute-force, CSP (via error-reporter) |
| 🏛️ Cidade Livre | Engajamento do jogo: partidas, prefeitos únicos, recorde, rejogo, cidades mais jogadas, Top 10 da semana (tabela `jogo_scores`) |
| 📈 Engajamento | Telemetria anônima (tabela `engagement_events`, leitura só admin): visitantes 7/30d, funil por visitantes únicos, disciplinas que mais prendem, disciplinas mais difíceis (% erro no quiz), atividade diária |

### Features especiais
- **🖥 Modo Apresentação** — fullscreen com números grandes para projetar em reuniões
- **🔄 Update banner** — detecta nova versão do SW e mostra "Atualizar Agora"
- **📲 Instalar App** — botão PWA install na topbar
- **🟢/🔴 Status online/offline** — barra de versão no rodapé

---
