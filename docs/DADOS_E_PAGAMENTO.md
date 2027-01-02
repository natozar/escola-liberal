## Supabase — Tabelas e Esquema

| Tabela | Campos principais | Uso |
|--------|------------------|-----|
| profiles | id, plan, plan_expires_at, name, avatar, onboarding_done, theme, daily_goal, pin, state | Perfil do usuário |
| progress | profile_id, sub_profile_id, xp, level, streak, last_study_date, current_module, current_lesson, completed_lessons, quiz_results | Progresso do aluno |
| notes | profile_id, sub_profile_id, lesson_key, content | Notas por aula |
| favorites | profile_id, sub_profile_id, lesson_key | Aulas favoritas |
| timeline | profile_id, sub_profile_id, activity_type, description, created_at | Log de atividades |
| admin_settings | key, value | Config admin (ex: paywall_enabled) |
| leads | email, name, age_group, lang, source, created_at | Captação de leads |
| weekly_xp | profile_id, week_id, xp | Leaderboard semanal |
| subscriptions | user_id, plan, status, stripe_subscription_id, current_period_end | Assinaturas Stripe |

### Auth
- Email + senha (`signUpEmail`, `signInEmail`)
- Google OAuth (`signInGoogle` — prompt: select_account)
- Password reset (`resetPassword`)
- Implicit flow (SPA-friendly)
- Auto-refresh de sessão

### Sync
- Debounce 3 segundos
- Conflict resolution: score = (lessons × 3) + XP + timestamp
- Upsert com `onConflict: 'profile_id,sub_profile_id'`
- Retry automático em erro 401/JWT

---

## Stripe — Planos e Preços

| Plano | Preço | Price ID | Acesso |
|-------|-------|----------|--------|
| free | R$0 | — | 2 módulos, 20 aulas, quiz básico |
| mensal | R$29,90/mês | [STRIPE_PRICE_MENSAL] | 6 módulos, 60 aulas |
| anual | R$19,90/mês | [STRIPE_PRICE_ANUAL] | Tudo (cobrado R$238,80/ano) |
| vitalício | R$497 | [STRIPE_PRICE_VITALICIO] | Acesso permanente |

### Fluxo de pagamento
1. `handleCheckout(planId)` → chama Edge Function `/functions/v1/create-checkout`
2. Stripe Checkout redireciona → retorna com `?checkout=success`
3. `verifySubscriptionStrict()` → consulta tabela `subscriptions`
4. Polling de retry: a cada 30s por 5min (tolerância de webhook delay)

### Paywall
- Admin toggle: `admin_settings.paywall_enabled` (default: disabled)
- Módulos 0-1 sempre gratuitos
- `isPremium()` → plan !== 'free' && status === 'active'

---

## OFFLINE_MODE (Apresentacao Governo)

Quando `OFFLINE_MODE = true` (src/boot.js):
- Supabase SDK NAO e carregado (zero scripts CDN)
- Stripe NAO e carregado
- Zero chamadas de rede para [SUPABASE_HOST]
- Zero erros/warnings no console
- Tudo funciona com localStorage puro
- `seedDemoData()` popula dados na primeira visita (750 XP, 15 aulas, streak 7)
- Perfil → modal "Modo Apresentacao" (sem login)
- Debate → mensagens mockadas por sala (4-5 msgs hardcoded)
- Para reverter: `OFFLINE_MODE = false` + `DEMO_MODE = false`

### Fluxo Offline → Online (quando desligar OFFLINE_MODE)
```
1. Mudar OFFLINE_MODE = false em src/boot.js
2. Deploy
3. User abre app → Supabase SDK carrega em background
4. App funciona normal com localStorage (sem esperar auth)
5. User clica Perfil → showLoginPrompt('perfil') → Google OAuth
6. onSignIn(user) → mergeLocalToCloud()
   → Compara localStorage vs nuvem (weighted score)
   → Local vence se score maior → tudo sobe
   → Nuvem vence se score maior → tudo desce
7. save() agora faz dual-write: localStorage + queueSync()
8. User continua usando normalmente
```

### Tabela debate_messages (para executar no Supabase quando ligar online)
- SQL em `supabase/migrations/consolidated-ready.sql`
- Inclui: CREATE TABLE, RLS, indexes, Realtime publication

---
