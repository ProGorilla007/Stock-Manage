import { createContext, forwardRef, useCallback, useContext, useRef, useState } from 'react';
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react';
import { AlertDialog, Dialog, Select, Toast } from 'radix-ui';
import { CheckIcon, ChevronDownIcon, Cross2Icon } from '@radix-ui/react-icons';
import clsx from 'clsx';

/* ---------------- Button ---------------- */

type Variant = 'primary' | 'outline' | 'ghost' | 'danger';

const variants: Record<Variant, string> = {
  primary:
    'bg-brand text-white shadow-[0_10px_24px_-12px_rgba(239,130,51,.8)] active:bg-brand-dark disabled:bg-muted disabled:shadow-none',
  outline: 'bg-white text-ink border border-line active:border-brand',
  ghost: 'bg-transparent text-ink active:bg-off',
  danger: 'bg-white text-red-600 border border-red-200 active:bg-red-50',
};

export const Button = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; block?: boolean; size?: 'md' | 'lg' }
>(function Button({ variant = 'primary', block, size = 'lg', className, ...props }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      className={clsx(
        'inline-flex items-center justify-center gap-2 rounded-full font-bold transition-colors duration-200 select-none outline-none focus-visible:ring-3 focus-visible:ring-brand/30',
        size === 'lg' ? 'h-13 px-6 text-[15px]' : 'h-10 px-4 text-sm',
        block && 'w-full',
        variants[variant],
        className,
      )}
      {...props}
    />
  );
});

/* ---------------- Fields ---------------- */

const fieldBase =
  'mt-1.5 block w-full rounded-xl border border-line bg-white px-3.5 text-[16px] text-ink placeholder:text-muted outline-none transition focus:border-brand focus:ring-3 focus:ring-brand/15';

export function Field({
  label,
  hint,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  return (
    <label className="block">
      <span className="text-[13px] font-bold text-ink">{label}</span>
      <input className={clsx(fieldBase, 'h-12')} {...props} />
      {hint && <span className="mt-1 block text-xs text-sub">{hint}</span>}
    </label>
  );
}

export function TextArea({
  label,
  hint,
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; hint?: ReactNode }) {
  return (
    <label className="block">
      <span className="text-[13px] font-bold text-ink">{label}</span>
      <textarea className={clsx(fieldBase, 'py-3 leading-relaxed', className)} {...props} />
      {hint && <span className="mt-1 block text-xs leading-relaxed text-sub">{hint}</span>}
    </label>
  );
}

export function SelectField({
  label,
  value,
  onValueChange,
  options,
}: {
  label: string;
  value: string;
  onValueChange: (v: string) => void;
  /** action: 選ぶと何かが始まる項目（区切り線の下に、オレンジの文字で出す） */
  options: { value: string; label: string; action?: boolean }[];
}) {
  return (
    <div>
      <span className="text-[13px] font-bold text-ink">{label}</span>
      <Select.Root value={value} onValueChange={onValueChange}>
        <Select.Trigger
          className={clsx(fieldBase, 'flex h-12 items-center justify-between text-left data-[state=open]:border-brand')}
          aria-label={label}
        >
          <Select.Value />
          <Select.Icon>
            <ChevronDownIcon className="size-4 text-sub" />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Content
            position="popper"
            sideOffset={6}
            className="z-[70] max-h-[50dvh] w-[var(--radix-select-trigger-width)] overflow-hidden rounded-xl border border-line bg-white shadow-[0_20px_40px_-16px_rgba(15,23,42,.25)]"
          >
            <Select.Viewport className="p-1">
              {options.map((o) => (
                <Select.Item
                  key={o.value}
                  value={o.value}
                  className={clsx(
                    'relative flex h-11 cursor-default items-center rounded-lg pr-3 pl-9 text-[15px] outline-none select-none data-[highlighted]:bg-brand-soft data-[state=checked]:font-bold',
                    o.action
                      ? 'mt-1 font-bold text-brand-text before:absolute before:inset-x-2 before:-top-0.5 before:h-px before:bg-line'
                      : 'text-ink',
                  )}
                >
                  <Select.ItemIndicator className="absolute left-3">
                    <CheckIcon className="size-4 text-brand" />
                  </Select.ItemIndicator>
                  <Select.ItemText>{o.label}</Select.ItemText>
                </Select.Item>
              ))}
            </Select.Viewport>
          </Select.Content>
        </Select.Portal>
      </Select.Root>
    </div>
  );
}

/* ---------------- Sheet（下から出る画面） ---------------- */

export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  children,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay fixed inset-0 z-50 bg-ink/40" />
        <Dialog.Content
          className="sheet fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[92dvh] max-w-xl flex-col rounded-t-[28px] bg-white outline-none"
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-line" />
          <div className="flex shrink-0 items-start justify-between gap-4 px-5 pt-3 pb-2">
            <div>
              <Dialog.Title className="font-jp text-lg font-bold text-ink">{title}</Dialog.Title>
              {description ? (
                <Dialog.Description className="mt-1 text-[13px] leading-relaxed text-sub">{description}</Dialog.Description>
              ) : (
                <Dialog.Description className="sr-only">{title}</Dialog.Description>
              )}
            </div>
            <Dialog.Close className="-mr-1 grid size-9 shrink-0 place-items-center rounded-full bg-off text-sub" aria-label="閉じる">
              <Cross2Icon className="size-4" />
            </Dialog.Close>
          </div>
          <div className="overflow-y-auto px-5 pt-2 pb-[calc(env(safe-area-inset-bottom)+20px)]">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/* ---------------- Confirm ---------------- */

type ConfirmOpts = { title: string; message?: string; ok?: string; danger?: boolean };
const ConfirmCtx = createContext<(o: ConfirmOpts) => Promise<boolean>>(async () => false);
export const useConfirm = () => useContext(ConfirmCtx);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [opts, setOpts] = useState<ConfirmOpts | null>(null);
  const resolver = useRef<(v: boolean) => void>(undefined);

  const confirm = useCallback((o: ConfirmOpts) => {
    setOpts(o);
    return new Promise<boolean>((res) => {
      resolver.current = res;
    });
  }, []);

  const close = (v: boolean) => {
    resolver.current?.(v);
    resolver.current = undefined;
    setOpts(null);
  };

  return (
    <ConfirmCtx.Provider value={confirm}>
      {children}
      <AlertDialog.Root open={!!opts} onOpenChange={(o) => !o && close(false)}>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="overlay fixed inset-0 z-[80] bg-ink/40" />
          <AlertDialog.Content className="alert fixed top-1/2 left-1/2 z-[80] w-[min(88vw,380px)] -translate-x-1/2 -translate-y-1/2 rounded-3xl bg-white p-6 outline-none">
            <AlertDialog.Title className="font-jp text-[17px] font-bold text-ink">{opts?.title}</AlertDialog.Title>
            <AlertDialog.Description className="mt-2 text-sm leading-relaxed whitespace-pre-line text-body">
              {opts?.message || ' '}
            </AlertDialog.Description>
            <div className="mt-6 grid grid-cols-2 gap-2">
              <AlertDialog.Cancel asChild>
                <Button variant="outline" size="md" onClick={() => close(false)}>
                  やめる
                </Button>
              </AlertDialog.Cancel>
              <AlertDialog.Action asChild>
                <Button
                  size="md"
                  className={opts?.danger ? '!bg-red-600 !shadow-none' : ''}
                  onClick={() => close(true)}
                >
                  {opts?.ok || 'OK'}
                </Button>
              </AlertDialog.Action>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </ConfirmCtx.Provider>
  );
}

/* ---------------- Toast ---------------- */

const ToastCtx = createContext<(msg: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ id: number; msg: string } | null>(null);
  const show = useCallback((msg: string) => setToast({ id: Date.now(), msg }), []);
  return (
    <Toast.Provider duration={2200} swipeDirection="down">
      <ToastCtx.Provider value={show}>{children}</ToastCtx.Provider>
      {toast && (
        <Toast.Root
          key={toast.id}
          className="toast flex items-center gap-2.5 rounded-full bg-ink px-5 py-3 text-sm font-bold text-white shadow-lg"
          onOpenChange={(o) => !o && setToast(null)}
        >
          <CheckIcon className="size-4 text-brand" />
          <Toast.Title>{toast.msg}</Toast.Title>
        </Toast.Root>
      )}
      <Toast.Viewport className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+88px)] z-[90] flex justify-center px-4 outline-none" />
    </Toast.Provider>
  );
}

/* ---------------- small parts ---------------- */

export function SectionLabel({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between px-5 pt-6 pb-2">
      <h2 className="font-jp text-[13px] font-bold tracking-wide text-ink">{children}</h2>
      {right && <span className="num text-xs font-semibold text-muted">{right}</span>}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="px-8 py-20 text-center">
      <p className="font-jp text-base font-bold text-ink">{title}</p>
      {children && <p className="mt-2 text-sm leading-relaxed text-sub">{children}</p>}
    </div>
  );
}

/* ---------------- 部材の表示（品番があれば品番を主役に） ---------------- */

export function PartLabel({
  code,
  name,
  spec,
  size = 'md',
  accent,
}: {
  code?: string;
  name: string;
  spec?: string;
  size?: 'md' | 'sm';
  accent?: boolean;
}) {
  const sm = size === 'sm';
  if (code) {
    return (
      <div className="min-w-0">
        <p
          className={clsx(
            'num truncate leading-tight font-extrabold tracking-[-0.01em]',
            sm ? 'text-[15px]' : 'text-[18px]',
            accent ? 'text-brand-text' : 'text-ink',
          )}
        >
          {code}
        </p>
        <p className={clsx('font-jp mt-0.5 truncate text-sub', sm ? 'text-[12px]' : 'text-[12.5px]')}>
          {name}
          {spec && <span className="num ml-1.5 font-semibold">{spec}</span>}
        </p>
      </div>
    );
  }
  return (
    <div className="min-w-0">
      <p className={clsx('font-jp leading-snug font-bold text-ink', sm ? 'text-[14px]' : 'text-[15px]')}>{name}</p>
      {spec && <p className={clsx('num mt-0.5 font-semibold text-sub', sm ? 'text-[12px]' : 'text-[13px]')}>{spec}</p>}
    </div>
  );
}
