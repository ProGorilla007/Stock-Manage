'use strict';

/* =========================================================
 * 部材注文アプリ
 * データはすべてこの端末（localStorage）に保存される。
 * ========================================================= */

const STORE_KEY = 'stock-manage-v1';

const DEFAULT_SUBJECT = '部材注文のお願い（{日付}）';
const DEFAULT_BODY = `{注文先}
{担当者} 様

いつもお世話になっております。
{会社名}の{名前}です。

下記の部材の注文をお願いいたします。

{品目}

以上、よろしくお願いいたします。

{署名}`;

const CATEGORIES = ['エアコン関連', '電気関連', '消耗品・金物'];

// 初期リスト（LINEメモから抜き出した案）。アプリの設定から自由に変更できる。
const DEFAULT_ITEMS = [
  // エアコン関連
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
  // 電気関連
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
  // 消耗品・金物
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

/* ---------------- state ---------------- */

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

function defaultState() {
  const s1 = 'sup-shinmei';
  const s2 = 'sup-other';
  return {
    version: 1,
    settings: {
      company: '',
      name: '',
      signature: '',
      subject: DEFAULT_SUBJECT,
      body: DEFAULT_BODY,
    },
    categories: CATEGORIES.slice(),
    suppliers: [
      { id: s1, name: '新明電材株式会社', person: 'ご担当者', email: '', cc: '' },
      { id: s2, name: 'その他', person: 'ご担当者', email: '', cc: '' },
    ],
    items: DEFAULT_ITEMS.map(([category, name, spec, unit]) => ({
      id: uid(), category, name, spec, unit, supplierId: s1,
    })),
    cart: {},        // itemId -> qty
    extras: [],      // 一回限りの品目 {id, name, qty, unit, supplierId}
    history: [],     // {id, date, supplierId, supplierName, lines:[{name, spec, qty, unit}]}
  };
}

function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return defaultState();
    const s = JSON.parse(raw);
    const d = defaultState();
    return {
      ...d, ...s,
      settings: { ...d.settings, ...(s.settings || {}) },
      cart: s.cart || {},
      extras: s.extras || [],
      history: s.history || [],
    };
  } catch (e) {
    console.error(e);
    return defaultState();
  }
}

let state = load();
function save() { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }

const ui = { tab: 'order', category: 'all', query: '', settingsPage: null };

/* ---------------- helpers ---------------- */

const $ = (sel, root = document) => root.querySelector(sel);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const supplierById = (id) => state.suppliers.find((s) => s.id === id) || state.suppliers[0];
const itemById = (id) => state.items.find((i) => i.id === id);

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { t.hidden = true; }, 2200);
}

function todayLabel(d = new Date()) {
  const w = '日月火水木金土'[d.getDay()];
  return `${d.getMonth() + 1}月${d.getDate()}日（${w}）`;
}

function fmtDateTime(iso) {
  const d = new Date(iso);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function cartCount() {
  const n = Object.values(state.cart).filter((q) => q > 0).length;
  return n + state.extras.length;
}

function updateBadge() {
  const b = $('#cartBadge');
  const n = cartCount();
  b.hidden = n === 0;
  b.textContent = n;
}

function setQty(itemId, qty) {
  qty = Math.max(0, Math.min(9999, Math.floor(Number(qty) || 0)));
  if (qty > 0) state.cart[itemId] = qty; else delete state.cart[itemId];
  save();
  updateBadge();
  return qty;
}

/* 注文リストを注文先ごとにまとめる */
function groupedCart() {
  const groups = new Map();
  const push = (supplierId, line) => {
    const sup = supplierById(supplierId);
    if (!groups.has(sup.id)) groups.set(sup.id, { supplier: sup, lines: [] });
    groups.get(sup.id).lines.push(line);
  };
  for (const item of state.items) {
    const qty = state.cart[item.id];
    if (qty > 0) push(item.supplierId, { kind: 'item', id: item.id, name: item.name, spec: item.spec, qty, unit: item.unit });
  }
  for (const ex of state.extras) {
    push(ex.supplierId, { kind: 'extra', id: ex.id, name: ex.name, spec: ex.spec || '', qty: ex.qty, unit: ex.unit || '' });
  }
  // 存在しない品目IDがカートに残っていたら掃除
  for (const id of Object.keys(state.cart)) if (!itemById(id)) delete state.cart[id];
  return [...groups.values()];
}

function lineText(l) {
  return `・${l.name}${l.spec ? '　' + l.spec : ''}　${l.qty}${l.unit}`;
}

function fillTemplate(tpl, supplier, lines) {
  const s = state.settings;
  const map = {
    '{注文先}': supplier.name,
    '{担当者}': supplier.person || 'ご担当者',
    '{日付}': todayLabel(),
    '{会社名}': s.company || '（会社名）',
    '{名前}': s.name || '（名前）',
    '{署名}': s.signature || '',
    '{品目}': lines.map(lineText).join('\n'),
  };
  return tpl.replace(/\{(注文先|担当者|日付|会社名|名前|署名|品目)\}/g, (m) => map[m]).replace(/\n{3,}$/,'\n').trimEnd();
}

function buildMail(group) {
  const subject = fillTemplate(state.settings.subject, group.supplier, group.lines);
  const body = fillTemplate(state.settings.body, group.supplier, group.lines);
  return { subject, body };
}

function mailtoUrl(supplier, subject, body) {
  const to = (supplier.email || '').trim();
  const params = [];
  if ((supplier.cc || '').trim()) params.push('cc=' + encodeURIComponent(supplier.cc.trim()));
  params.push('subject=' + encodeURIComponent(subject));
  params.push('body=' + encodeURIComponent(body.replace(/\n/g, '\r\n')));
  return `mailto:${to}?${params.join('&')}`;
}

/* ---------------- dialog ---------------- */

function openDialog(html, onSubmit) {
  const dlg = $('#dlg');
  const form = $('#dlgForm');
  form.innerHTML = html;
  form.onsubmit = (e) => {
    const action = e.submitter && e.submitter.value;
    if (action === 'cancel') return;
    if (onSubmit) {
      const keepOpen = onSubmit(action, new FormData(form)) === false;
      if (keepOpen) e.preventDefault();
    }
  };
  dlg.showModal();
  const first = form.querySelector('input:not([type=hidden]), textarea, select');
  if (first && !('ontouchstart' in window)) first.focus();
}

function closeDialog() { $('#dlg').close(); }

/* ---------------- views ---------------- */

const views = {};

views.order = () => {
  const q = ui.query.trim().toLowerCase();
  const cats = state.categories;
  const chips = ['all', ...cats].map((c) =>
    `<button class="chip ${ui.category === c ? 'active' : ''}" data-cat="${esc(c)}">${c === 'all' ? 'すべて' : esc(c)}</button>`).join('');

  const filtered = state.items.filter((i) =>
    (ui.category === 'all' || i.category === ui.category) &&
    (!q || `${i.name} ${i.spec}`.toLowerCase().includes(q)));

  let body = '';
  const showCats = ui.category === 'all' ? [...cats, ...new Set(filtered.map((i) => i.category).filter((c) => !cats.includes(c)))] : [ui.category];
  for (const cat of showCats) {
    const rows = filtered.filter((i) => i.category === cat);
    if (!rows.length) continue;
    body += `<section class="card"><h2>${esc(cat)}</h2>${rows.map(itemRow).join('')}</section>`;
  }
  if (!body) body = `<div class="empty">該当する部材がありません。<br>設定 → 部材の管理 から追加できます。</div>`;

  return `
    <input class="search" type="search" placeholder="部材をさがす（例：ドレン、VVF）" value="${esc(ui.query)}" id="search">
    <div class="chips">${chips}</div>
    <div id="itemList">${body}</div>
    <button class="btn sub" data-act="add-extra">＋ リストにない物を追加</button>`;
};

function itemRow(i) {
  const qty = state.cart[i.id] || 0;
  return `
    <div class="row ${qty ? 'picked' : ''}" data-item="${i.id}">
      <div class="info">
        <div class="name">${esc(i.name)}</div>
        ${i.spec ? `<div class="spec">${esc(i.spec)}</div>` : ''}
      </div>
      <div class="stepper">
        <button type="button" data-step="-1" aria-label="減らす">−</button>
        <input class="qty" type="text" inputmode="numeric" pattern="[0-9]*" value="${qty || ''}" placeholder="0" aria-label="数量">
        <span class="unit">${esc(i.unit)}</span>
        <button type="button" class="plus" data-step="1" aria-label="増やす">＋</button>
      </div>
    </div>`;
}

views.cart = () => {
  const groups = groupedCart();
  if (!groups.length) {
    return `<div class="empty">注文リストは空です。<br>「部材」タブで足りない物の数量を入れてください。</div>`;
  }
  const noName = !state.settings.name || !state.settings.company;
  return (noName ? `<div class="warn">設定 → メールの文面 で会社名と名前を入れると、メールに自動で入ります。</div>` : '') +
    groups.map((g) => `
    <section class="card">
      <h2>${esc(g.supplier.name)}（${g.lines.length}品目）</h2>
      ${g.lines.map((l) => `
        <div class="line">
          <div>${esc(l.name)}${l.spec ? `<span class="note">　${esc(l.spec)}</span>` : ''}</div>
          <div><span class="q">${l.qty}${esc(l.unit)}</span>
            <button class="x" data-act="remove-line" data-kind="${l.kind}" data-id="${l.id}" aria-label="削除">✕</button></div>
        </div>`).join('')}
      <div class="pad">
        ${g.supplier.email ? '' : `<div class="warn">${esc(g.supplier.name)} のメールアドレスが未登録です（設定 → 注文先の管理）。</div>`}
        <button class="btn" data-act="mail" data-sup="${g.supplier.id}">✉️ 注文メールを作成</button>
      </div>
    </section>`).join('') +
    `<button class="btn sub" data-act="add-extra">＋ リストにない物を追加</button>
     <button class="btn danger" data-act="clear-cart">注文リストを全部消す</button>`;
};

views.history = () => {
  if (!state.history.length) return `<div class="empty">まだ注文履歴はありません。<br>メールを送ったあと「送信済みにする」を押すとここに残ります。</div>`;
  return state.history.map((h) => `
    <section class="card"><div class="pad">
      <div class="hist-head"><span class="hist-date">${fmtDateTime(h.date)}</span><span class="hist-sup">${esc(h.supplierName)}</span></div>
      <div class="hist-lines">${esc(h.lines.map(lineText).join('\n'))}</div>
      <div class="btns">
        <button class="btn sub" data-act="reorder" data-id="${h.id}">同じ内容をリストに入れる</button>
        <button class="btn sub" style="flex:0 0 80px" data-act="del-history" data-id="${h.id}">削除</button>
      </div>
    </div></section>`).join('');
};

views.settings = () => {
  const page = ui.settingsPage;
  if (page === 'items') return settingsItems();
  if (page === 'suppliers') return settingsSuppliers();
  if (page === 'mail') return settingsMail();
  if (page === 'backup') return settingsBackup();
  return `
    <section class="card">
      <button class="menu-item" data-page="items">部材の管理（${state.items.length}件）</button>
      <button class="menu-item" data-page="suppliers">注文先の管理</button>
      <button class="menu-item" data-page="mail">メールの文面・自分の名前</button>
      <button class="menu-item" data-page="backup">バックアップ・復元</button>
    </section>
    <p class="note">データはこのiPhoneの中だけに保存されます。機種変更の前などは「バックアップ・復元」で保存しておいてください。</p>`;
};

const backLink = `<button class="link" data-page="">‹ 設定に戻る</button>`;

function settingsItems() {
  const cats = [...state.categories, ...new Set(state.items.map((i) => i.category).filter((c) => !state.categories.includes(c)))];
  return backLink + `
    <button class="btn" data-act="item-new">＋ 部材を追加</button>
    <div style="height:12px"></div>` +
    cats.map((cat) => {
      const rows = state.items.filter((i) => i.category === cat);
      return `<section class="card"><h2>${esc(cat)}（${rows.length}）</h2>
        ${rows.map((i) => `<div class="srow">
          <div><div class="name">${esc(i.name)}</div>
            <div class="spec">${esc([i.spec, i.unit, supplierById(i.supplierId).name].filter(Boolean).join(' / '))}</div></div>
          <button class="edit" data-act="item-edit" data-id="${i.id}">編集</button></div>`).join('') || '<div class="pad note">部材がありません</div>'}
      </section>`;
    }).join('') +
    `<section class="card"><h2>分類</h2><div class="pad">
      <p class="note" style="margin-top:0">${state.categories.map(esc).join('、')}</p>
      <button class="btn sub" data-act="cats-edit">分類を編集</button></div></section>`;
}

function settingsSuppliers() {
  return backLink + `
    <section class="card">
      ${state.suppliers.map((s) => `<div class="srow">
        <div><div class="name">${esc(s.name)}</div><div class="spec">${esc(s.email || 'メール未登録')}</div></div>
        <button class="edit" data-act="sup-edit" data-id="${s.id}">編集</button></div>`).join('')}
    </section>
    <button class="btn sub" data-act="sup-new">＋ 注文先を追加</button>`;
}

function settingsMail() {
  const s = state.settings;
  return backLink + `
    <section class="card"><div class="pad">
      <label class="f">会社名・屋号<input id="f-company" value="${esc(s.company)}" placeholder="例：〇〇電設"></label>
      <label class="f">名前<input id="f-name" value="${esc(s.name)}" placeholder="例：山田"></label>
      <label class="f">署名（メールの最後に入る）<textarea id="f-signature" style="min-height:110px" placeholder="例：&#10;〇〇電設　山田太郎&#10;TEL 090-0000-0000">${esc(s.signature)}</textarea></label>
      <label class="f">件名<input id="f-subject" value="${esc(s.subject)}"></label>
      <label class="f">本文<textarea id="f-body">${esc(s.body)}</textarea></label>
      <p class="note">使える差し込み文字：{注文先} {担当者} {日付} {会社名} {名前} {署名} {品目}<br>{品目} の場所に注文リストが「・品名　規格　数量」の形で入ります。</p>
      <button class="btn" data-act="mail-save">保存</button>
      <button class="btn sub" data-act="mail-reset">文面を最初の状態に戻す</button>
    </div></section>`;
}

function settingsBackup() {
  return backLink + `
    <section class="card"><div class="pad">
      <p class="note" style="margin-top:0">部材リスト・注文先・文面・履歴をファイルに保存します。「ファイル」アプリやAirDropで保管できます。</p>
      <button class="btn" data-act="export">バックアップを保存</button>
      <button class="btn sub" data-act="import">バックアップから復元</button>
      <input type="file" id="importFile" accept="application/json,.json" hidden>
    </div></section>
    <section class="card"><div class="pad">
      <button class="btn danger" data-act="reset-all">すべて初期状態に戻す</button>
    </div></section>`;
}

/* ---------------- render ---------------- */

const TITLES = { order: '部材', cart: '注文リスト', history: '注文履歴', settings: '設定' };

function render() {
  $('#title').textContent = TITLES[ui.tab];
  $('#view').innerHTML = views[ui.tab]();
  document.querySelectorAll('.tabbar button').forEach((b) => b.classList.toggle('active', b.dataset.tab === ui.tab));
  updateBadge();
}

function renderItemList() {
  // 検索中は入力欄のフォーカスを保つため、リスト部分だけ描き直す
  const tmp = document.createElement('div');
  tmp.innerHTML = views.order();
  $('#itemList').replaceWith(tmp.querySelector('#itemList'));
  $('.chips').replaceWith(tmp.querySelector('.chips'));
}

/* ---------------- dialogs: forms ---------------- */

function supplierOptions(selected) {
  return state.suppliers.map((s) => `<option value="${s.id}" ${s.id === selected ? 'selected' : ''}>${esc(s.name)}</option>`).join('');
}
function categoryOptions(selected) {
  const cats = state.categories.includes(selected) || !selected ? state.categories : [...state.categories, selected];
  return cats.map((c) => `<option ${c === selected ? 'selected' : ''}>${esc(c)}</option>`).join('');
}

function itemDialog(item) {
  const isNew = !item;
  item = item || { name: '', spec: '', unit: '個', category: ui.category !== 'all' ? ui.category : state.categories[0], supplierId: state.suppliers[0].id };
  openDialog(`
    <h3>${isNew ? '部材を追加' : '部材を編集'}</h3>
    <label class="f">品名<input name="name" required value="${esc(item.name)}" placeholder="例：断熱ドレンホース"></label>
    <label class="f">サイズ・品番（任意）<input name="spec" value="${esc(item.spec)}" placeholder="例：25 / WTF19313WK"></label>
    <label class="f">単位<input name="unit" value="${esc(item.unit)}" placeholder="個・本・巻・箱など"></label>
    <label class="f">分類<select name="category">${categoryOptions(item.category)}</select></label>
    <label class="f">注文先<select name="supplierId">${supplierOptions(item.supplierId)}</select></label>
    <button class="btn" value="save">保存</button>
    ${isNew ? '' : '<button class="btn danger" value="delete" formnovalidate>この部材を削除</button>'}
    <button class="btn sub" value="cancel" formnovalidate>キャンセル</button>`,
  (action, fd) => {
    if (action === 'delete') {
      if (!confirm(`「${item.name}」を削除しますか？`)) return false;
      state.items = state.items.filter((i) => i.id !== item.id);
      delete state.cart[item.id];
      save(); render(); toast('削除しました');
      return;
    }
    const data = {
      name: fd.get('name').trim(), spec: fd.get('spec').trim(), unit: fd.get('unit').trim(),
      category: fd.get('category'), supplierId: fd.get('supplierId'),
    };
    if (!data.name) return false;
    if (isNew) state.items.push({ id: uid(), ...data });
    else Object.assign(item, data);
    save(); render(); toast('保存しました');
  });
}

function extraDialog() {
  openDialog(`
    <h3>リストにない物を追加</h3>
    <p class="note" style="margin-top:0">今回だけの注文に使います。いつも頼む物なら 設定 → 部材の管理 に登録すると便利です。</p>
    <label class="f">品名<input name="name" required placeholder="例：換気扇 VD-15ZC"></label>
    <label class="f">サイズ・品番（任意）<input name="spec"></label>
    <div class="btns">
      <label class="f" style="flex:1">数量<input name="qty" type="number" inputmode="numeric" min="1" value="1" required></label>
      <label class="f" style="flex:1">単位<input name="unit" value="個"></label>
    </div>
    <label class="f">注文先<select name="supplierId">${supplierOptions(state.suppliers[0].id)}</select></label>
    <label class="f" style="display:flex;align-items:center;gap:8px;color:var(--text)"><input type="checkbox" name="register" style="width:auto;margin:0"> 部材リストにも登録する</label>
    <button class="btn" value="save">注文リストに入れる</button>
    <button class="btn sub" value="cancel" formnovalidate>キャンセル</button>`,
  (action, fd) => {
    const name = fd.get('name').trim();
    const qty = Math.max(1, parseInt(fd.get('qty'), 10) || 1);
    const spec = fd.get('spec').trim();
    const unit = fd.get('unit').trim();
    const supplierId = fd.get('supplierId');
    if (!name) return false;
    if (fd.get('register')) {
      const category = ui.category !== 'all' ? ui.category : state.categories[state.categories.length - 1];
      const item = { id: uid(), name, spec, unit, category, supplierId };
      state.items.push(item);
      state.cart[item.id] = qty;
    } else {
      state.extras.push({ id: uid(), name, spec, qty, unit, supplierId });
    }
    save(); render(); toast('注文リストに入れました');
  });
}

function supplierDialog(sup) {
  const isNew = !sup;
  sup = sup || { name: '', person: 'ご担当者', email: '', cc: '' };
  const used = !isNew && state.items.some((i) => i.supplierId === sup.id);
  openDialog(`
    <h3>${isNew ? '注文先を追加' : '注文先を編集'}</h3>
    <label class="f">会社名<input name="name" required value="${esc(sup.name)}"></label>
    <label class="f">担当者名（メールの宛名）<input name="person" value="${esc(sup.person)}" placeholder="例：佐藤（空なら「ご担当者」）"></label>
    <label class="f">メールアドレス<input name="email" type="email" inputmode="email" autocapitalize="off" value="${esc(sup.email)}" placeholder="order@example.co.jp"></label>
    <label class="f">CC（任意）<input name="cc" type="email" inputmode="email" autocapitalize="off" value="${esc(sup.cc)}"></label>
    <button class="btn" value="save">保存</button>
    ${!isNew && state.suppliers.length > 1 ? `<button class="btn danger" value="delete" formnovalidate>この注文先を削除</button>` : ''}
    <button class="btn sub" value="cancel" formnovalidate>キャンセル</button>`,
  (action, fd) => {
    if (action === 'delete') {
      const fallback = state.suppliers.find((s) => s.id !== sup.id);
      const msg = used ? `「${sup.name}」を削除しますか？\nこの注文先の部材は「${fallback.name}」に移ります。` : `「${sup.name}」を削除しますか？`;
      if (!confirm(msg)) return false;
      state.items.forEach((i) => { if (i.supplierId === sup.id) i.supplierId = fallback.id; });
      state.extras.forEach((e) => { if (e.supplierId === sup.id) e.supplierId = fallback.id; });
      state.suppliers = state.suppliers.filter((s) => s.id !== sup.id);
      save(); render(); toast('削除しました');
      return;
    }
    const data = {
      name: fd.get('name').trim(), person: fd.get('person').trim() || 'ご担当者',
      email: fd.get('email').trim(), cc: fd.get('cc').trim(),
    };
    if (!data.name) return false;
    if (isNew) state.suppliers.push({ id: uid(), ...data });
    else Object.assign(sup, data);
    save(); render(); toast('保存しました');
  });
}

function categoriesDialog() {
  openDialog(`
    <h3>分類を編集</h3>
    <p class="note" style="margin-top:0">1行に1つ。並び順もこの順になります。</p>
    <label class="f"><textarea name="cats" style="min-height:160px">${esc(state.categories.join('\n'))}</textarea></label>
    <button class="btn" value="save">保存</button>
    <button class="btn sub" value="cancel" formnovalidate>キャンセル</button>`,
  (action, fd) => {
    const cats = [...new Set(fd.get('cats').split('\n').map((s) => s.trim()).filter(Boolean))];
    if (!cats.length) return false;
    const removed = state.categories.filter((c) => !cats.includes(c));
    // 消えた分類の部材は先頭の分類へ
    state.items.forEach((i) => { if (removed.includes(i.category)) i.category = cats[0]; });
    state.categories = cats;
    if (ui.category !== 'all' && !cats.includes(ui.category)) ui.category = 'all';
    save(); render(); toast('保存しました');
  });
}

function mailDialog(supplierId) {
  const group = groupedCart().find((g) => g.supplier.id === supplierId);
  if (!group) return;
  const { subject, body } = buildMail(group);
  const url = mailtoUrl(group.supplier, subject, body);
  openDialog(`
    <h3>${esc(group.supplier.name)} への注文メール</h3>
    <div class="note">宛先：${esc(group.supplier.email || '（未登録：メールアプリで入力）')}</div>
    <div class="note" style="margin-bottom:8px">件名：${esc(subject)}</div>
    <pre class="mail">${esc(body)}</pre>
    <a class="btn" href="${esc(url)}" id="openMail">✉️ メールアプリで開く</a>
    <button class="btn sub" value="copy" formnovalidate>本文をコピー（LINE・FAX用）</button>
    <button class="btn ok" value="sent" formnovalidate>✔ 送信済みにする</button>
    <p class="note">送信したら「送信済みにする」を押すと、この注文先の分がリストから消えて履歴に残ります。</p>
    <button class="btn sub" value="cancel" formnovalidate>閉じる</button>`,
  (action) => {
    if (action === 'copy') {
      copyText(`${subject}\n\n${body}`);
      return false;
    }
    if (action === 'sent') {
      markSent(group);
    }
  });
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast('コピーしました');
  } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = text; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast('コピーしました'); } catch (_) { toast('コピーできませんでした'); }
    ta.remove();
  }
}

function markSent(group) {
  state.history.unshift({
    id: uid(),
    date: new Date().toISOString(),
    supplierId: group.supplier.id,
    supplierName: group.supplier.name,
    lines: group.lines.map(({ name, spec, qty, unit }) => ({ name, spec, qty, unit })),
  });
  state.history = state.history.slice(0, 200);
  for (const l of group.lines) {
    if (l.kind === 'item') delete state.cart[l.id];
    else state.extras = state.extras.filter((e) => e.id !== l.id);
  }
  save(); render(); toast('送信済みにしました');
}

/* ---------------- events ---------------- */

document.querySelector('.tabbar').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-tab]');
  if (!b) return;
  ui.tab = b.dataset.tab;
  if (ui.tab !== 'settings') ui.settingsPage = null;
  render();
  window.scrollTo(0, 0);
});

const view = $('#view');

view.addEventListener('input', (e) => {
  if (e.target.id === 'search') {
    ui.query = e.target.value;
    renderItemList();
  }
});

view.addEventListener('change', (e) => {
  const qtyInput = e.target.closest('.qty');
  if (qtyInput) {
    const row = qtyInput.closest('.row');
    const q = setQty(row.dataset.item, qtyInput.value.replace(/[^0-9]/g, ''));
    qtyInput.value = q || '';
    row.classList.toggle('picked', q > 0);
  }
  if (e.target.id === 'importFile') importFile(e.target.files[0]);
});

view.addEventListener('focusin', (e) => {
  if (e.target.classList.contains('qty')) e.target.select();
});

view.addEventListener('click', (e) => {
  const t = e.target.closest('button, [data-cat], [data-page]');
  if (!t) return;

  if (t.dataset.step) {
    const row = t.closest('.row');
    const id = row.dataset.item;
    const q = setQty(id, (state.cart[id] || 0) + Number(t.dataset.step));
    row.querySelector('.qty').value = q || '';
    row.classList.toggle('picked', q > 0);
    return;
  }
  if (t.dataset.cat) { ui.category = t.dataset.cat; renderItemList(); return; }
  if (t.dataset.page !== undefined) { ui.settingsPage = t.dataset.page || null; render(); window.scrollTo(0, 0); return; }

  const act = t.dataset.act;
  const id = t.dataset.id;
  switch (act) {
    case 'add-extra': extraDialog(); break;
    case 'remove-line':
      if (t.dataset.kind === 'item') delete state.cart[id];
      else state.extras = state.extras.filter((x) => x.id !== id);
      save(); render(); break;
    case 'clear-cart':
      if (confirm('注文リストを全部消しますか？')) { state.cart = {}; state.extras = []; save(); render(); }
      break;
    case 'mail': mailDialog(t.dataset.sup); break;
    case 'reorder': {
      const h = state.history.find((x) => x.id === id);
      if (!h) break;
      let n = 0;
      for (const l of h.lines) {
        const item = state.items.find((i) => i.name === l.name && (i.spec || '') === (l.spec || ''));
        if (item) state.cart[item.id] = (state.cart[item.id] || 0) + l.qty;
        else state.extras.push({ id: uid(), name: l.name, spec: l.spec, qty: l.qty, unit: l.unit, supplierId: h.supplierId });
        n++;
      }
      save(); updateBadge(); toast(`${n}品目を注文リストに入れました`);
      break;
    }
    case 'del-history':
      if (confirm('この履歴を削除しますか？')) { state.history = state.history.filter((x) => x.id !== id); save(); render(); }
      break;
    case 'item-new': itemDialog(null); break;
    case 'item-edit': itemDialog(itemById(id)); break;
    case 'cats-edit': categoriesDialog(); break;
    case 'sup-new': supplierDialog(null); break;
    case 'sup-edit': supplierDialog(state.suppliers.find((s) => s.id === id)); break;
    case 'mail-save':
      Object.assign(state.settings, {
        company: $('#f-company').value.trim(),
        name: $('#f-name').value.trim(),
        signature: $('#f-signature').value.replace(/\s+$/, ''),
        subject: $('#f-subject').value.trim() || DEFAULT_SUBJECT,
        body: $('#f-body').value || DEFAULT_BODY,
      });
      save(); toast('保存しました');
      break;
    case 'mail-reset':
      if (confirm('件名と本文を最初の状態に戻しますか？（会社名・名前・署名はそのまま）')) {
        state.settings.subject = DEFAULT_SUBJECT; state.settings.body = DEFAULT_BODY; save(); render();
      }
      break;
    case 'export': exportData(); break;
    case 'import': $('#importFile').click(); break;
    case 'reset-all':
      if (confirm('部材リスト・注文先・文面・履歴をすべて初期状態に戻します。よろしいですか？') &&
          confirm('本当に戻しますか？元には戻せません。')) {
        state = defaultState(); save(); ui.settingsPage = null; render(); toast('初期状態に戻しました');
      }
      break;
  }
});

/* ---------------- backup ---------------- */

function exportData() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  const name = `部材注文バックアップ_${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}.json`;
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const file = new File([blob], name, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    navigator.share({ files: [file], title: name }).catch(() => {});
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function importFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (!Array.isArray(data.items) || !Array.isArray(data.suppliers)) throw new Error('形式が違います');
      if (!confirm(`部材${data.items.length}件のバックアップで今のデータを置き換えます。よろしいですか？`)) return;
      localStorage.setItem(STORE_KEY, JSON.stringify(data));
      state = load(); save(); ui.settingsPage = null; render(); toast('復元しました');
    } catch (err) {
      alert('バックアップファイルを読み込めませんでした。\n' + err.message);
    }
  };
  reader.readAsText(file);
}

/* ---------------- start ---------------- */

render();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch((e) => console.warn('SW', e));
}
