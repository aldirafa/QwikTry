'use client';

import Link from 'next/link';
import { useEffect, useRef, type ComponentProps, type ReactNode } from 'react';

const TONES = {
  primary: 'bg-rose text-white hover:bg-rose-deep',
  ink: 'bg-ink text-white hover:bg-ink/85',
  plain: 'border border-line bg-white text-ink hover:border-ink/40',
  danger: 'border border-rose-line bg-white text-rose-deep hover:bg-rose-wash',
};

const buttonClass = (tone: keyof typeof TONES, className = '') =>
  `inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 font-semibold transition active:scale-97 disabled:active:scale-100 disabled:opacity-45 ${TONES[tone]} ${className}`;

export function Button({ tone = 'plain', className, ...props }: ComponentProps<'button'> & { tone?: keyof typeof TONES }) {
  return <button type="button" className={buttonClass(tone, className)} {...props} />;
}

export function ButtonLink({ tone = 'plain', className, ...props }: ComponentProps<typeof Link> & { tone?: keyof typeof TONES }) {
  return <Link className={buttonClass(tone, className as string)} {...props} />;
}

export const inputClass =
  'w-full min-h-11 rounded-lg border border-line bg-white px-3 py-2 text-base text-ink placeholder:text-soft/70 hover:border-ink/40';

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block font-semibold">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-sm text-soft">{hint}</span>}
    </label>
  );
}

/** Dialog bawaan browser: fokus terkunci dan tombol Esc bekerja tanpa kode tambahan. */
export function Dialog({ title, wide = false, onClose, children }: { title: string; wide?: boolean; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => event.target === event.currentTarget && onClose()}
      aria-label={title}
      className={`m-auto animate-rise max-h-[90dvh] overflow-y-auto rounded-2xl bg-white p-0 text-base text-ink ${wide ? 'w-[min(72rem,calc(100vw-1rem))]' : 'w-[min(36rem,calc(100vw-2rem))]'}`}
    >
      <div className="p-5 sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="text-2xl">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Tutup" className="-m-2 grid size-11 place-items-center text-2xl text-soft hover:text-ink">
            ×
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

/** Garis pemindai lembar jawab. Induknya harus `relative overflow-hidden`. */
export function ScanLine() {
  return <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 animate-scan bg-rose opacity-0 shadow-[0_0_1.5rem_0.5rem] shadow-rose/35" />;
}

export function Logo() {
  return (
    <Link href="/" className="inline-flex items-center gap-2 font-display text-xl font-extrabold">
      <svg viewBox="0 0 32 32" className="size-7" aria-hidden="true">
        <circle cx="16" cy="16" r="14" fill="none" stroke="var(--color-rose)" strokeWidth="4" />
        <path d="M10 16.5l4.2 4.2L22 12" fill="none" stroke="var(--color-ink)" strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      QwikTry
    </Link>
  );
}

export interface NavLink {
  href: string;
  label: string;
  active: boolean;
}

/** Kerangka halaman kerja: menu di atas, isi di bawah. */
export function Shell({ links, aside, children }: { links: NavLink[]; aside: ReactNode; children: ReactNode }) {
  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-1 px-4 pt-2 sm:px-6">
          <Logo />
          <nav className="flex gap-5 max-sm:order-last max-sm:w-full" aria-label="Menu">
            {links.map(({ href, label, active }) => (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-11 items-center border-b-2 px-1 font-semibold ${active ? 'border-rose' : 'border-transparent text-soft hover:text-ink'}`}
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto text-sm text-soft">{aside}</div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">{children}</main>
    </>
  );
}

/** Halaman admin dan pengawas di demo. */
export function Workspace({ role, children }: { role: 'admin' | 'pengawas'; children: ReactNode }) {
  return (
    <Shell
      links={[
        { href: '/admin', label: 'Admin', active: role === 'admin' },
        { href: '/pengawas', label: 'Pengawas', active: role === 'pengawas' },
        { href: '/peserta', label: 'Peserta', active: false },
      ]}
      aside={<p className="hidden md:block">Mode demo: data hanya tersimpan di browser ini</p>}
    >
      {children}
    </Shell>
  );
}

export function Loading() {
  return <p className="p-8 text-center text-soft">Memuat…</p>;
}
