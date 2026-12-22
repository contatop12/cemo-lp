import { CLINIC_TIME_ZONE } from '@/lib/closures';

// Roda durante a leitura do HTML, logo depois da faixa e antes da primeira pintura: mostra o texto de hoje ou esconde
// a faixa depois da última data. Sem isto, o texto do dia do build apareceria até o React carregar (e, passado o
// recesso, a faixa surgiria e sumiria, empurrando a página). Só lê os `data-until` gerados por ClosureNotice.
export const CLOSURE_NOTICE_SCRIPT = `(function(){var n=document.querySelector('[data-closure-notice]');if(!n)return;var t=new Date().toLocaleDateString('en-CA',{timeZone:'${CLINIC_TIME_ZONE}'}),p=n.querySelectorAll('[data-until]'),f=false;for(var i=0;i<p.length;i++){var a=!f&&p[i].getAttribute('data-until')>=t;p[i].hidden=!a;f=f||a}n.hidden=!f})();`;

export function ClosureNoticeScript() {
  return <script id="closure-notice-today" dangerouslySetInnerHTML={{ __html: CLOSURE_NOTICE_SCRIPT }} />;
}
