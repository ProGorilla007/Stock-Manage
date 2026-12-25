import { useEffect, useRef, useState } from 'react';
import { ToggleGroup } from 'radix-ui';
import { ChevronRightIcon, PlusIcon, DownloadIcon, UploadIcon } from '@radix-ui/react-icons';
import {
  actions,
  allCategories,
  defaultState,
  DEFAULT_BODY,
  DEFAULT_SUBJECT,
  getState,
  normalize,
  supplierById,
  useStore,
  type Item,
  type MailApp,
  type Supplier,
} from '../store';
import { CategoryField } from '../components/CategoryField';
import { Button, Field, PartLabel, SectionLabel, SelectField, Sheet, TextArea, useConfirm, useToast } from '../components/ui';

export type SettingsPage = '' | 'items' | 'suppliers' | 'mail' | 'backup';

export function SettingsView({
  page,
  setPage,
  onOpenGuide,
}: {
  page: SettingsPage;
  setPage: (p: SettingsPage) => void;
  onOpenGuide: () => void;
}) {
  if (page === 'items') return <ItemsPage />;
  if (page === 'suppliers') return <SuppliersPage />;
  if (page === 'mail') return <MailPage />;
  if (page === 'backup') return <BackupPage />;
  return <SettingsMenu setPage={setPage} onOpenGuide={onOpenGuide} />;
}

export const SETTINGS_TITLES: Record<SettingsPage, string> = {
  '': '設定',
  items: '部材の管理',
  suppliers: '注文先の管理',
  mail: 'メールの設定',
  backup: 'バックアップ',
};

function MenuRow({ label, value, onClick }: { label: string; value?: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex h-14 w-full items-center gap-3 border-t border-line bg-white px-5 text-left first:border-t-0 active:bg-off">
      <span className="font-jp flex-1 text-[15px] font-bold text-ink">{label}</span>
      {value && <span className="num text-[13px] font-semibold text-muted">{value}</span>}
      <ChevronRightIcon className="size-4 text-muted" />
    </button>
  );
}

function SettingsMenu({ setPage, onOpenGuide }: { setPage: (p: SettingsPage) => void; onOpenGuide: () => void }) {
  const items = useStore((s) => s.items.length);
  const suppliers = useStore((s) => s.suppliers.length);
  return (
    <div>
      <SectionLabel>リスト</SectionLabel>
      <div className="border-y border-line">
        <MenuRow label="部材の管理" value={`${items}件`} onClick={() => setPage('items')} />
        <MenuRow label="注文先の管理" value={`${suppliers}件`} onClick={() => setPage('suppliers')} />
      </div>
      <SectionLabel>メール</SectionLabel>
      <div className="border-y border-line">
        <MenuRow label="メールの設定（アプリ・文面・名前）" onClick={() => setPage('mail')} />
      </div>
      <SectionLabel>使い方</SectionLabel>
      <div className="border-y border-line">
        <MenuRow label="ホーム画面に追加する方法" onClick={onOpenGuide} />
      </div>
      <SectionLabel>データ</SectionLabel>
      <div className="border-y border-line">
        <MenuRow label="バックアップ・復元" onClick={() => setPage('backup')} />
      </div>
      <p className="px-5 pt-4 text-xs leading-relaxed text-sub">
        データはこのiPhoneの中だけに保存されます。機種変更の前などは「バックアップ・復元」で保存しておいてください。
      </p>
      <div className="flex flex-col items-center px-5 pt-10 pb-4 text-center">
        <img src={`${import.meta.env.BASE_URL}icons/icon-192.png`} alt="" className="size-11 rounded-xl" />
        <p className="font-jp mt-2.5 text-[15px] font-black tracking-wide text-ink">とんやリンク</p>
        <p className="mt-0.5 text-xs font-bold text-sub">足りない部材を、タップで問屋に。</p>
        <p className="num mt-3 text-[11px] text-sub">更新日 {__APP_BUILD__}</p>
      </div>
    </div>
  );
}

/* ---------------- 部材 ---------------- */

function ItemsPage() {
  const state = useStore((s) => s);
  const cats = allCategories(state);
  const [editing, setEditing] = useState<Item | 'new' | null>(null);
  const [catsOpen, setCatsOpen] = useState(false);

  return (
    <div>
      <div className="px-4 pt-4">
        <Button block onClick={() => setEditing('new')}>
          <PlusIcon /> 部材を追加
        </Button>
      </div>
      {cats.map((c) => {
        const rows = state.items.filter((i) => i.category === c);
        return (
          <section key={c}>
            <SectionLabel right={rows.length}>{c}</SectionLabel>
            <ul className="border-y border-line bg-white">
              {rows.length === 0 && <li className="px-5 py-4 text-sm text-muted">部材がありません</li>}
              {rows.map((i) => (
                <li key={i.id} className="border-t border-line first:border-t-0">
                  <button type="button" onClick={() => setEditing(i)} className="flex min-h-14 w-full items-center gap-3 px-5 py-2.5 text-left active:bg-off">
                    <div className="min-w-0 flex-1">
                      <PartLabel code={i.code} name={i.name} spec={i.spec} />
                      <p className="mt-0.5 truncate text-[11px] font-semibold text-muted">
                        {[i.unit, supplierById(state, i.supplierId).name].filter(Boolean).join('　/　')}
                      </p>
                    </div>
                    <ChevronRightIcon className="size-4 shrink-0 text-muted" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      <div className="px-4 pt-6">
        <Button variant="outline" block onClick={() => setCatsOpen(true)}>
          分類を編集
        </Button>
      </div>
      <ItemSheet item={editing} onClose={() => setEditing(null)} />
      <CategoriesSheet open={catsOpen} onOpenChange={setCatsOpen} />
    </div>
  );
}

function ItemSheet({ item, onClose }: { item: Item | 'new' | null; onClose: () => void }) {
  const state = useStore((s) => s);
  const confirm = useConfirm();
  const toast = useToast();
  const isNew = item === 'new';
  const [form, setForm] = useState<Omit<Item, 'id'>>({ name: '', code: '', spec: '', unit: '個', category: '', supplierId: '' });

  useEffect(() => {
    if (!item) return;
    const s = getState();
    setForm(
      item === 'new'
        ? { name: '', code: '', spec: '', unit: '個', category: s.categories[0], supplierId: s.suppliers[0].id }
        : { name: item.name, code: item.code, spec: item.spec, unit: item.unit, category: item.category, supplierId: item.supplierId },
    );
  }, [item]);

  const cats = allCategories(state);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  return (
    <Sheet open={!!item} onOpenChange={(o) => !o && onClose()} title={isNew ? '部材を追加' : '部材を編集'}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!form.name.trim() || !form.category.trim()) return;
          actions.saveItem({ ...form, name: form.name.trim(), category: form.category.trim(), code: form.code.trim(), spec: form.spec.trim(), unit: form.unit.trim() }, isNew ? undefined : (item as Item).id);
          onClose();
          toast('保存しました');
        }}
      >
        <Field label="品名" required value={form.name} onChange={set('name')} placeholder="例：断熱ドレンホース" />
        <Field label="品番（任意）" value={form.code} onChange={set('code')} placeholder="例：WTF19313WK" autoCapitalize="characters" autoCorrect="off" hint="入れると、一覧で品番が大きく表示されます" />
        <Field label="サイズ・規格（任意）" value={form.spec} onChange={set('spec')} placeholder="例：25 / 1.6mm / 20A" />
        <Field label="単位" value={form.unit} onChange={set('unit')} placeholder="個・本・巻・箱など" />
        <CategoryField
          key={item === 'new' ? 'new' : item?.id}
          value={form.category}
          onChange={(category) => setForm({ ...form, category })}
          categories={cats}
        />
        <SelectField
          label="注文先"
          value={form.supplierId}
          onValueChange={(v) => setForm({ ...form, supplierId: v })}
          options={state.suppliers.map((s) => ({ value: s.id, label: s.name }))}
        />
        <div className="space-y-2 pt-2">
          <Button type="submit" block>
            保存
          </Button>
          {!isNew && item && (
            <Button
              variant="danger"
              block
              onClick={async () => {
                if (await confirm({ title: `「${item.name}」を削除しますか？`, ok: '削除', danger: true })) {
                  actions.deleteItem(item.id);
                  onClose();
                  toast('削除しました');
                }
              }}
            >
              この部材を削除
            </Button>
          )}
        </div>
      </form>
    </Sheet>
  );
}

function CategoriesSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const toast = useToast();
  const [text, setText] = useState('');
  useEffect(() => {
    if (open) setText(getState().categories.join('\n'));
  }, [open]);
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="分類を編集" description="1行に1つ。上から順に並びます。消した分類の部材は、一番上の分類に移ります。">
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          const cats = [...new Set(text.split('\n').map((s) => s.trim()).filter(Boolean))];
          if (!cats.length) return;
          actions.saveCategories(cats);
          onOpenChange(false);
          toast('保存しました');
        }}
      >
        <TextArea label="分類" value={text} onChange={(e) => setText(e.target.value)} className="min-h-40" />
        <Button type="submit" block>
          保存
        </Button>
      </form>
    </Sheet>
  );
}

/* ---------------- 注文先 ---------------- */

function SuppliersPage() {
  const suppliers = useStore((s) => s.suppliers);
  const [editing, setEditing] = useState<Supplier | 'new' | null>(null);
  return (
    <div>
      <SectionLabel>注文先</SectionLabel>
      <ul className="border-y border-line bg-white">
        {suppliers.map((s) => (
          <li key={s.id} className="border-t border-line first:border-t-0">
            <button type="button" onClick={() => setEditing(s)} className="flex min-h-15 w-full items-center gap-3 px-5 py-3 text-left active:bg-off">
              <div className="min-w-0 flex-1">
                <p className="font-jp text-[15px] font-bold text-ink">{s.name}</p>
                <p className={s.email ? 'truncate text-[13px] text-sub' : 'text-[13px] font-bold text-brand-text'}>
                  {s.email || 'メールアドレス未登録'}
                </p>
              </div>
              <ChevronRightIcon className="size-4 shrink-0 text-muted" />
            </button>
          </li>
        ))}
      </ul>
      <div className="px-4 pt-6">
        <Button variant="outline" block onClick={() => setEditing('new')}>
          <PlusIcon /> 注文先を追加
        </Button>
      </div>
      <SupplierSheet supplier={editing} onClose={() => setEditing(null)} />
    </div>
  );
}

function SupplierSheet({ supplier, onClose }: { supplier: Supplier | 'new' | null; onClose: () => void }) {
  const count = useStore((s) => s.suppliers.length);
  const confirm = useConfirm();
  const toast = useToast();
  const isNew = supplier === 'new';
  const [form, setForm] = useState<Omit<Supplier, 'id'>>({ name: '', person: '', email: '', cc: '' });

  useEffect(() => {
    if (!supplier) return;
    setForm(supplier === 'new' ? { name: '', person: '', email: '', cc: '' } : { name: supplier.name, person: supplier.person, email: supplier.email, cc: supplier.cc });
  }, [supplier]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  return (
    <Sheet open={!!supplier} onOpenChange={(o) => !o && onClose()} title={isNew ? '注文先を追加' : '注文先を編集'}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!form.name.trim()) return;
          actions.saveSupplier(
            { name: form.name.trim(), person: form.person.trim() || 'ご担当者', email: form.email.trim(), cc: form.cc.trim() },
            isNew ? undefined : (supplier as Supplier).id,
          );
          onClose();
          toast('保存しました');
        }}
      >
        <Field label="会社名" required value={form.name} onChange={set('name')} />
        <Field label="担当者名（メールの宛名）" value={form.person} onChange={set('person')} placeholder="空なら「ご担当者」" />
        <Field label="メールアドレス" type="email" inputMode="email" autoCapitalize="off" value={form.email} onChange={set('email')} placeholder="order@example.co.jp" />
        <Field label="CC（任意）" type="email" inputMode="email" autoCapitalize="off" value={form.cc} onChange={set('cc')} />
        <div className="space-y-2 pt-2">
          <Button type="submit" block>
            保存
          </Button>
          {!isNew && supplier && count > 1 && (
            <Button
              variant="danger"
              block
              onClick={async () => {
                const s = getState();
                const fallback = s.suppliers.find((x) => x.id !== supplier.id)!;
                const used = s.items.some((i) => i.supplierId === supplier.id);
                if (
                  await confirm({
                    title: `「${supplier.name}」を削除しますか？`,
                    message: used ? `この注文先の部材は「${fallback.name}」に移ります。` : undefined,
                    ok: '削除',
                    danger: true,
                  })
                ) {
                  actions.deleteSupplier(supplier.id);
                  onClose();
                  toast('削除しました');
                }
              }}
            >
              この注文先を削除
            </Button>
          )}
        </div>
      </form>
    </Sheet>
  );
}

/* ---------------- メール ---------------- */

function MailPage() {
  const settings = useStore((s) => s.settings);
  const [form, setForm] = useState(settings);
  const confirm = useConfirm();
  const toast = useToast();
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value });

  return (
    <form
      className="space-y-5 px-5 pt-5"
      onSubmit={(e) => {
        e.preventDefault();
        actions.saveSettings({
          company: form.company.trim(),
          name: form.name.trim(),
          signature: form.signature.replace(/\s+$/, ''),
          subject: form.subject.trim() || DEFAULT_SUBJECT,
          body: form.body || DEFAULT_BODY,
        });
        toast('保存しました');
      }}
    >
      <div>
        <span className="text-[13px] font-bold text-ink">メールを開くアプリ</span>
        <ToggleGroup.Root
          type="single"
          value={form.mailApp}
          onValueChange={(v) => {
            if (!v) return;
            setForm({ ...form, mailApp: v as MailApp });
            actions.saveSettings({ mailApp: v as MailApp });
          }}
          className="mt-1.5 grid grid-cols-2 gap-1 rounded-full bg-off p-1 ring-1 ring-line"
          aria-label="メールを開くアプリ"
        >
          {(
            [
              ['mail', '標準のメール'],
              ['gmail', 'Gmail'],
            ] as const
          ).map(([v, label]) => (
            <ToggleGroup.Item
              key={v}
              value={v}
              className="h-10 rounded-full text-sm font-bold text-sub transition-colors data-[state=on]:bg-white data-[state=on]:text-ink data-[state=on]:shadow-[0_2px_8px_-2px_rgba(15,23,42,.15)]"
            >
              {label}
            </ToggleGroup.Item>
          ))}
        </ToggleGroup.Root>
        <span className="mt-1 block text-xs leading-relaxed text-sub">
          Gmailを選ぶと、iPhoneのGmailアプリで作成画面が開きます（Gmailアプリが必要です）。
        </span>
      </div>
      <div className="border-t border-line pt-5">
        <Field label="会社名・屋号" value={form.company} onChange={set('company')} placeholder="例：〇〇電設" />
      </div>
      <Field label="名前" value={form.name} onChange={set('name')} placeholder="例：山田" />
      <TextArea label="署名（メールの最後に入る）" value={form.signature} onChange={set('signature')} className="min-h-28" placeholder={'〇〇電設　山田太郎\nTEL 090-0000-0000'} />
      <div className="border-t border-line pt-5">
        <Field label="件名" value={form.subject} onChange={set('subject')} />
      </div>
      <TextArea
        label="本文"
        value={form.body}
        onChange={set('body')}
        className="min-h-72"
        hint={
          <>
            差し込み文字：{'{注文先} {担当者} {日付} {会社名} {名前} {署名} {品目}'}
            <br />
            {'{品目}'} の場所に「・品名　規格　数量」の形で注文リストが入ります。
          </>
        }
      />
      <div className="space-y-2 pt-1">
        <Button type="submit" block>
          保存
        </Button>
        <Button
          variant="ghost"
          block
          className="!text-sub"
          onClick={async () => {
            if (await confirm({ title: '件名と本文を最初の状態に戻しますか？', message: '会社名・名前・署名はそのままです。', ok: '戻す' })) {
              setForm({ ...form, subject: DEFAULT_SUBJECT, body: DEFAULT_BODY });
              actions.saveSettings({ subject: DEFAULT_SUBJECT, body: DEFAULT_BODY });
            }
          }}
        >
          文面を最初の状態に戻す
        </Button>
      </div>
    </form>
  );
}

/* ---------------- バックアップ ---------------- */

function BackupPage() {
  const confirm = useConfirm();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const exportData = () => {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    const name = `とんやリンク_バックアップ_${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}.json`;
    const blob = new Blob([JSON.stringify(getState(), null, 2)], { type: 'application/json' });
    const file = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare?.({ files: [file] })) {
      navigator.share({ files: [file], title: name }).catch(() => {});
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const importFile = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const data = JSON.parse(String(reader.result));
        if (!Array.isArray(data.items) || !Array.isArray(data.suppliers)) throw new Error('形式が違います');
        if (await confirm({ title: 'バックアップから復元しますか？', message: `部材${data.items.length}件のデータで、今のデータを置き換えます。`, ok: '復元' })) {
          actions.replaceAll(normalize(data));
          toast('復元しました');
        }
      } catch (err) {
        await confirm({ title: '読み込めませんでした', message: (err as Error).message });
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6 px-4 pt-5">
      <div className="rounded-3xl border border-line bg-white p-5">
        <p className="text-sm leading-relaxed text-body">部材リスト・注文先・文面・履歴をファイルに保存します。「ファイル」アプリやAirDropで保管できます。</p>
        <div className="mt-4 space-y-2">
          <Button block onClick={exportData}>
            <DownloadIcon /> バックアップを保存
          </Button>
          <Button variant="outline" block onClick={() => fileRef.current?.click()}>
            <UploadIcon /> バックアップから復元
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              importFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>
      </div>
      <Button
        variant="danger"
        block
        onClick={async () => {
          if (
            (await confirm({ title: 'すべて初期状態に戻しますか？', message: '部材リスト・注文先・文面・履歴がすべて消えます。', ok: '次へ', danger: true })) &&
            (await confirm({ title: '本当に戻しますか？', message: '元には戻せません。', ok: '初期状態に戻す', danger: true }))
          ) {
            actions.replaceAll(defaultState());
            toast('初期状態に戻しました');
          }
        }}
      >
        すべて初期状態に戻す
      </Button>
    </div>
  );
}
