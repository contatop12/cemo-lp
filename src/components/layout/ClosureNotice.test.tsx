import { render, screen } from '@testing-library/react';
import { siteSettings } from '@/content/fixtures/site-settings';
import { ClosureNotice } from './ClosureNotice';

const props = { closures: siteSettings.closures, hours: siteSettings.hours, buildDate: '2026-12-21' };

describe('ClosureNotice', () => {
  afterEach(() => vi.useRealTimers());

  it('mostra só os períodos que faltam no dia de hoje', () => {
    vi.useFakeTimers({ now: new Date('2026-12-29T10:00:00-03:00'), toFake: ['Date'] });
    render(<ClosureNotice {...props} />);
    const notice = screen.getByRole('region', { name: 'Recesso de fim de ano' });
    expect(notice).toHaveTextContent('Não haverá atendimento de 31 de dezembro a 3 de janeiro');
    expect(notice).not.toHaveTextContent('24 a 27');
  });

  it('some depois da última data', () => {
    vi.useFakeTimers({ now: new Date('2027-01-04T08:00:00-03:00'), toFake: ['Date'] });
    const { container } = render(<ClosureNotice {...props} />);
    expect(container).toBeEmptyDOMElement();
  });
});
