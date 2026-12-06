import { CounterClockwiseClockIcon, TrashIcon } from '@radix-ui/react-icons';
import { actions, useStore } from '../store';
import { fmtDateTime } from '../mail';
import { Button, Empty, useConfirm, useToast } from '../components/ui';

export function HistoryView() {
  const history = useStore((s) => s.history);
  const confirm = useConfirm();
  const toast = useToast();

  if (!history.length) {
    return <Empty title="まだ注文履歴はありません">メールを送ったあと「送信済みにする」を押すと、ここに残ります。</Empty>;
  }

  return (
    <ul className="space-y-3 px-4 pt-4">
      {history.map((h) => (
        <li key={h.id} className="rounded-3xl border border-line bg-white p-5">
          <div className="flex items-baseline justify-between gap-3">
            <p className="num text-[15px] font-extrabold text-ink">{fmtDateTime(h.date)}</p>
            <p className="truncate text-xs font-bold text-sub">{h.supplierName}</p>
          </div>
          <ul className="mt-3 space-y-1.5 border-t border-dashed border-line pt-3">
            {h.lines.map((l, i) => (
              <li key={i} className="flex justify-between gap-3 text-sm">
                <span className="font-jp text-ink">
                  {l.name}
                  {l.spec && <span className="num ml-1.5 text-[13px] text-sub">{l.spec}</span>}
                </span>
                <span className="num shrink-0 font-bold text-ink">
                  {l.qty}
                  <span className="ml-0.5 text-xs text-sub">{l.unit}</span>
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex gap-2">
            <Button
              variant="outline"
              size="md"
              className="flex-1"
              onClick={() => toast(`${actions.reorder(h.id)}品目を注文リストに入れました`)}
            >
              <CounterClockwiseClockIcon /> 同じ内容をリストに入れる
            </Button>
            <Button
              variant="ghost"
              size="md"
              className="!px-3 !text-muted"
              aria-label="この履歴を削除"
              onClick={async () => {
                if (await confirm({ title: 'この履歴を削除しますか？', ok: '削除', danger: true })) actions.deleteHistory(h.id);
              }}
            >
              <TrashIcon className="size-4" />
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}
