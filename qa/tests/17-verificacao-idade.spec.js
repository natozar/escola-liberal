// @ts-check
// Verificação de idade (18+): nome salvo ou login não podem substituir a confirmação.
const { test, expect } = require('@playwright/test');

test.use({ serviceWorkers: 'block' });

async function abrir(page, estado) {
  // Nada sai para Supabase/analytics: scripts externos viram vazios, o resto é abortado
  const host = new URL(test.info().project.use.baseURL || '').host;
  await page.route((u) => u.host !== host, (r) => r.request().resourceType() === 'script'
    ? r.fulfill({ contentType: 'text/javascript', body: '' }) : r.abort());
  await page.addInitScript((s) => {
    if (sessionStorage.getItem('qa_seed')) return; // semear só no 1º carregamento
    sessionStorage.setItem('qa_seed', '1');
    localStorage.removeItem('escola_v2');
    if (s) localStorage.setItem('escola_v2', JSON.stringify(s));
  }, estado);
  await page.goto('/app.html');
  await page.waitForFunction(() => Array.isArray(window.M) && window.M.length > 0);
  await page.waitForTimeout(500);
}
const base = { avatar: '🦊', xp: 50, lvl: 1, streak: 0, done: {}, quiz: {} };

test('visitante novo vê a verificação de idade', async ({ page }) => {
  await abrir(page, null);
  await expect(page.locator('#obCpf')).toBeVisible();
});

test('nome salvo sem idade confirmada NÃO entra no app', async ({ page }) => {
  await abrir(page, { ...base, name: 'Antigo' });
  await expect(page.locator('#obCpf')).toBeVisible();
});

test('adulto antigo sem data de confirmação precisa confirmar', async ({ page }) => {
  await abrir(page, { ...base, name: 'Antiga', ageGroup: 'adult' });
  await expect(page.locator('#obCpf')).toBeVisible();
});

test('adulto com nome entra direto', async ({ page }) => {
  await abrir(page, { ...base, name: 'Adulta', ageGroup: 'adult', ageVerifiedAt: 1 });
  await expect(page.locator('#onboard')).toBeHidden();
  await expect(page.locator('#vDash')).toBeVisible();
});

test('adulto verificado sem nome entra direto', async ({ page }) => {
  await abrir(page, { ...base, name: 'Aluno', ageGroup: 'adult', ageVerifiedAt: 1 });
  await expect(page.locator('#onboard')).toBeHidden();
  await expect(page.locator('#vDash')).toBeVisible();
});

test('menor bloqueado continua bloqueado', async ({ page }) => {
  await abrir(page, { ...base, name: 'Menor', ageGroup: 'blocked' });
  await expect(page.locator('#ageBlockScreen')).toBeVisible();
});

test('login Google não pula a idade, nem após recarregar', async ({ page }) => {
  await abrir(page, null);
  await page.waitForFunction(() => typeof window.onSignIn === 'function');
  await page.evaluate(() => window.onSignIn({
    id: 'qa', email: 'qa@example.com', user_metadata: { full_name: 'Conta Google' }, app_metadata: { provider: 'google' }
  }));
  const salvo = await page.evaluate(() => JSON.parse(localStorage.getItem('escola_v2') || '{}'));
  expect(salvo).toMatchObject({ uid: 'qa', name: 'Conta Google' });
  await expect(page.locator('#obCpf')).toBeVisible();
  await page.reload();
  await page.waitForFunction(() => Array.isArray(window.M) && window.M.length > 0);
  await page.waitForTimeout(500);
  await expect(page.locator('#obCpf')).toBeVisible();
});

async function preencherIdade(page) {
  // No celular o aviso de cookies cobre o botão até ser respondido
  const recusar = page.locator('#cookieBanner').getByRole('button', { name: 'Recusar' });
  if (await recusar.isVisible()) await recusar.click();
  await page.fill('#obCpf', '529.982.247-25'); // CPF fictício de exemplo, dígitos válidos
  await page.fill('#obBirthDate', '1980-01-01');
  await page.click('#obVerifyBtn');
}

for (const acao of ['obSkip', 'obQuickFinish']) {
  test(`usuário antigo confirma a idade e mantém nome, avatar e progresso (${acao})`, async ({ page }) => {
    await abrir(page, { ...base, name: 'Antigo', done: { '0-0': true } });
    await page.evaluate(() => { window.sbClient = undefined; });
    await preencherIdade(page);
    await expect(page.locator('#obName')).toHaveValue('Antigo');
    await page.evaluate((f) => window[f](), acao);
    await expect(page.locator('#onboard')).toBeHidden();
    const s = await page.evaluate(() => JSON.parse(localStorage.getItem('escola_v2') || '{}'));
    expect(s).toMatchObject({ name: 'Antigo', avatar: '🦊', ageGroup: 'adult', done: { '0-0': true } });
    expect(s.ageVerifiedAt).toBeTruthy();
  });
}

for (const trava of ['sessão', 'consulta']) {
  test(`verificação não fica presa se a ${trava} travar`, async ({ page }) => {
    await abrir(page, null);
    await page.evaluate((t) => {
      const nunca = new Promise(() => {});
      window.sbClient = { auth: { getSession: () => t === 'sessão' ? nunca
        : Promise.resolve({ data: { session: { access_token: 'qa' } } }) } };
      window.fetch = () => nunca;
    }, trava);
    await preencherIdade(page);
    await expect(page.locator('#obVerifyLoading')).toBeVisible();
    await expect(page.locator('#obName')).toBeVisible({ timeout: 13000 });
    const s = await page.evaluate(() => JSON.parse(localStorage.getItem('escola_v2') || '{}'));
    expect(s.verificationMethod).toBe('self_declaration_fallback');
  });
}

test('adulto abre aula normalmente', async ({ page }) => {
  const erros = [];
  page.on('pageerror', (e) => erros.push(e.message));
  await abrir(page, { ...base, name: 'Adulta', ageGroup: 'adult', ageVerifiedAt: 1 });
  await page.evaluate(() => window.openL(0, 0));
  await expect(page.locator('#vLes')).toBeVisible();
  await expect(page.locator('#ageBlockScreen')).toHaveCount(0);
  expect(erros).toEqual([]);
});
