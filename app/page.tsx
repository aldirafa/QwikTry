import { TryQuestion } from '@/components/TryQuestion';
import { ButtonLink, Logo } from '@/components/ui';
import { DEMO_TOKENS, VISITOR } from '@/lib/demo/seed';

const REPO = 'https://github.com/aldirafa/QwikTry';

const ROLES = [
  {
    name: 'Peserta',
    text: 'Masuk dengan nomor peserta dan token, kerjakan soal, tandai yang ragu-ragu, lalu lihat pembahasannya.',
    action: 'Kerjakan ujian',
    href: `/peserta?nomor=${VISITOR.number}&token=${DEMO_TOKENS.tka}`,
  },
  {
    name: 'Pengawas',
    text: 'Pantau 25 peserta sekaligus: siapa sampai nomor berapa, siapa terputus, dan siapa keluar dari halaman ujian.',
    action: 'Buka papan pantau',
    href: '/pengawas/sesi-tka',
  },
  {
    name: 'Admin',
    text: 'Tempel soal dari Word, atur waktu dan bobot, lalu buat token untuk satu kelas.',
    action: 'Susun soal',
    href: '/admin',
  },
];

const FEATURES = [
  ['Teks dan soal tetap berdampingan', 'Di laptop kiri dan kanan, di HP atas dan bawah. Pembatasnya bisa digeser sesuai kebutuhan.'],
  ['Empat bentuk soal', 'Pilihan ganda, pilihan ganda kompleks, benar/salah, dan isian singkat, lengkap dengan rumus dan gambar.'],
  ['Timer per subtes', 'Satu timer untuk TKA, atau subtes berurutan dengan waktunya masing-masing untuk SNBT.'],
  ['Ujian resmi sampai kuis lima menit', 'Pakai daftar peserta untuk ujian kelas, atau cukup bagikan token untuk latihan cepat.'],
];

export default function Home() {
  return (
    <>
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <Logo />
        <a href={REPO} className="flex min-h-11 items-center font-semibold underline decoration-rose-line decoration-2 underline-offset-4 hover:decoration-rose">
          Kode sumber
        </a>
      </header>
      <main className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <section className="grid items-center gap-8 py-6 lg:grid-cols-2 lg:gap-14 lg:py-14">
          <div>
            <h1 className="text-5xl leading-[1.02] font-extrabold tracking-tight sm:text-6xl">Latihan TKA dan SNBT dari gawai siswa sendiri</h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-soft">
              Guru menyiapkan soal, siswa masuk dengan token dari HP, tablet, atau laptop, dan pengawas memantau. Tidak perlu lab komputer.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <ButtonLink href={ROLES[0].href} tone="primary">Coba kerjakan ujian</ButtonLink>
              <ButtonLink href="/admin">Coba susun soal</ButtonLink>
            </div>
          </div>
          <TryQuestion />
        </section>

        <section className="py-8">
          <h2 className="text-3xl">Jelajahi demonya, tanpa login</h2>
          <p className="mt-2 max-w-2xl text-soft">
            Buka peserta dan pengawas di dua tab. Setiap jawaban yang kamu isi langsung muncul di papan pengawas.
          </p>
          <ul className="mt-6 border-t-2 border-ink">
            {ROLES.map((role) => (
              <li key={role.name} className="grid items-center gap-x-8 gap-y-3 border-b border-line py-5 md:grid-cols-[10rem_1fr_auto]">
                <h3 className="text-2xl">{role.name}</h3>
                <p className="max-w-xl">{role.text}</p>
                <ButtonLink href={role.href} tone="ink" className="justify-self-start md:min-w-48">{role.action}</ButtonLink>
              </li>
            ))}
          </ul>
        </section>

        <section className="py-8">
          <h2 className="text-3xl">Dibuat untuk bentuk soal TKA dan SNBT</h2>
          <dl className="mt-6 grid gap-x-14 gap-y-7 md:grid-cols-2">
            {FEATURES.map(([title, text]) => (
              <div key={title}>
                <dt className="font-display text-xl font-bold">{title}</dt>
                <dd className="mt-1 max-w-md leading-relaxed text-soft">{text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="mt-8 rounded-2xl bg-ink p-6 text-white sm:p-10">
          <h2 className="text-3xl">Satu instalasi untuk satu sekolah</h2>
          <p className="mt-3 max-w-2xl leading-relaxed text-white/85">
            QwikTry gratis dan sumber terbuka. Versi sekolah punya login guru dan pengawas, daftar kelas, dan ujian yang tetap jalan saat internet putus. Data siswa tersimpan di server sekolah sendiri.
          </p>
          <ButtonLink href={`${REPO}/blob/main/docs/wiki/Panduan-Pemasangan.md`} className="mt-5 border-transparent">Cara memasangnya</ButtonLink>
        </section>
      </main>
      <footer className="border-t border-line bg-white">
        <p className="mx-auto max-w-6xl px-4 py-6 text-sm text-soft sm:px-6">
          QwikTry adalah proyek independen berlisensi AGPL-3.0. Tidak berafiliasi dengan Kemendikdasmen, Pusmendik, atau SNPMB.
        </p>
      </footer>
    </>
  );
}
