import type { CartGroup, HistoryLine, MailApp, Settings, Supplier } from './store';

export function todayLabel(d = new Date()) {
  const w = '日月火水木金土'[d.getDay()];
  return `${d.getMonth() + 1}月${d.getDate()}日（${w}）`;
}

export function fmtDateTime(iso: string) {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function lineText(l: HistoryLine) {
  // 品番があれば先頭に。業者が品番で探せるようにする
  const parts = [l.code, l.name, l.spec].filter(Boolean);
  return `・${parts.join('　')}　${l.qty}${l.unit}`;
}

function fill(tpl: string, settings: Settings, supplier: Supplier, lines: HistoryLine[]) {
  const map: Record<string, string> = {
    '{注文先}': supplier.name,
    '{担当者}': supplier.person || 'ご担当者',
    '{日付}': todayLabel(),
    '{会社名}': settings.company || '（会社名）',
    '{名前}': settings.name || '（名前）',
    '{署名}': settings.signature || '',
    '{品目}': lines.map(lineText).join('\n'),
  };
  return tpl.replace(/\{(注文先|担当者|日付|会社名|名前|署名|品目)\}/g, (m) => map[m]).trimEnd();
}

export function buildMail(settings: Settings, group: CartGroup) {
  return {
    subject: fill(settings.subject, settings, group.supplier, group.lines),
    body: fill(settings.body, settings, group.supplier, group.lines),
  };
}

export function mailtoUrl(supplier: Supplier, subject: string, body: string) {
  const to = (supplier.email || '').trim();
  const params: string[] = [];
  if (supplier.cc?.trim()) params.push('cc=' + encodeURIComponent(supplier.cc.trim()));
  params.push('subject=' + encodeURIComponent(subject));
  params.push('body=' + encodeURIComponent(body.replace(/\n/g, '\r\n')));
  return `mailto:${to}?${params.join('&')}`;
}

/** iPhoneのGmailアプリで、宛先・件名・本文を入れた作成画面を開くURL */
export function gmailUrl(supplier: Supplier, subject: string, body: string) {
  const params: string[] = [];
  const to = (supplier.email || '').trim();
  if (to) params.push('to=' + encodeURIComponent(to));
  if (supplier.cc?.trim()) params.push('cc=' + encodeURIComponent(supplier.cc.trim()));
  params.push('subject=' + encodeURIComponent(subject));
  params.push('body=' + encodeURIComponent(body));
  return `googlegmail:///co?${params.join('&')}`;
}

export const MAIL_APP_LABEL: Record<MailApp, string> = { mail: 'メールアプリ', gmail: 'Gmail' };

export function composeUrl(app: MailApp, supplier: Supplier, subject: string, body: string) {
  return app === 'gmail' ? gmailUrl(supplier, subject, body) : mailtoUrl(supplier, subject, body);
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  }
}
