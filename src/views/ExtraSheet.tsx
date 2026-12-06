import { useEffect, useState } from 'react';
import { Checkbox } from 'radix-ui';
import { CheckIcon } from '@radix-ui/react-icons';
import { actions, allCategories, getState, useStore } from '../store';
import { Button, Field, SelectField, Sheet, useToast } from '../components/ui';
import { CategoryField } from '../components/CategoryField';

export function ExtraSheet({
  open,
  onOpenChange,
  defaultCategory,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  defaultCategory?: string;
}) {
  const suppliers = useStore((s) => s.suppliers);
  const toast = useToast();
  const [form, setForm] = useState({ name: '', code: '', spec: '', qty: '1', unit: '個', supplierId: '', register: false, category: '' });

  useEffect(() => {
    if (open) {
      const cats = allCategories(getState());
      setForm({
        name: '',
        code: '',
        spec: '',
        qty: '1',
        unit: '個',
        supplierId: getState().suppliers[0].id,
        register: false,
        category: defaultCategory || cats[cats.length - 1],
      });
    }
  }, [open, defaultCategory]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const name = form.name.trim();
    if (!name) return;
    actions.addExtra(
      { name, code: form.code.trim(), spec: form.spec.trim(), qty: Math.max(1, parseInt(form.qty, 10) || 1), unit: form.unit.trim(), supplierId: form.supplierId },
      form.register,
      form.category,
    );
    onOpenChange(false);
    toast('注文リストに入れました');
  };

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="リストにない物を追加"
      description="今回だけの注文に使います。いつも頼む物は「部材リストにも登録」にチェックを。"
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="品名" required value={form.name} onChange={set('name')} placeholder="例：換気扇" />
        <Field label="品番（任意）" value={form.code} onChange={set('code')} placeholder="例：VD-15ZCV" autoCapitalize="characters" autoCorrect="off" />
        <Field label="サイズ・規格（任意）" value={form.spec} onChange={set('spec')} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="数量" type="number" inputMode="numeric" min={1} value={form.qty} onChange={set('qty')} />
          <Field label="単位" value={form.unit} onChange={set('unit')} />
        </div>
        <SelectField
          label="注文先"
          value={form.supplierId}
          onValueChange={(v) => setForm({ ...form, supplierId: v })}
          options={suppliers.map((s) => ({ value: s.id, label: s.name }))}
        />
        <label className="flex items-center gap-3 py-1">
          <Checkbox.Root
            checked={form.register}
            onCheckedChange={(c) => setForm({ ...form, register: c === true })}
            className="grid size-6 place-items-center rounded-md border border-line bg-white data-[state=checked]:border-brand data-[state=checked]:bg-brand"
          >
            <Checkbox.Indicator>
              <CheckIcon className="size-4 text-white" />
            </Checkbox.Indicator>
          </Checkbox.Root>
          <span className="text-[15px] font-bold text-ink">部材リストにも登録する</span>
        </label>
        {form.register && (
          <CategoryField
            key={String(open)}
            value={form.category}
            onChange={(category) => setForm({ ...form, category })}
            categories={allCategories(getState())}
          />
        )}
        <div className="pt-2">
          <Button type="submit" block>
            注文リストに入れる
          </Button>
        </div>
      </form>
    </Sheet>
  );
}
