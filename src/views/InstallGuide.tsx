import { useState } from 'react';
import type { ReactNode } from 'react';
import { ChevronLeftIcon, ChevronRightIcon, Cross2Icon, CopyIcon, DotsHorizontalIcon, MobileIcon } from '@radix-ui/react-icons';
import clsx from 'clsx';
import { Button, Sheet, useToast } from '../components/ui';
import { copyText } from '../mail';

/* =========================================================
 * ホーム画面に追加する方法の案内
 * iPhone の実際の画面は撮れないので、要点だけを図で描いている。
 * ========================================================= */

const DISMISS_KEY = 'stock-manage-install-dismissed';
const ICON = `${import.meta.env.BASE_URL}icons/icon-192.png`;

const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent;

export const env = {
  /** ホーム画面のアイコンから開いているか */
  standalone:
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true),
  ios: /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && typeof document !== 'undefined' && 'ontouchend' in document),
  android: /Android/.test(ua),
  /** LINE・Instagram・Gmail などのアプリ内ブラウザ */
  line: /\bLine\//i.test(ua),
  inApp: /\bLine\/|Instagram|FBAN|FBAV|GSA\/|Twitter/i.test(ua),
};

/** LINE のアプリ内ブラウザから Safari で開き直すURL */
function externalUrl() {
  const u = new URL(location.href);
  u.searchParams.set('openExternalBrowser', '1');
  return u.toString();
}

/* ---------------- 部材タブの上に出す案内 ---------------- */

export function InstallBanner({ onOpen }: { onOpen: () => void }) {
  const [hidden, setHidden] = useState(() => env.standalone || localStorage.getItem(DISMISS_KEY) === '1');
  if (hidden) return null;
  return (
    <div className="mx-4 mt-3 flex items-center gap-3 rounded-2xl border border-brand/25 bg-brand-soft py-3 pr-2 pl-3.5">
      <img src={ICON} alt="" className="size-10 shrink-0 rounded-[10px]" />
      <button type="button" onClick={onOpen} className="min-w-0 flex-1 text-left">
        <p className="font-jp text-[14px] font-bold text-ink">ホーム画面に追加しましょう</p>
        <p className="mt-0.5 text-[12px] font-bold text-brand-text underline underline-offset-2">アプリとして使えます。やり方を見る</p>
      </button>
      <button
        type="button"
        onClick={() => {
          localStorage.setItem(DISMISS_KEY, '1');
          setHidden(true);
        }}
        className="grid size-9 shrink-0 place-items-center rounded-full text-sub"
        aria-label="案内を閉じる"
      >
        <Cross2Icon />
      </button>
    </div>
  );
}

/* ---------------- 説明シート ---------------- */

export function InstallGuideSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const toast = useToast();
  const [platform, setPlatform] = useState<'ios' | 'android'>(env.android ? 'android' : 'ios');

  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="ホーム画面に追加する方法" description="追加すると、普通のアプリのように全画面で開けます。電波がない場所でも使えます。">
      {env.standalone && (
        <div className="mb-4 rounded-2xl bg-off p-4 text-[13px] leading-relaxed text-body">
          <span className="font-bold text-ink">いまはホーム画面のアイコンから開いています。</span>
          追加はもう済んでいます。ほかの人に教えるときに、この説明を見せてください。
        </div>
      )}

      {env.inApp && !env.standalone && (
        <div className="mb-5 rounded-2xl border border-brand/30 bg-brand-soft p-4">
          <p className="font-jp text-[14px] font-bold text-ink">いまはLINEなどのアプリの中で開いています</p>
          <p className="mt-1 text-[13px] leading-relaxed text-body">このままでは追加できません。Safariで開き直してから、下の手順に進んでください。</p>
          <div className="mt-3 space-y-2">
            {env.line && (
              <a href={externalUrl()} className="flex h-11 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">
                Safariで開き直す
              </a>
            )}
            <Button
              variant="outline"
              size="md"
              block
              onClick={async () => toast((await copyText(location.origin + location.pathname)) ? 'URLをコピーしました。Safariに貼り付けてください' : 'コピーできませんでした')}
            >
              <CopyIcon /> URLをコピー
            </Button>
          </div>
        </div>
      )}

      <div className="mb-5 grid grid-cols-2 gap-1 rounded-full bg-off p-1 ring-1 ring-line" role="tablist">
        {(
          [
            ['ios', 'iPhone'],
            ['android', 'Android'],
          ] as const
        ).map(([v, label]) => (
          <button
            key={v}
            type="button"
            role="tab"
            aria-selected={platform === v}
            onClick={() => setPlatform(v)}
            className={clsx(
              'h-9 rounded-full text-sm font-bold transition-colors',
              platform === v ? 'bg-white text-ink shadow-[0_2px_8px_-2px_rgba(15,23,42,.15)]' : 'text-sub',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {platform === 'ios' ? <IosSteps /> : <AndroidSteps />}

      <div className="mt-6 rounded-2xl bg-off p-4">
        <p className="font-jp text-[13px] font-bold text-ink">注意：Safariとホーム画面のアプリはデータが別々です</p>
        <p className="mt-1 text-[12.5px] leading-relaxed text-body">
          Safariで入れた部材の数量や設定は、ホーム画面のアプリには引き継がれません。追加したあとは、ホーム画面のアイコンから開いて設定してください。
        </p>
      </div>

      <div className="pt-5">
        <Button block onClick={() => onOpenChange(false)}>
          閉じる
        </Button>
      </div>
    </Sheet>
  );
}

/* ---------------- 手順 ---------------- */

function Step({ n, title, children, figure }: { n: number; title: string; children?: ReactNode; figure: ReactNode }) {
  return (
    <li className="border-t border-line pt-5 pb-6 first:border-t-0 first:pt-0">
      <div className="flex items-start gap-3">
        <span className="num grid size-7 shrink-0 place-items-center rounded-full bg-ink text-[13px] font-extrabold text-white">{n}</span>
        <div className="min-w-0 pt-0.5">
          <p className="font-jp text-[15px] leading-snug font-bold text-ink">{title}</p>
          {children && <div className="mt-1 text-[13px] leading-relaxed text-body">{children}</div>}
        </div>
      </div>
      <div className="mt-4">{figure}</div>
    </li>
  );
}

function IosSteps() {
  return (
    <ol>
      <Step n={1} title="Safariでこのアプリを開く" figure={<FigSafari />}>
        LINEやGmailの中で開いた場合は、Safariで開き直してください。
      </Step>
      <Step n={2} title="共有ボタンを押す" figure={<FigShareButton />}>
        画面の下にある、四角から矢印が出ているボタンです。iOS 26以降は、右下の「…」を押してから「共有」を押します。
      </Step>
      <Step n={3} title="「ホーム画面に追加」を押す" figure={<FigShareSheet />}>
        見つからないときは、メニューを上に動かして下のほうを見てください。
      </Step>
      <Step n={4} title="右上の「追加」を押す" figure={<FigAddDialog />}>
        名前は「とんやリンク」のままで大丈夫です。「Webアプリとして開く」が出ていたら、オンのままにします。
      </Step>
      <Step n={5} title="ホーム画面のアイコンから開く" figure={<FigHome />}>
        これからは、このアイコンから開いて使います。
      </Step>
    </ol>
  );
}

function AndroidSteps() {
  return (
    <ol>
      <Step n={1} title="Chromeでこのアプリを開く" figure={<FigAndroidBar />}>
        右上の「︙」（点が縦に3つ）を押します。
      </Step>
      <Step n={2} title="「ホーム画面に追加」または「アプリをインストール」を押す" figure={<FigAndroidMenu />} />
      <Step n={3} title="「追加」または「インストール」を押す" figure={<FigHome />}>
        ホーム画面にアイコンができます。これからはアイコンから開いて使います。
      </Step>
    </ol>
  );
}

/* ---------------- 図 ---------------- */

/** iPhone の画面の枠（下半分だけ見せる） */
function Phone({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className="mx-auto w-full max-w-[300px]">
      <div className={clsx('overflow-hidden rounded-[28px] border-[6px] border-ink bg-[#f2f2f7]', className)}>{children}</div>
    </div>
  );
}

/** 押す場所を示すオレンジの輪 */
function Tap({ children, className, round }: { children: ReactNode; className?: string; round?: boolean }) {
  return (
    <span className={clsx('relative inline-grid place-items-center', className)}>
      <span className={clsx('guide-pulse absolute -inset-1.5 border-[2.5px] border-brand', round ? 'rounded-full' : 'rounded-xl')} />
      {children}
    </span>
  );
}

function IosShareIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M8 8.5H6.5a1.5 1.5 0 0 0-1.5 1.5v9a1.5 1.5 0 0 0 1.5 1.5h11a1.5 1.5 0 0 0 1.5-1.5v-9a1.5 1.5 0 0 0-1.5-1.5H16" />
      <path d="M12 14V3M8.5 6.5 12 3l3.5 3.5" />
    </svg>
  );
}

function AddSquareIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className={className} aria-hidden>
      <rect x="4" y="4" width="16" height="16" rx="4" />
      <path d="M12 8.5v7M8.5 12h7" />
    </svg>
  );
}

/** アプリの画面（ぼかした中身） */
function AppPreview() {
  return (
    <div className="space-y-2 px-4 pt-4 pb-3">
      <div className="flex items-center gap-1.5">
        <span className="h-3 w-0.5 rounded-full bg-brand" />
        <span className="h-2.5 w-12 rounded-full bg-ink/80" />
      </div>
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex items-center gap-2 rounded-lg bg-white px-2.5 py-2">
          <span className="h-2 flex-1 rounded-full bg-line" />
          <span className="size-4 rounded-full border border-line" />
          <span className="size-4 rounded-full bg-brand" />
        </div>
      ))}
    </div>
  );
}

function FigSafari() {
  return (
    <Phone>
      <AppPreview />
      <div className="border-t border-black/10 bg-white/90 px-3 pt-2.5 pb-3">
        <Tap className="w-full">
          <div className="flex h-9 w-full items-center justify-center rounded-xl bg-[#e9e9ee] text-[12px] text-ink">
            <span className="mr-1 text-[10px] text-sub">ぁあ</span> progorilla007.github.io
          </div>
        </Tap>
        <p className="mt-2 text-center text-[10px] text-sub">Safari</p>
      </div>
    </Phone>
  );
}

function FigShareButton() {
  return (
    <div className="space-y-3">
      <div>
        <p className="mb-1.5 text-center text-[11px] font-bold text-sub">iOS 18 まで</p>
        <Phone>
          <div className="border-t border-black/10 bg-white/90 px-3 pt-2.5 pb-3">
            <div className="flex h-8 items-center justify-center rounded-xl bg-[#e9e9ee] text-[11px] text-ink">progorilla007.github.io</div>
            <div className="mt-3 flex items-center justify-around px-1 text-[#007aff]">
              <ChevronLeftIcon className="size-5" />
              <ChevronRightIcon className="size-5 opacity-40" />
              <Tap round>
                <IosShareIcon className="size-6" />
              </Tap>
              <BookIcon />
              <TabsIcon />
            </div>
          </div>
        </Phone>
      </div>
      <div>
        <p className="mb-1.5 text-center text-[11px] font-bold text-sub">iOS 26 以降</p>
        <Phone>
          <div className="flex items-center gap-2 border-t border-black/10 bg-white/90 px-3 py-3">
            <span className="grid size-8 place-items-center rounded-full bg-[#e9e9ee] text-ink">
              <ChevronLeftIcon />
            </span>
            <div className="flex h-8 flex-1 items-center justify-center rounded-full bg-[#e9e9ee] text-[11px] text-ink">progorilla007.github.io</div>
            <Tap round>
              <span className="grid size-8 place-items-center rounded-full bg-[#e9e9ee] text-ink">
                <DotsHorizontalIcon />
              </span>
            </Tap>
          </div>
          <div className="mx-3 mb-3 flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-[12px] text-ink shadow-sm">
            <Tap className="w-full">
              <span className="flex w-full items-center gap-2 py-0.5">
                <IosShareIcon className="size-4 text-[#007aff]" /> 共有
              </span>
            </Tap>
          </div>
        </Phone>
      </div>
    </div>
  );
}

function FigShareSheet() {
  const rows = ['コピー', 'リーディングリストに追加', 'ブックマークを追加'];
  return (
    <Phone>
      <div className="px-3 pt-3 pb-3">
        <div className="mb-3 flex items-center gap-2 rounded-xl bg-white p-2">
          <img src={ICON} alt="" className="size-8 rounded-lg" />
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-ink">とんやリンク</p>
            <p className="truncate text-[10px] text-sub">progorilla007.github.io</p>
          </div>
        </div>
        <div className="mb-3 flex justify-between px-1">
          {['bg-[#34c759]', 'bg-[#007aff]', 'bg-[#06c755]', 'bg-[#8e8e93]'].map((c) => (
            <span key={c} className={clsx('size-9 rounded-full', c)} />
          ))}
        </div>
        <div className="overflow-hidden rounded-xl bg-white text-[12px] text-ink">
          {rows.map((r) => (
            <div key={r} className="border-b border-black/5 px-3 py-2.5 opacity-60">
              {r}
            </div>
          ))}
          <div className="p-1.5">
            <Tap className="w-full">
              <span className="flex w-full items-center justify-between px-1.5 py-1 font-bold">
                ホーム画面に追加 <AddSquareIcon className="size-4.5" />
              </span>
            </Tap>
          </div>
        </div>
      </div>
    </Phone>
  );
}

function FigAddDialog() {
  return (
    <Phone>
      <div className="px-3 pt-3 pb-4">
        <div className="mb-3 flex items-center justify-between text-[12px]">
          <span className="text-[#007aff]">キャンセル</span>
          <span className="font-bold text-ink">ホーム画面に追加</span>
          <Tap>
            <span className="px-1 font-bold text-[#007aff]">追加</span>
          </Tap>
        </div>
        <div className="flex items-center gap-3 rounded-xl bg-white p-3">
          <img src={ICON} alt="" className="size-12 rounded-xl" />
          <div className="min-w-0 flex-1">
            <p className="border-b border-black/10 pb-1 text-[13px] text-ink">とんやリンク</p>
            <p className="pt-1 text-[10px] text-sub">progorilla007.github.io</p>
          </div>
        </div>
        <div className="mt-2 flex items-center justify-between rounded-xl bg-white px-3 py-2.5 text-[12px] text-ink">
          Webアプリとして開く
          <span className="flex h-5 w-8 items-center justify-end rounded-full bg-[#34c759] p-0.5">
            <span className="size-4 rounded-full bg-white" />
          </span>
        </div>
      </div>
    </Phone>
  );
}

function FigHome() {
  return (
    <Phone className="bg-gradient-to-b from-[#c9d6e3] to-[#e8edf2]">
      <div className="grid grid-cols-4 gap-x-3 gap-y-3 px-5 pt-5 pb-5">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="flex flex-col items-center gap-1">
            <span className="size-11 rounded-[12px] bg-white/70" />
            <span className="h-1.5 w-8 rounded-full bg-white/70" />
          </div>
        ))}
        <div className="flex flex-col items-center gap-1">
          <Tap>
            <img src={ICON} alt="" className="size-11 rounded-[12px]" />
          </Tap>
          <span className="text-[8.5px] font-bold whitespace-nowrap text-ink">とんやリンク</span>
        </div>
      </div>
    </Phone>
  );
}

function FigAndroidBar() {
  return (
    <Phone>
      <div className="flex items-center gap-2 bg-white px-3 py-2.5">
        <div className="flex h-8 flex-1 items-center rounded-full bg-[#f1f3f4] px-3 text-[11px] text-ink">progorilla007.github.io</div>
        <Tap round>
          <span className="grid size-8 place-items-center text-ink">
            <DotsHorizontalIcon className="rotate-90" />
          </span>
        </Tap>
      </div>
      <AppPreview />
    </Phone>
  );
}

function FigAndroidMenu() {
  return (
    <Phone>
      <div className="flex justify-end bg-white/40 p-3">
        <div className="w-[70%] overflow-hidden rounded-xl bg-white text-[12px] text-ink shadow-md">
          {['新しいタブ', '履歴', 'ブックマーク'].map((r) => (
            <div key={r} className="px-3 py-2.5 opacity-60">
              {r}
            </div>
          ))}
          <div className="p-1.5">
            <Tap className="w-full">
              <span className="flex w-full items-center gap-2 px-1.5 py-1 font-bold">
                <MobileIcon /> ホーム画面に追加
              </span>
            </Tap>
          </div>
        </div>
      </div>
    </Phone>
  );
}

function BookIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" className="size-5" aria-hidden>
      <path d="M12 6c-2-1.5-5-2-8-1.5V19c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V4.5C17 4 14 4.5 12 6Z" />
      <path d="M12 6v14.5" />
    </svg>
  );
}

function TabsIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-5" aria-hidden>
      <rect x="4" y="7" width="13" height="13" rx="2.5" />
      <path d="M8 4h9.5A2.5 2.5 0 0 1 20 6.5V16" />
    </svg>
  );
}
