import { useSyncExternalStore } from 'react';

/* =========================================================
 * データはすべてこの端末（localStorage）に保存する。
 * 初版（素のJS版）と同じキーを使うので、データはそのまま引き継がれる。
 * ========================================================= */

export const STORE_KEY = 'stock-manage-v1';

export type Item = {
  id: string;
  category: string;
  name: string;
  /** 品番（メーカーの型番）。あれば一番大きく表示する */
  code: string;
  /** サイズ・規格 */
  spec: string;
  unit: string;
  supplierId: string;
};

export type Supplier = {
  id: string;
  name: string;
  person: string;
  email: string;
  cc: string;
};

export type Extra = {
  id: string;
  name: string;
  code: string;
  spec: string;
  qty: number;
  unit: string;
  supplierId: string;
};

export type HistoryLine = { name: string; code?: string; spec: string; qty: number; unit: string };

export type HistoryEntry = {
  id: string;
  date: string;
  supplierId: string;
  supplierName: string;
  lines: HistoryLine[];
};

export type Settings = {
  company: string;
  name: string;
  signature: string;
  subject: string;
  body: string;
  /** 注文メールを開くアプリ */
  mailApp: MailApp;
};

export type MailApp = 'mail' | 'gmail';

export type State = {
  version: 1;
  settings: Settings;
  categories: string[];
  suppliers: Supplier[];
  items: Item[];
  cart: Record<string, number>;
  extras: Extra[];
  history: HistoryEntry[];
};

export const DEFAULT_SUBJECT = '部材注文のお願い（{日付}）';
export const DEFAULT_BODY = `{注文先}
{担当者} 様

いつもお世話になっております。
{会社名}の{名前}です。

下記の部材の注文をお願いいたします。

{品目}

以上、よろしくお願いいたします。

{署名}`;

const CATEGORIES = ['エアコン関連', '電気関連', '消耗品・金物'];

// 初期リスト（LINEメモから抜き出した案）。アプリの設定から自由に変更できる。
const DEFAULT_ITEMS: [string, string, string, string][] = [
  ['エアコン関連', '断熱ドレンホース', '25', '本'],
  ['エアコン関連', 'ソフトカフス', '20', '個'],
  ['エアコン関連', 'ドレン異径ジョイント', '16-20', '個'],
  ['エアコン関連', 'ドレン異径ジョイント', '20-25', '個'],
  ['エアコン関連', '冷媒ユニオン', '2分-2分', '個'],
  ['エアコン関連', '冷媒ユニオン', '2分-3分', '個'],
  ['エアコン関連', '塩ビ管', 'VP20', '本'],
  ['エアコン関連', '塩ビ管', 'VP25', '本'],
  ['エアコン関連', 'エルボ', '20', '個'],
  ['エアコン関連', 'エルボ', '25', '個'],
  ['エアコン関連', 'ストレートジョイント', 'VP20', '個'],
  ['エアコン関連', '配管パテ', '', '個'],
  ['エアコン関連', 'エアロテープ', '', '巻'],
  ['エアコン関連', 'Fコテープ', '', '巻'],
  ['エアコン関連', 'アルミテープ', '', '巻'],
  ['エアコン関連', 'シールテープ', '', '巻'],
  ['エアコン関連', '防振ゴム', '', '個'],
  ['エアコン関連', '屋根置き架台', '', '台'],
  ['電気関連', 'VVF電線', '1.6mm', '巻'],
  ['電気関連', 'VVF電線', '2.0mm', '巻'],
  ['電気関連', 'モール', '', '本'],
  ['電気関連', 'モール入角', '', '個'],
  ['電気関連', 'アース付きコンセント', 'WTF19313WK', '個'],
  ['電気関連', 'アースダブルコンセント', 'WTF1532WK', '個'],
  ['電気関連', 'フルカラーコンセント 2口', 'WTF135239W', '個'],
  ['電気関連', 'フルカラーコンセント 3口', '', '個'],
  ['電気関連', '200Vコンセント', 'WTF19223WK', '個'],
  ['電気関連', 'フルカラースイッチ', '', '個'],
  ['電気関連', 'コンセントプレート', 'WTF8003W', '枚'],
  ['電気関連', 'コンセントプレート スクエア', 'WT8101W', '枚'],
  ['電気関連', 'メクラプレート', '', '枚'],
  ['電気関連', '露出ボックス', '', '個'],
  ['電気関連', 'スイッチボックス', '', '個'],
  ['電気関連', '子ブレーカー', '20A', '個'],
  ['電気関連', '子ブレーカー 漏電付き', '30A', '個'],
  ['電気関連', 'サドル', '', '個'],
  ['電気関連', '片サドル', '', '個'],
  ['消耗品・金物', 'インシュロック', '', '袋'],
  ['消耗品・金物', 'ピアスビス', '16', '箱'],
  ['消耗品・金物', 'コンビス', '20mm', '箱'],
  ['消耗品・金物', '吊りボルト', 'M10', '本'],
  ['消耗品・金物', 'ナット', 'M10', '袋'],
  ['消耗品・金物', '座金', 'M10', '袋'],
  ['消耗品・金物', 'C金', '', '個'],
  ['消耗品・金物', 'ホッチキス針', '', '箱'],
  ['消耗品・金物', 'コーキング', '栗色', '本'],
  ['消耗品・金物', '手袋', '', '双'],
  ['消耗品・金物', '養生テープ', '', '巻'],
];

/** 「WTF19313WK」のような品番らしい文字列か（VP20・M10・1.6mm などのサイズは除く） */
export function looksLikeCode(v: string) {
  return /^(?=(?:.*[A-Za-z]){2})(?=(?:.*\d){3})[A-Za-z0-9\-\/()]{5,}$/.test(v.trim());
}

/** 以前の版で「サイズ・品番」欄に入っていた品番を、品番欄へ移す */
function withCode<T extends { spec: string; code?: string }>(x: T): T & { code: string } {
  if (typeof x.code === 'string') return x as T & { code: string };
  return looksLikeCode(x.spec || '') ? { ...x, code: x.spec.trim(), spec: '' } : { ...x, code: '' };
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export function defaultState(): State {
  const s1 = 'sup-shinmei';
  return {
    version: 1,
    settings: { company: '', name: '', signature: '', subject: DEFAULT_SUBJECT, body: DEFAULT_BODY, mailApp: 'mail' },
    categories: CATEGORIES.slice(),
    suppliers: [
      { id: s1, name: '新明電材株式会社', person: 'ご担当者', email: '', cc: '' },
      { id: 'sup-other', name: 'その他', person: 'ご担当者', email: '', cc: '' },
    ],
    items: DEFAULT_ITEMS.map(([category, name, spec, unit]) => withCode({ id: uid(), category, name, spec, unit, supplierId: s1 })),
    cart: {},
    extras: [],
    history: [],
  };
}

export function normalize(s: Partial<State>): State {
  const d = defaultState();
  return {
    ...d,
    ...s,
    version: 1,
    settings: { ...d.settings, ...(s.settings || {}) },
    categories: s.categories?.length ? s.categories : d.categories,
    suppliers: s.suppliers?.length ? s.suppliers : d.suppliers,
    items: (s.items || d.items).map(withCode),
    cart: s.cart || {},
    extras: (s.extras || []).map(withCode),
    history: s.history || [],
  };
}

function load(): State {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return defaultState();
    const s = normalize(JSON.parse(raw));
    // 以前の版のデータを新しい形（品番欄あり）で保存し直す
    localStorage.setItem(STORE_KEY, JSON.stringify(s));
    return s;
  } catch (e) {
    console.error(e);
    return defaultState();
  }
}

/* ---------------- store ---------------- */

let state: State = load();
const listeners = new Set<() => void>();

export function getState() {
  return state;
}

export function setState(next: State | ((s: State) => State)) {
  state = typeof next === 'function' ? next(state) : next;
  localStorage.setItem(STORE_KEY, JSON.stringify(state));
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useStore<T>(selector: (s: State) => T): T {
  return useSyncExternalStore(subscribe, () => selector(state));
}

/* ---------------- selectors / helpers ---------------- */

export function supplierById(s: State, id: string): Supplier {
  return s.suppliers.find((x) => x.id === id) || s.suppliers[0];
}

/** 部材に設定されている分類のうち、分類一覧にない物も含めた全分類 */
export function allCategories(s: Pick<State, 'items' | 'categories'>): string[] {
  const extra = [...new Set(s.items.map((i) => i.category))].filter((c) => !s.categories.includes(c));
  return [...s.categories, ...extra];
}

export function cartCount(s: State): number {
  return Object.values(s.cart).filter((q) => q > 0).length + s.extras.length;
}

export type CartLine = HistoryLine & { kind: 'item' | 'extra'; id: string };
export type CartGroup = { supplier: Supplier; lines: CartLine[] };

export function groupedCart(s: State): CartGroup[] {
  const groups = new Map<string, CartGroup>();
  const push = (supplierId: string, line: CartLine) => {
    const sup = supplierById(s, supplierId);
    if (!groups.has(sup.id)) groups.set(sup.id, { supplier: sup, lines: [] });
    groups.get(sup.id)!.lines.push(line);
  };
  for (const item of s.items) {
    const qty = s.cart[item.id];
    if (qty > 0) push(item.supplierId, { kind: 'item', id: item.id, name: item.name, code: item.code, spec: item.spec, qty, unit: item.unit });
  }
  for (const ex of s.extras) {
    push(ex.supplierId, { kind: 'extra', id: ex.id, name: ex.name, code: ex.code || '', spec: ex.spec || '', qty: ex.qty, unit: ex.unit || '' });
  }
  return [...groups.values()];
}

/* ---------------- actions ---------------- */

function withCategory(categories: string[], category: string) {
  return category && !categories.includes(category) ? [...categories, category] : categories;
}

export const actions = {
  setQty(itemId: string, qty: number) {
    const q = Math.max(0, Math.min(9999, Math.floor(qty) || 0));
    setState((s) => {
      const cart = { ...s.cart };
      if (q > 0) cart[itemId] = q;
      else delete cart[itemId];
      return { ...s, cart };
    });
  },
  removeLine(kind: 'item' | 'extra', id: string) {
    setState((s) => {
      if (kind === 'item') {
        const cart = { ...s.cart };
        delete cart[id];
        return { ...s, cart };
      }
      return { ...s, extras: s.extras.filter((e) => e.id !== id) };
    });
  },
  clearCart() {
    setState((s) => ({ ...s, cart: {}, extras: [] }));
  },
  addExtra(ex: Omit<Extra, 'id'>, register: boolean, category: string) {
    setState((s) => {
      if (register) {
        const cat = category.trim() || s.categories[0];
        const item: Item = { id: uid(), name: ex.name, code: ex.code, spec: ex.spec, unit: ex.unit, supplierId: ex.supplierId, category: cat };
        return { ...s, categories: withCategory(s.categories, cat), items: [...s.items, item], cart: { ...s.cart, [item.id]: ex.qty } };
      }
      return { ...s, extras: [...s.extras, { ...ex, id: uid() }] };
    });
  },
  markSent(group: CartGroup) {
    setState((s) => {
      const cart = { ...s.cart };
      const extraIds = new Set<string>();
      for (const l of group.lines) {
        if (l.kind === 'item') delete cart[l.id];
        else extraIds.add(l.id);
      }
      const entry: HistoryEntry = {
        id: uid(),
        date: new Date().toISOString(),
        supplierId: group.supplier.id,
        supplierName: group.supplier.name,
        lines: group.lines.map(({ name, code, spec, qty, unit }) => ({ name, code: code || '', spec, qty, unit })),
      };
      return { ...s, cart, extras: s.extras.filter((e) => !extraIds.has(e.id)), history: [entry, ...s.history].slice(0, 200) };
    });
  },
  reorder(entryId: string): number {
    const h = state.history.find((x) => x.id === entryId);
    if (!h) return 0;
    setState((s) => {
      const cart = { ...s.cart };
      const extras = [...s.extras];
      for (const l of h.lines) {
        const item = l.code
          ? s.items.find((i) => i.code === l.code)
          : s.items.find((i) => !i.code && i.name === l.name && (i.spec || '') === (l.spec || ''));
        if (item) cart[item.id] = (cart[item.id] || 0) + l.qty;
        else extras.push({ id: uid(), name: l.name, code: l.code || '', spec: l.spec, qty: l.qty, unit: l.unit, supplierId: h.supplierId });
      }
      return { ...s, cart, extras };
    });
    return h.lines.length;
  },
  deleteHistory(id: string) {
    setState((s) => ({ ...s, history: s.history.filter((h) => h.id !== id) }));
  },
  saveItem(data: Omit<Item, 'id'>, id?: string) {
    setState((s) => ({
      ...s,
      // 新しく作った分類なら、分類一覧の最後に足す
      categories: withCategory(s.categories, data.category),
      items: id ? s.items.map((i) => (i.id === id ? { ...i, ...data } : i)) : [...s.items, { id: uid(), ...data }],
    }));
  },
  deleteItem(id: string) {
    setState((s) => {
      const cart = { ...s.cart };
      delete cart[id];
      return { ...s, cart, items: s.items.filter((i) => i.id !== id) };
    });
  },
  saveSupplier(data: Omit<Supplier, 'id'>, id?: string) {
    setState((s) => ({
      ...s,
      suppliers: id ? s.suppliers.map((x) => (x.id === id ? { ...x, ...data } : x)) : [...s.suppliers, { id: uid(), ...data }],
    }));
  },
  deleteSupplier(id: string) {
    setState((s) => {
      const fallback = s.suppliers.find((x) => x.id !== id);
      if (!fallback) return s;
      return {
        ...s,
        suppliers: s.suppliers.filter((x) => x.id !== id),
        items: s.items.map((i) => (i.supplierId === id ? { ...i, supplierId: fallback.id } : i)),
        extras: s.extras.map((e) => (e.supplierId === id ? { ...e, supplierId: fallback.id } : e)),
      };
    });
  },
  saveCategories(cats: string[]) {
    setState((s) => {
      const removed = s.categories.filter((c) => !cats.includes(c));
      return {
        ...s,
        categories: cats,
        items: s.items.map((i) => (removed.includes(i.category) ? { ...i, category: cats[0] } : i)),
      };
    });
  },
  saveSettings(settings: Partial<Settings>) {
    setState((s) => ({ ...s, settings: { ...s.settings, ...settings } }));
  },
  replaceAll(next: State) {
    setState(next);
  },
};
