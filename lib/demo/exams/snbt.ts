import type { Exam } from '@/lib/types';

export const snbtExam: Exam = {
  id: 'demo-snbt',
  title: 'Mini Tryout SNBT',
  subject: 'SNBT',
  shuffleOptions: true,
  partialCredit: true,
  showReview: true,
  passages: [
    {
      id: 'library',
      title: 'The Library of Things',
      source: 'Original QwikTry text about a fictional library',
      body: `In a quiet corner of Bandung, a small library lends out almost everything except books. Members borrow drills, tents, sewing machines, and even a popcorn maker. The idea is simple: most household tools are used for only a few minutes each year, so owning one rarely makes sense.

The library runs on trust and a modest deposit. Volunteers check every item when it comes back, and repair mornings are held once a month so that broken tools are fixed rather than thrown away.

What began as a way to save money has also turned strangers into neighbours. "People come for the drill," says one volunteer, "but they stay for the coffee."`,
    },
    {
      id: 'pengunjung',
      title: 'Pengunjung Perpustakaan',
      source: 'Data rekaan QwikTry',
      image: '/demo/kunjungan-perpustakaan.svg',
      imageAlt: 'Diagram batang jumlah pengunjung: Senin 20, Selasa 35, Rabu 25, Kamis 40, Jumat 30.',
      body: 'Diagram menunjukkan jumlah pengunjung perpustakaan sekolah selama lima hari.',
    },
  ],
  sections: [
    {
      id: 'pu',
      title: 'Penalaran Umum',
      minutes: 5,
      questions: [
        {
          id: 'pu-1',
          type: 'single',
          points: 1,
          prompt: `Semua peserta yang lolos seleksi berkas mengikuti wawancara. Sebagian peserta wawancara mendapat beasiswa. Rani tidak mengikuti wawancara.

Simpulan yang pasti benar adalah …`,
          options: [
            { id: 'a', text: 'Rani tidak lolos seleksi berkas.' },
            { id: 'b', text: 'Rani lolos seleksi berkas, tetapi mengundurkan diri.' },
            { id: 'c', text: 'Semua peserta wawancara mendapat beasiswa.' },
            { id: 'd', text: 'Rani mendapat beasiswa lewat jalur lain.' },
            { id: 'e', text: 'Tidak ada peserta yang mendapat beasiswa.' },
          ],
          correctId: 'a',
          explanation: 'Jika Rani lolos berkas, ia pasti mengikuti wawancara. Karena tidak ikut wawancara, ia tidak lolos berkas (modus tollens).',
        },
        {
          id: 'pu-2',
          type: 'short',
          points: 1,
          prompt: 'Perhatikan barisan berikut.\n\n$$3,\\ 5,\\ 9,\\ 17,\\ 33,\\ \\ldots$$\n\nBerapakah bilangan berikutnya? Tulis angkanya saja.',
          accepted: ['65'],
          explanation: 'Selisihnya $2, 4, 8, 16$, lalu $32$. Jadi bilangan berikutnya $33 + 32 = 65$.',
        },
        {
          id: 'pu-3',
          type: 'judgment',
          points: 3,
          prompt: `Jika hujan turun, lapangan basah. Jika lapangan basah, latihan dipindahkan ke aula. Hari ini latihan **tidak** dipindahkan ke aula.

Tentukan benar atau salahnya setiap simpulan berikut.`,
          labels: ['Benar', 'Salah'],
          statements: [
            { id: 'a', text: 'Hari ini lapangan tidak basah.', answer: true },
            { id: 'b', text: 'Hari ini hujan tidak turun.', answer: true },
            { id: 'c', text: 'Setiap latihan di aula pasti disebabkan oleh hujan.', answer: false },
          ],
          explanation: 'Latihan tidak pindah, jadi lapangan tidak basah, jadi hujan tidak turun. Namun, latihan bisa saja di aula karena sebab lain.',
        },
        {
          id: 'pu-4',
          type: 'single',
          points: 1,
          prompt: `Rata-rata nilai siswa yang ikut bimbel 10 poin lebih tinggi daripada siswa yang tidak ikut. Jadi, bimbel terbukti menaikkan nilai siswa.

Pernyataan manakah yang paling **memperlemah** argumen tersebut?`,
          options: [
            { id: 'a', text: 'Siswa yang ikut bimbel sudah memiliki nilai lebih tinggi sebelum mendaftar.' },
            { id: 'b', text: 'Biaya bimbel naik setiap tahun.' },
            { id: 'c', text: 'Sebagian siswa mengikuti bimbel secara daring.' },
            { id: 'd', text: 'Jumlah siswa yang ikut bimbel bertambah.' },
            { id: 'e', text: 'Guru bimbel berasal dari berbagai daerah.' },
          ],
          correctId: 'a',
          explanation: 'Jika selisih nilai sudah ada sejak awal, selisih itu bukan bukti pengaruh bimbel.',
        },
      ],
    },
    {
      id: 'lbe',
      title: 'Literasi Bahasa Inggris',
      minutes: 6,
      questions: [
        {
          id: 'lbe-1',
          type: 'single',
          passageId: 'library',
          points: 1,
          prompt: 'What is the main idea of the text?',
          options: [
            { id: 'a', text: 'Sharing rarely used items can save money and bring people together.' },
            { id: 'b', text: 'Traditional libraries should stop lending books.' },
            { id: 'c', text: 'Repairing tools costs more than buying new ones.' },
            { id: 'd', text: 'Volunteers prefer coffee to working with tools.' },
            { id: 'e', text: 'Household tools are becoming too expensive to produce.' },
          ],
          correctId: 'a',
          explanation: 'The text explains why borrowing makes sense and ends with its social benefit.',
        },
        {
          id: 'lbe-2',
          type: 'multi',
          passageId: 'library',
          points: 2,
          prompt: 'Which statements are supported by the text?',
          options: [
            { id: 'a', text: 'Volunteers inspect items after they are returned.' },
            { id: 'b', text: 'Broken tools are repaired at monthly events.' },
            { id: 'c', text: 'Members borrow items without paying any deposit.' },
            { id: 'd', text: 'Most members are professional builders.' },
            { id: 'e', text: 'The library plans to lend more books.' },
          ],
          correctIds: ['a', 'b'],
          explanation: 'Both details appear in the second paragraph. The same paragraph says that members pay a modest deposit.',
        },
        {
          id: 'lbe-3',
          type: 'single',
          passageId: 'library',
          points: 1,
          prompt: 'What does the volunteer’s comment in the last paragraph suggest?',
          options: [
            { id: 'a', text: 'Visitors come to value the company they find there.' },
            { id: 'b', text: 'The library earns most of its money from coffee.' },
            { id: 'c', text: 'The drill is the only popular item.' },
            { id: 'd', text: 'Visitors have to wait a long time for tools.' },
            { id: 'e', text: 'The library should become a café.' },
          ],
          correctId: 'a',
          explanation: 'The comment follows the point that strangers have become neighbours, so "the coffee" stands for time spent together.',
        },
      ],
    },
    {
      id: 'pm',
      title: 'Penalaran Matematika',
      minutes: 8,
      questions: [
        {
          id: 'pm-1',
          type: 'single',
          points: 1,
          prompt: 'Nilai minimum fungsi $f(x) = x^2 - 4x + 7$ adalah …',
          options: [
            { id: 'a', text: '$3$' },
            { id: 'b', text: '$2$' },
            { id: 'c', text: '$4$' },
            { id: 'd', text: '$7$' },
            { id: 'e', text: '$-4$' },
          ],
          correctId: 'a',
          explanation: '$f(x) = (x-2)^2 + 3$, sehingga nilai minimumnya $3$ saat $x = 2$.',
        },
        {
          id: 'pm-2',
          type: 'short',
          points: 1,
          prompt: 'Sepatu seharga Rp250.000 mendapat diskon 20%, lalu diskon tambahan 10% dari harga setelah diskon pertama. Berapa rupiah yang harus dibayar? Tulis angkanya saja.',
          accepted: ['180000', '180.000', 'Rp180.000', 'Rp180000', 'Rp 180.000'],
          explanation: '$250.000 \\times 0{,}8 \\times 0{,}9 = 180.000$.',
        },
        {
          id: 'pm-3',
          type: 'multi',
          points: 3,
          prompt: 'Sebuah segitiga siku-siku memiliki sisi siku-siku $6$ cm dan $8$ cm. Manakah pernyataan yang benar?',
          options: [
            { id: 'a', text: 'Panjang sisi miringnya $10$ cm.' },
            { id: 'b', text: 'Luasnya $24$ cm$^2$.' },
            { id: 'c', text: 'Jari-jari lingkaran dalamnya $2$ cm.' },
            { id: 'd', text: 'Kelilingnya $28$ cm.' },
            { id: 'e', text: 'Garis tinggi ke sisi miringnya $5$ cm.' },
          ],
          correctIds: ['a', 'b', 'c'],
          explanation: 'Sisi miring $\\sqrt{6^2+8^2}=10$, luas $\\frac{6 \\times 8}{2}=24$, dan jari-jari lingkaran dalam $\\frac{6+8-10}{2}=2$. Kelilingnya $24$ dan garis tinggi ke sisi miringnya $4{,}8$.',
        },
        {
          id: 'pm-4',
          type: 'judgment',
          points: 3,
          passageId: 'pengunjung',
          prompt: 'Berdasarkan diagram, tentukan benar atau salahnya setiap pernyataan.',
          labels: ['Benar', 'Salah'],
          statements: [
            { id: 'a', text: 'Rata-rata pengunjung per hari adalah $30$ orang.', answer: true },
            { id: 'b', text: 'Median jumlah pengunjung lebih kecil daripada rata-ratanya.', answer: false },
            { id: 'c', text: 'Peluang seorang pengunjung yang dipilih acak datang pada hari Kamis adalah $\\frac{4}{15}$.', answer: true },
          ],
          explanation: 'Jumlahnya $150$, jadi rata-ratanya $30$. Mediannya juga $30$. Peluang hari Kamis $\\frac{40}{150} = \\frac{4}{15}$.',
        },
      ],
    },
  ],
};
