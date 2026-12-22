import { act, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { siteSettings } from '@/content/fixtures/site-settings';
import { ClosureNotice } from './ClosureNotice';
import { CLOSURE_NOTICE_SCRIPT } from './ClosureNoticeScript';
import { OpenNowBadge } from './OpenNowBadge';

const props = { closures: siteSettings.closures, hours: siteSettings.hours, buildDate: '2026-12-22' };
const schedule = { hours: siteSettings.hours, closures: siteSettings.closures };
const setNow = (iso: string) => vi.useFakeTimers({ now: new Date(`${iso}-03:00`), toFake: ['Date', 'setInterval', 'clearInterval'] });

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('ClosureNotice', () => {
  it('mostra um único texto, o do dia', () => {
    setNow('2026-12-29T10:00:00');
    render(<ClosureNotice {...props} />);
    const notice = screen.getByRole('region', { name: 'Recesso de fim de ano' });
    expect(notice).toHaveTextContent(/^Recesso de fim de ano: estaremos fechados de 31\/12 a 03\/01\. Retornaremos ao atendimento normal em 04\/01\.$/);
    expect(notice.querySelectorAll('p')).toHaveLength(1);
  });

  it('com a página aberta, troca de texto na virada do ano e sai do ar em 04/01', () => {
    setNow('2026-12-30T23:59:30');
    const { container } = render(<><ClosureNotice {...props} /><OpenNowBadge schedule={schedule} tone="dark" /></>);
    expect(container).toHaveTextContent('estaremos fechados de 31/12 a 03/01');
    expect(container).toHaveTextContent('Fechado agora');
    act(() => vi.advanceTimersByTime(60_000));
    expect(container).toHaveTextContent('estamos fechados. Retornaremos ao atendimento normal na segunda-feira, 04/01.');
    expect(container).toHaveTextContent('Fechado • Retornamos em 04/01');
    vi.setSystemTime(new Date('2027-01-04T08:00:00-03:00'));
    act(() => vi.advanceTimersByTime(60_000));
    expect(container.querySelector('[data-closure-notice]')).toBeNull();
    expect(container).toHaveTextContent(/^Aberto agora$/);
  });
});

describe('ClosureNoticeScript (antes da primeira pintura, sobre o HTML do build)', () => {
  function visibleTextOn(iso: string): string | null {
    setNow(iso);
    document.body.innerHTML = renderToString(<ClosureNotice {...props} />);
    new Function(CLOSURE_NOTICE_SCRIPT)();
    const notice = document.querySelector<HTMLElement>('[data-closure-notice]');
    if (!notice || notice.hidden) return null;
    const visible = [...notice.querySelectorAll('p')].filter((p) => !p.hidden);
    expect(visible).toHaveLength(1);
    return visible[0]?.textContent ?? null;
  }

  it.each([
    ['2026-12-23T23:59:59', 'estaremos fechados de 24 a 27/12'],
    ['2026-12-24T00:00:00', 'estamos fechados até 27/12'],
    ['2026-12-27T23:59:59', 'estamos fechados até 27/12'],
    ['2026-12-28T00:00:00', 'estaremos fechados de 31/12 a 03/01'],
    ['2026-12-31T00:00:00', 'estamos fechados. Retornaremos'],
    ['2027-01-01T00:00:00', 'estamos fechados. Retornaremos'],
    ['2027-01-03T23:59:59', 'estamos fechados. Retornaremos'],
  ])('%s', (iso, text) => {
    expect(visibleTextOn(iso)).toContain(text);
  });

  it('esconde a faixa a partir de 04/01', () => {
    expect(visibleTextOn('2027-01-04T00:00:00')).toBeNull();
  });
});
