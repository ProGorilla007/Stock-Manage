import { useState } from 'react';
import { Tabs } from 'radix-ui';
import { ArchiveIcon, ChevronLeftIcon, ClipboardIcon, CounterClockwiseClockIcon, GearIcon } from '@radix-ui/react-icons';
import clsx from 'clsx';
import { cartCount, useStore } from './store';
import { OrderView } from './views/OrderView';
import { CartView } from './views/CartView';
import { HistoryView } from './views/HistoryView';
import { SettingsView, SETTINGS_TITLES, type SettingsPage } from './views/SettingsView';
import { InstallBanner, InstallGuideSheet } from './views/InstallGuide';

type Tab = 'order' | 'cart' | 'history' | 'settings';

const TABS: { value: Tab; label: string; Icon: typeof ArchiveIcon }[] = [
  { value: 'order', label: '部材', Icon: ArchiveIcon },
  { value: 'cart', label: '注文リスト', Icon: ClipboardIcon },
  { value: 'history', label: '履歴', Icon: CounterClockwiseClockIcon },
  { value: 'settings', label: '設定', Icon: GearIcon },
];

const TITLES: Record<Tab, string> = { order: '部材', cart: '注文リスト', history: '注文履歴', settings: '設定' };

export default function App() {
  const [tab, setTab] = useState<Tab>('order');
  const [page, setPage] = useState<SettingsPage>('');
  const [guideOpen, setGuideOpen] = useState(false);
  const count = useStore(cartCount);

  const go = (t: Tab) => {
    setTab(t);
    if (t !== 'settings') setPage('');
    window.scrollTo(0, 0);
  };
  const goSettings = (p: string) => {
    setTab('settings');
    setPage(p as SettingsPage);
    window.scrollTo(0, 0);
  };

  const sub = tab === 'settings' && page !== '';
  const title = tab === 'settings' ? SETTINGS_TITLES[page] : TITLES[tab];

  return (
    <Tabs.Root value={tab} onValueChange={(v) => go(v as Tab)} className="min-h-dvh pb-[calc(env(safe-area-inset-bottom)+96px)]">
      <header className="pt-safe sticky top-0 z-30 bg-white">
        <div className="flex h-14 items-center gap-2 px-5">
          {sub ? (
            <button
              type="button"
              onClick={() => {
                setPage('');
                window.scrollTo(0, 0);
              }}
              className="-ml-2 flex h-10 items-center gap-0.5 pr-2 text-sm font-bold text-sub"
            >
              <ChevronLeftIcon className="size-5" />
              設定
            </button>
          ) : (
            <span className="h-4 w-1 rounded-full bg-brand" aria-hidden />
          )}
          <h1 className={clsx('font-jp font-black tracking-wide text-ink', sub ? 'text-base' : 'text-xl')}>{title}</h1>
          {tab === 'order' && count > 0 && (
            <button
              type="button"
              onClick={() => go('cart')}
              className="ml-auto flex h-8 items-center gap-1.5 rounded-full bg-brand-soft pr-3 pl-3.5 text-xs font-bold text-brand-text"
            >
              注文リスト
              <span className="num grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1.5 text-[11px] font-extrabold text-white">{count}</span>
            </button>
          )}
        </div>
        {tab !== 'order' && <div className="h-px bg-line" />}
      </header>

      <Tabs.Content value="order" className="outline-none">
        <InstallBanner onOpen={() => setGuideOpen(true)} />
        <OrderView />
      </Tabs.Content>
      <Tabs.Content value="cart" className="outline-none">
        <CartView goSettings={goSettings} />
      </Tabs.Content>
      <Tabs.Content value="history" className="outline-none">
        <HistoryView />
      </Tabs.Content>
      <Tabs.Content value="settings" className="outline-none">
        <SettingsView page={page} setPage={(p) => { setPage(p); window.scrollTo(0, 0); }} onOpenGuide={() => setGuideOpen(true)} />
      </Tabs.Content>

      <InstallGuideSheet open={guideOpen} onOpenChange={setGuideOpen} />

      <Tabs.List className="pb-safe fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-line bg-white/95 backdrop-blur" aria-label="メニュー">
        {TABS.map(({ value, label, Icon }) => (
          <Tabs.Trigger
            key={value}
            value={value}
            className="group relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-bold text-muted outline-none data-[state=active]:text-ink"
          >
            <span className="absolute top-0 h-[3px] w-8 rounded-b-full bg-brand opacity-0 transition-opacity group-data-[state=active]:opacity-100" />
            <span className="relative">
              <Icon className="size-[22px] group-data-[state=active]:text-brand" />
              {value === 'cart' && count > 0 && (
                <span className="num absolute -top-1.5 -right-3 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-brand px-1 text-[10px] font-extrabold text-white ring-2 ring-white">
                  {count}
                </span>
              )}
            </span>
            {label}
          </Tabs.Trigger>
        ))}
      </Tabs.List>
    </Tabs.Root>
  );
}
