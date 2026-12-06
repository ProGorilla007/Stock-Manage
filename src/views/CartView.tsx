import { useState } from 'react';
import { Cross2Icon, EnvelopeClosedIcon, CopyIcon, CheckIcon, PlusIcon, ExclamationTriangleIcon } from '@radix-ui/react-icons';
import { actions, groupedCart, useStore, type CartGroup } from '../store';
import { buildMail, composeUrl, copyText, MAIL_APP_LABEL } from '../mail';
import { Button, Empty, PartLabel, SectionLabel, Sheet, useConfirm, useToast } from '../components/ui';
import { ExtraSheet } from './ExtraSheet';

export function CartView({ goSettings }: { goSettings: (page: string) => void }) {
  const state = useStore((s) => s);
  const groups = groupedCart(state);
  const confirm = useConfirm();
  const [mailFor, setMailFor] = useState<string | null>(null);
  const [extraOpen, setExtraOpen] = useState(false);

  if (!groups.length) {
    return (
      <>
        <Empty title="注文リストは空です">「部材」で足りない物の数量を入れると、ここに注文先ごとにまとまります。</Empty>
        <div className="px-4">
          <Button variant="outline" block onClick={() => setExtraOpen(true)}>
            <PlusIcon /> リストにない物を追加
          </Button>
        </div>
        <ExtraSheet open={extraOpen} onOpenChange={setExtraOpen} />
      </>
    );
  }

  const noName = !state.settings.name || !state.settings.company;
  const mailGroup = groups.find((g) => g.supplier.id === mailFor) || null;

  return (
    <div>
      {noName && (
        <Notice onClick={() => goSettings('mail')}>会社名と名前を設定すると、メールに自動で入ります</Notice>
      )}

      {groups.map((g) => (
        <section key={g.supplier.id}>
          <SectionLabel right={`${g.lines.length}品目`}>{g.supplier.name}</SectionLabel>
          <div className="border-y border-line bg-white">
            <ul>
              {g.lines.map((l) => (
                <li key={l.kind + l.id} className="flex items-center gap-3 border-t border-line py-3 pr-2 pl-5 first:border-t-0">
                  <div className="min-w-0 flex-1">
                    <PartLabel code={l.code} name={l.name} spec={l.spec} />
                  </div>
                  <p className="num shrink-0 text-lg font-extrabold text-ink">
                    {l.qty}
                    <span className="ml-0.5 text-xs font-bold text-sub">{l.unit}</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => actions.removeLine(l.kind, l.id)}
                    className="grid size-9 shrink-0 place-items-center rounded-full text-muted active:bg-off"
                    aria-label={`${l.name}をリストから外す`}
                  >
                    <Cross2Icon />
                  </button>
                </li>
              ))}
            </ul>
            <div className="border-t border-line p-4">
              {!g.supplier.email && (
                <Notice inline onClick={() => goSettings('suppliers')}>
                  メールアドレスが未登録です
                </Notice>
              )}
              <Button block onClick={() => setMailFor(g.supplier.id)}>
                <EnvelopeClosedIcon className="size-4" /> 注文メールを作成
              </Button>
            </div>
          </div>
        </section>
      ))}

      <div className="space-y-2 px-4 pt-6">
        <Button variant="outline" block onClick={() => setExtraOpen(true)}>
          <PlusIcon /> リストにない物を追加
        </Button>
        <Button
          variant="ghost"
          block
          className="!text-sub"
          onClick={async () => {
            if (await confirm({ title: '注文リストを全部消しますか？', ok: '全部消す', danger: true })) actions.clearCart();
          }}
        >
          注文リストを全部消す
        </Button>
      </div>

      <ExtraSheet open={extraOpen} onOpenChange={setExtraOpen} />
      <MailSheet group={mailGroup} onClose={() => setMailFor(null)} />
    </div>
  );
}

function Notice({ children, onClick, inline }: { children: React.ReactNode; onClick: () => void; inline?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        inline
          ? 'mb-3 flex w-full items-center gap-2 rounded-xl bg-brand-soft px-3.5 py-2.5 text-left text-[13px] font-bold text-brand-text'
          : 'mx-4 mt-4 flex w-[calc(100%-2rem)] items-center gap-2 rounded-xl bg-brand-soft px-4 py-3 text-left text-[13px] font-bold text-brand-text'
      }
    >
      <ExclamationTriangleIcon className="size-4 shrink-0" />
      <span className="flex-1">{children}</span>
      <span className="shrink-0 underline underline-offset-2">設定する</span>
    </button>
  );
}

function MailSheet({ group, onClose }: { group: CartGroup | null; onClose: () => void }) {
  const settings = useStore((s) => s.settings);
  const toast = useToast();
  // 閉じるアニメーション中も中身を保つ
  const [last, setLast] = useState<CartGroup | null>(null);
  if (group && group !== last) setLast(group);
  const g = group || last;
  if (!g) return null;
  const { subject, body } = buildMail(settings, g);
  const app = settings.mailApp;
  const other = app === 'gmail' ? 'mail' : 'gmail';

  return (
    <Sheet open={!!group} onOpenChange={(o) => !o && onClose()} title={`${g.supplier.name} への注文メール`}>
      <dl className="space-y-1.5 text-[13px]">
        <div className="flex gap-3">
          <dt className="w-10 shrink-0 font-bold text-sub">宛先</dt>
          <dd className="min-w-0 break-all text-ink">{g.supplier.email || <span className="text-muted">未登録（メールアプリで入力）</span>}</dd>
        </div>
        <div className="flex gap-3">
          <dt className="w-10 shrink-0 font-bold text-sub">件名</dt>
          <dd className="text-ink">{subject}</dd>
        </div>
      </dl>
      <pre className="font-jp mt-3 rounded-2xl border border-line bg-off p-4 text-[14px] leading-7 whitespace-pre-wrap text-ink">
        {body}
      </pre>
      <div className="mt-4 space-y-2">
        <a
          href={composeUrl(app, g.supplier, subject, body)}
          className="flex h-13 w-full items-center justify-center gap-2 rounded-full bg-brand text-[15px] font-bold text-white shadow-[0_10px_24px_-12px_rgba(239,130,51,.8)] active:bg-brand-dark"
        >
          <EnvelopeClosedIcon className="size-4" /> {MAIL_APP_LABEL[app]}で開く
        </a>
        <Button
          variant="outline"
          block
          onClick={async () => toast((await copyText(`${subject}\n\n${body}`)) ? 'コピーしました' : 'コピーできませんでした')}
        >
          <CopyIcon /> 本文をコピー（LINE・FAX用）
        </Button>
        <a
          href={composeUrl(other, g.supplier, subject, body)}
          className="block py-2 text-center text-[13px] font-bold text-sub underline underline-offset-4"
        >
          {MAIL_APP_LABEL[other]}で開く
        </a>
      </div>
      <div className="mt-5 border-t border-line pt-5">
        <p className="mb-3 text-[13px] leading-relaxed text-sub">
          送信したら押してください。この注文先の分がリストから消えて、履歴に残ります。
        </p>
        <Button
          variant="outline"
          block
          className="!border-ink !text-ink"
          onClick={() => {
            actions.markSent(g);
            onClose();
            toast('送信済みにしました');
          }}
        >
          <CheckIcon /> 送信済みにする
        </Button>
      </div>
    </Sheet>
  );
}
