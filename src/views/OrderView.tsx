import { memo, useMemo, useState } from 'react';
import { ToggleGroup } from 'radix-ui';
import { MagnifyingGlassIcon, MinusIcon, PlusIcon, Cross2Icon } from '@radix-ui/react-icons';
import clsx from 'clsx';
import { actions, allCategories, useStore, type Item } from '../store';
import { SectionLabel, Empty, Button } from '../components/ui';
import { ExtraSheet } from './ExtraSheet';

export function OrderView() {
  const items = useStore((s) => s.items);
  const categoriesState = useStore((s) => s.categories);
  const cart = useStore((s) => s.cart);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [extraOpen, setExtraOpen] = useState(false);

  const cats = useMemo(() => allCategories({ items, categories: categoriesState }), [items, categoriesState]);
  const q = query.trim().toLowerCase();
  const filtered = items.filter(
    (i) => (category === 'all' || i.category === category) && (!q || `${i.name} ${i.spec}`.toLowerCase().includes(q)),
  );
  const shown = (category === 'all' ? cats : [category]).filter((c) => filtered.some((i) => i.category === c));

  return (
    <div>
      <div className="sticky top-[calc(env(safe-area-inset-top)+56px)] z-20 border-b border-line bg-white">
        <div className="px-4 pt-3">
          <div className="relative">
            <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="部材をさがす"
              className="h-11 w-full rounded-full bg-off pr-10 pl-10 text-[16px] text-ink outline-none placeholder:text-muted focus:ring-3 focus:ring-brand/15"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute top-1/2 right-2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-sub"
                aria-label="検索をクリア"
              >
                <Cross2Icon />
              </button>
            )}
          </div>
        </div>
        <ToggleGroup.Root
          type="single"
          value={category}
          onValueChange={(v) => v && setCategory(v)}
          className="no-scrollbar flex gap-5 overflow-x-auto px-5 [scrollbar-width:none]"
          aria-label="分類"
        >
          {['all', ...cats].map((c) => (
            <ToggleGroup.Item
              key={c}
              value={c}
              className="relative shrink-0 py-3 text-sm font-bold whitespace-nowrap text-muted transition-colors data-[state=on]:text-ink after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:rounded-full after:bg-brand after:opacity-0 after:transition-opacity data-[state=on]:after:opacity-100"
            >
              {c === 'all' ? 'すべて' : c}
            </ToggleGroup.Item>
          ))}
        </ToggleGroup.Root>
      </div>

      {shown.length === 0 ? (
        <Empty title="該当する部材がありません">設定 → 部材の管理 から追加できます。</Empty>
      ) : (
        shown.map((c) => {
          const rows = filtered.filter((i) => i.category === c);
          const picked = rows.filter((i) => cart[i.id] > 0).length;
          return (
            <section key={c}>
              <SectionLabel right={picked ? `${picked} / ${rows.length}` : rows.length}>{c}</SectionLabel>
              <ul className="border-y border-line bg-white">
                {rows.map((i) => (
                  <ItemRow key={i.id} item={i} qty={cart[i.id] || 0} />
                ))}
              </ul>
            </section>
          );
        })
      )}

      <div className="px-4 pt-6">
        <Button variant="outline" block onClick={() => setExtraOpen(true)}>
          <PlusIcon /> リストにない物を追加
        </Button>
      </div>
      <ExtraSheet open={extraOpen} onOpenChange={setExtraOpen} defaultCategory={category === 'all' ? undefined : category} />
    </div>
  );
}

const ItemRow = memo(function ItemRow({ item, qty }: { item: Item; qty: number }) {
  const [draft, setDraft] = useState<string | null>(null);
  const picked = qty > 0;
  return (
    <li
      className={clsx(
        'relative flex min-h-[68px] items-center gap-3 border-t border-line py-2.5 pr-3 pl-5 first:border-t-0 transition-colors',
        picked && 'bg-brand-soft',
      )}
    >
      {picked && <span className="absolute inset-y-0 left-0 w-[3px] bg-brand" />}
      <div className="min-w-0 flex-1">
        <p className="font-jp text-[15px] leading-snug font-bold text-ink">{item.name}</p>
        {item.spec && <p className="num mt-0.5 text-[13px] font-semibold text-sub">{item.spec}</p>}
      </div>
      <div className="flex shrink-0 items-center">
        <button
          type="button"
          onClick={() => actions.setQty(item.id, qty - 1)}
          disabled={!picked}
          className="grid size-10 place-items-center rounded-full border border-line bg-white text-ink transition active:scale-95 disabled:opacity-35"
          aria-label={`${item.name}を減らす`}
        >
          <MinusIcon className="size-4" />
        </button>
        <label className="flex w-[58px] flex-col items-center">
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            value={draft ?? (qty ? String(qty) : '')}
            placeholder="0"
            onFocus={(e) => {
              setDraft(qty ? String(qty) : '');
              requestAnimationFrame(() => e.target.select());
            }}
            onChange={(e) => setDraft(e.target.value.replace(/[^0-9]/g, ''))}
            onBlur={() => {
              if (draft !== null) actions.setQty(item.id, Number(draft || 0));
              setDraft(null);
            }}
            onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
            className={clsx(
              'num w-full bg-transparent text-center text-xl font-extrabold outline-none placeholder:text-line',
              picked ? 'text-brand-text' : 'text-ink',
            )}
            aria-label={`${item.name}の数量`}
          />
          <span className="-mt-0.5 text-[10px] font-bold text-muted">{item.unit}</span>
        </label>
        <button
          type="button"
          onClick={() => actions.setQty(item.id, qty + 1)}
          className="grid size-10 place-items-center rounded-full bg-brand text-white shadow-[0_6px_14px_-8px_rgba(239,130,51,.9)] transition active:scale-95 active:bg-brand-dark"
          aria-label={`${item.name}を増やす`}
        >
          <PlusIcon className="size-4" />
        </button>
      </div>
    </li>
  );
});
