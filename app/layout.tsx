import type { Metadata, Viewport } from 'next';
import { Atkinson_Hyperlegible_Next, Gabarito } from 'next/font/google';
import 'katex/dist/katex.min.css';
import './globals.css';

const atkinson = Atkinson_Hyperlegible_Next({ subsets: ['latin'], variable: '--font-atkinson' });
const gabarito = Gabarito({ subsets: ['latin'], variable: '--font-gabarito' });

const description =
  'Simulasi CBT sumber terbuka untuk latihan TKA dan SNBT. Guru menyusun soal, siswa mengerjakan dari HP, tablet, atau laptop, dan pengawas memantau langsung.';

export const metadata: Metadata = {
  title: { default: 'QwikTry: latihan TKA dan SNBT dari gawai siswa', template: '%s | QwikTry' },
  description,
  openGraph: { title: 'QwikTry', description, locale: 'id_ID', type: 'website' },
};

export const viewport: Viewport = { themeColor: '#ffffff', interactiveWidget: 'resizes-content' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${atkinson.variable} ${gabarito.variable} antialiased`}>
      <body className="min-h-dvh font-sans">{children}</body>
    </html>
  );
}
