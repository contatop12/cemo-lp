import { expect, test } from '@playwright/test';

// Relógio do navegador simulado sobre o MESMO build estático: prova que o aviso e o indicador mudam sem novo deploy.
const T = 'Recesso de fim de ano: ';
const CASES: Array<{ at: string; notice: string | null; status: string }> = [
  { at: '2026-12-23T23:59:00', notice: `${T}estaremos fechados de 24 a 27/12 e de 31/12 a 03/01. Atendimento normal de 28 a 30/12 e a partir de 04/01.`, status: 'Fechado agora' },
  { at: '2026-12-24T00:00:00', notice: `${T}estamos fechados até 27/12. Atenderemos normalmente de 28 a 30/12 e teremos novo recesso de 31/12 a 03/01.`, status: 'Fechado • Retornamos em 28/12' },
  { at: '2026-12-28T08:00:00', notice: `${T}estaremos fechados de 31/12 a 03/01. Retornaremos ao atendimento normal em 04/01.`, status: 'Aberto agora' },
  { at: '2026-12-31T10:00:00', notice: `${T}estamos fechados. Retornaremos ao atendimento normal na segunda-feira, 04/01.`, status: 'Fechado • Retornamos em 04/01' },
  { at: '2027-01-01T00:00:00', notice: `${T}estamos fechados. Retornaremos ao atendimento normal na segunda-feira, 04/01.`, status: 'Fechado • Retornamos em 04/01' },
  { at: '2027-01-04T08:00:00', notice: null, status: 'Aberto agora' },
];

for (const { at, notice, status } of CASES) {
  test(`recesso em ${at}`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.clock.setFixedTime(new Date(`${at}-03:00`));
    await page.addInitScript(() => localStorage.setItem('cemo.consent.v1', 'denied'));
    await page.goto('/');

    const section = page.locator('[data-closure-notice]');
    if (notice) await expect(section.locator('p:visible')).toHaveText(notice);

    // Largura ≥ 1024: barra azul. Abaixo disso: dentro do menu.
    if ((page.viewportSize()?.width ?? 0) < 1024) await page.getByRole('button', { name: 'Menu' }).click();
    await expect(page.locator('[data-clinic-status]:visible')).toHaveText(status);

    // Depois da hidratação sobra um texto só (ou nenhuma faixa: o cabeçalho encosta no topo).
    await expect(section).toHaveCount(notice ? 1 : 0);
    if (notice) await expect(section.locator('p')).toHaveCount(1);
    else expect(await page.evaluate(() => document.getElementById('app-root')?.firstElementChild?.matches('script'))).toBe(true);

    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}
