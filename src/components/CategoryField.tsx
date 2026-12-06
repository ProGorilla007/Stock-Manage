import { useState } from 'react';
import { Field, SelectField } from './ui';

const NEW = '__new__';

/**
 * 分類の選択欄。一番下の「＋ 新しい分類を作る」を選ぶと、その場で名前を入力できる。
 * 新しい分類は、部材を保存したときに分類一覧へ追加される。
 * シートを開き直したときに入力状態を戻すため、呼び出し側で key を変えること。
 */
export function CategoryField({
  value,
  onChange,
  categories,
}: {
  value: string;
  onChange: (category: string) => void;
  categories: string[];
}) {
  const [creating, setCreating] = useState(false);

  return (
    <div className="space-y-3">
      <SelectField
        label="分類"
        value={creating ? NEW : value}
        onValueChange={(v) => {
          if (v === NEW) {
            setCreating(true);
            onChange('');
          } else {
            setCreating(false);
            onChange(v);
          }
        }}
        options={[...categories.map((c) => ({ value: c, label: c })), { value: NEW, label: '＋ 新しい分類を作る', action: true }]}
      />
      {creating && (
        <Field
          label="新しい分類の名前"
          required
          autoFocus
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="例：給排水、照明、工具"
          hint="保存すると、分類の一覧に追加されます"
        />
      )}
    </div>
  );
}
