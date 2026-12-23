'use client';

import { useState } from 'react';
import { Button, Field, inputClass } from '@/components/ui';
import { shrinkImage } from '@/lib/image';
import type { WithImage } from '@/lib/types';

export function ImageField({ value, onChange }: { value: WithImage; onChange: (value: WithImage) => void }) {
  const [error, setError] = useState('');

  async function attach(file: File | undefined) {
    if (!file) return;
    try {
      onChange({ image: await shrinkImage(file), imageAlt: value.imageAlt });
      setError('');
    } catch (cause) {
      setError((cause as Error).message);
    }
  }

  return (
    <>
      <Field label="Gambar" hint="Opsional. Foto besar diperkecil otomatis.">
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => {
            void attach(e.target.files?.[0]);
            e.target.value = '';
          }}
          className="block w-full text-sm file:mr-3 file:min-h-11 file:rounded-lg file:border file:border-solid file:border-line file:bg-white file:px-4 file:font-semibold"
        />
      </Field>
      {error && <p role="alert" className="font-semibold text-rose-deep">{error}</p>}
      {value.image && (
        <div className="flex flex-wrap items-end gap-2">
          <div className="flex-1 basis-60">
            <Field label="Keterangan gambar" hint="Dibacakan untuk peserta tunanetra.">
              <input value={value.imageAlt ?? ''} onChange={(e) => onChange({ ...value, imageAlt: e.target.value })} className={inputClass} />
            </Field>
          </div>
          <Button tone="danger" onClick={() => onChange({ image: undefined, imageAlt: undefined })}>Hapus gambar</Button>
        </div>
      )}
    </>
  );
}
