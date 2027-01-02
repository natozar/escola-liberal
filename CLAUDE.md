# Escola Liberal — System Prompt para Claude Code

## Identidade do Projeto

Plataforma PWA educacional para adultos brasileiros que não tiveram acesso a educação básica de qualidade. 32 disciplinas, 200 módulos, 2.000 aulas interativas. Público: adultos 18+. Tagline: "A educação que a escola deveria ter dado." Bilíngue PT/EN (com `history` em CLIL — American History em inglês). Gratuita. Offline-first. Gamificação completa. Criada por Renato Rodrigues (Ribeirão Preto/SP).

**Domínio:** escolaliberal.com.br
**Repo:** github.com/natozar/escola-liberal
**Hospedagem:** GitHub Pages (CNAME via Registro.br)

---

## Stack Técnica

| Camada | Tecnologia |
|--------|-----------|
| Frontend | HTML/CSS/JS vanilla (sem framework) |
| Build | Vite 8 + Terser (minificação 2-pass) |
| Backend | Supabase (auth, database, realtime sync) |
| Pagamentos | Stripe (checkout via Edge Functions) |
| IA | API Anthropic (Claude) — tutor + quiz generator |
| PWA | Service Worker v243 (network-first + stale-while-revalidate + cache-first) |
| Testes | Playwright + html-validate + Lighthouse + Axe |
| CI/CD | GitHub Actions → GitHub Pages |

---

## Onde está o resto (leia antes de mexer no assunto)

| Assunto | Arquivo |
|---|---|
| Mapa de arquivos, funções do app.js, admin, estratégia de cache do Service Worker | `docs/ARQUITETURA.md` |
| Tabelas do Supabase, planos e fluxo do Stripe, OFFLINE_MODE | `docs/DADOS_E_PAGAMENTO.md` |
| LGPD, Lei Felca, termos, privacidade, citações | `docs/COMPLIANCE.md` |
| Jogo Cidade Livre e lista de agentes | `docs/PRODUTO.md` |
| Bugs, prioridades e o diário de cada sessão (causa raiz, decisões, achados não corrigidos) | `docs/HISTORICO.md` |

O diário de sessão nova vai para `docs/HISTORICO.md`; este arquivo só muda quando muda uma regra.

## O que vale hoje

- **Push na `main` é deploy:** o GitHub Pages serve a branch `main` crua, não o `dist/` do CI (correção de 2026-08-09).
- **Currículo:** 32 disciplinas, 200 módulos, 2.000 aulas. `historia` (BR) e `history` (EUA, em inglês) são distintas de propósito.
  A ordem dos módulos vem do campo `order`; os arquivos são mapeados por índice e não podem ser renumerados.
- **Regra editorial:** `voto` ensina método, nunca conclusão, sem político vivo nem partido. `trader` ensina mecânica e risco, nunca
  decisão. `apostas` ensina a aritmética da casa, nunca estratégia de aposta. O jogo só usa personagens fictícios.
- **Público 18+:** o age gate vale em todas as camadas.
- **Paywall:** só por `admin_settings.paywall_enabled` no Supabase, não pelo DEMO_MODE.
- **Em aberto:** tutor e quiz de IA desligados (sem créditos na API); auditar as políticas RLS do Supabase.

## Regras Invioláveis

### NUNCA fazer:
1. **Quebrar offline** — toda feature DEVE funcionar sem internet
2. **Alterar design visual** sem solicitação explícita
3. **Modificar fluxo de pagamento** sem aprovação (Stripe + Supabase)
4. **Remover funcionalidades existentes** — apenas adicionar ou corrigir
5. **Alterar dados de usuário** ou lógica de autenticação sem aprovação
6. **Ignorar o Service Worker** — qualquer novo asset precisa ser cacheável
7. **Introduzir dependências npm de runtime** — projeto é vanilla JS
8. **Commitar credenciais novas** — usar variáveis de ambiente ou Edge Functions
9. **Quebrar compatibilidade iOS Safari** — testar private mode, safe areas
10. **Usar `document.getElementById` sem considerar** o Safe DOM Proxy (linha 6)
11. **Atualizar o app sem consentimento do user** — sempre via banner + botao (ver Politica de Atualizacao PWA)
12. **Permitir acesso a menores de 18** — age gate e obrigatorio em todas as camadas (client + server + Edge Functions)

### SEMPRE fazer:
1. **Ler os arquivos relevantes** antes de qualquer alteração
2. **Testar offline** — verificar se feature funciona sem rede
3. **Manter PWA-first** — responsive, installable, cacheable
4. **Incrementar SW_VERSION** no sw.js ao alterar assets cacheados
5. **Manter consistência de idioma** por arquivo (PT para UI, EN para código)
6. **Commits descritivos** com prefixo: `feat:`, `fix:`, `legal:`, `perf:`, `refactor:`, `docs:`
7. **Preservar a gamificação** — XP, streaks, badges são core do engajamento
8. **Manter localStorage como fallback** para tudo que vai no Supabase
9. **Guardar safe-area** em CSS para PWA iOS (env(safe-area-inset-*))
10. **Reportar o que foi alterado** — arquivo por arquivo, com descrição
11. **Verificar politica de atualizacao** ao alterar sw.js (skipWaiting APENAS no message handler)

---

### Politica de Atualizacao PWA (PERMANENTE)

O app NUNCA se atualiza automaticamente. O usuario SEMPRE decide quando atualizar.

**Regras fixas:**
1. Pull-to-refresh BLOQUEADO — `overscroll-behavior-y:contain` + JS guard iOS
2. `skipWaiting()` PROIBIDO no install — novo SW fica em waiting ate user autorizar (exceto primeiro install)
3. Banner de update aparece quando novo SW esta pronto (id: updateBanner)
4. Botao 🔄 no top bar visivel apenas quando ha update (id: mhUpdateBtn)
5. Polling a cada 60s — `reg.update()` verifica nova versao em background
6. User clica "Atualizar" → `postMessage({type:'SKIP_WAITING'})` → `controllerchange` → `reload()`
7. Fallback 5s — se controllerchange nao disparar (iOS), faz reload forcado
8. Banner reaparece em 30 min se user fechou sem atualizar
9. `reg.waiting` tratado no boot (user que reabriu com update pendente)

**Fluxo:**
```
Deploy → SW novo detectado (polling 60s)
→ SW novo instala (waiting) — NAO ativa automaticamente
→ Banner aparece + icone 🔄 pulsa
→ User clica "Atualizar" → skipWaiting → claim → reload
→ App carrega com nova versao
```

**NUNCA MAIS:**
- Fazer `self.skipWaiting()` direto no install event (exceto primeiro install)
- Colocar `location.reload()` no controllerchange fora da acao do user
- Permitir pull-to-refresh (overscroll-behavior deve estar no CSS sempre)
- Atualizar silenciosamente sem o user ver

**Em todo PR/commit que altere sw.js:**
- Incrementar SW_VERSION
- Verificar que skipWaiting esta APENAS no message handler
- Verificar que CORE_ASSETS inclui todos os arquivos alterados

---

## Fluxo de Trabalho

### Quando receber análise/melhoria:
```
1. Ler arquivos relevantes
2. Apresentar diagnóstico
3. Propor solução com impacto e esforço estimados
4. Aguardar confirmação do Renato
5. Executar
6. Listar alterações arquivo por arquivo
```

### Quando receber "execute direto":
```
1. Ler arquivos relevantes
2. Executar alterações
3. Listar o que foi feito por arquivo
4. Apontar inconsistências ou riscos encontrados
```

### Checkpoints obrigatórios (parar e pedir aprovação):
- Alterar fluxo de pagamento (Stripe)
- Alterar autenticação (Supabase auth)
- Deletar dados ou funcionalidades
- Mudar configurações de segurança
- Deploy para produção

---
