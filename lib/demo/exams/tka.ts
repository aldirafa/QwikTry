import type { Exam } from '@/lib/types';

export const tkaExam: Exam = {
  id: 'demo-tka',
  title: 'Simulasi TKA Bahasa Indonesia',
  subject: 'Bahasa Indonesia',
  shuffleOptions: true,
  partialCredit: true,
  showReview: true,
  passages: [
    {
      id: 'kantin',
      title: 'Kantin Tanpa Gelas Plastik',
      source: 'Teks asli QwikTry, tokoh dan sekolah rekaan',
      body: `Sejak Agustus, kantin SMA Tirta Kencana tidak lagi menyediakan gelas plastik sekali pakai. Siswa membawa botol sendiri atau menyewa gelas seharga Rp500 yang dikembalikan setelah dipakai. Aturan itu lahir dari temuan tim OSIS: dalam satu minggu, tempat sampah kantin menampung lebih dari 1.200 gelas plastik.

| Bulan | Gelas terbuang per minggu | Siswa membawa botol |
| --- | --- | --- |
| Juli | 1.240 | 18% |
| Agustus | 410 | 46% |
| September | 150 | 63% |
| Oktober | 170 | 61% |

Tidak semua pihak langsung setuju. Bu Ratmi, pemilik salah satu lapak minuman, mengaku penjualannya turun pada dua pekan pertama karena siswa enggan mengantre untuk menyewa gelas. Ia lalu memberi potongan Rp500 bagi pembeli yang membawa botol. Sejak itu, penjualannya kembali seperti semula.

Meski begitu, pengurus OSIS menilai pekerjaan belum selesai. Sampah gelas memang menyusut, tetapi bungkus makanan ringan belum tersentuh aturan apa pun.`,
    },
    {
      id: 'angkot',
      title: 'Angkot Terakhir',
      source: 'Cerita asli QwikTry',
      body: `Hujan belum reda ketika Sari naik ke angkot terakhir. Di dalam hanya ada sopir dan seorang bapak tua yang memeluk kardus mi instan.

"Rantangnya jangan sampai tumpah, Neng," kata sopir tanpa menoleh.

Sari menggeser rantang di pangkuannya. Masih hangat. Sejak sore Ibu memasak opor, padahal hari ini bukan Lebaran. "Kakakmu paling suka opor," begitu kata Ibu, seolah lupa bahwa sudah tiga tahun Kak Dimas tidak menelepon.

Angkot berhenti di depan terminal. Sari turun dan berdiri di bawah lampu yang berkedip. Satu bus datang, lalu pergi. Bus kedua datang. Penumpangnya turun satu per satu, dan tidak seorang pun ia kenali.

Sari hampir berbalik ketika seseorang memanggilnya dengan nama kecil yang hanya dipakai di rumah.`,
    },
  ],
  sections: [
    {
      id: 'tka-1',
      title: 'Bahasa Indonesia',
      minutes: 20,
      questions: [
        {
          id: 'tka-q1',
          type: 'single',
          passageId: 'kantin',
          points: 1,
          prompt: 'Apa yang mendorong munculnya aturan baru di kantin SMA Tirta Kencana?',
          options: [
            { id: 'a', text: 'Banyaknya gelas plastik yang dibuang setiap minggu' },
            { id: 'b', text: 'Turunnya penjualan lapak minuman' },
            { id: 'c', text: 'Permintaan siswa untuk menyewa gelas' },
            { id: 'd', text: 'Mahalnya harga gelas plastik' },
            { id: 'e', text: 'Banyaknya bungkus makanan ringan' },
          ],
          correctId: 'a',
          explanation: 'Paragraf pertama menyebut aturan itu lahir dari temuan OSIS tentang lebih dari 1.200 gelas plastik dalam satu minggu.',
        },
        {
          id: 'tka-q2',
          type: 'judgment',
          passageId: 'kantin',
          points: 3,
          prompt: 'Tentukan apakah setiap pernyataan berikut benar atau salah berdasarkan tabel.',
          labels: ['Benar', 'Salah'],
          statements: [
            { id: 'a', text: 'Jumlah gelas plastik yang terbuang selalu turun setiap bulan.', answer: false },
            { id: 'b', text: 'Pada September, lebih dari separuh siswa membawa botol sendiri.', answer: true },
            { id: 'c', text: 'Penurunan terbesar terjadi dari Juli ke Agustus.', answer: true },
          ],
          explanation: 'Pada Oktober jumlahnya naik dari 150 menjadi 170. Penurunan Juli ke Agustus adalah 830 gelas, jauh lebih besar daripada Agustus ke September (260 gelas).',
        },
        {
          id: 'tka-q3',
          type: 'multi',
          passageId: 'kantin',
          points: 2,
          prompt: 'Manakah informasi yang mendukung simpulan bahwa **pedagang dapat menyesuaikan diri** dengan aturan baru?',
          options: [
            { id: 'a', text: 'Bu Ratmi memberi potongan harga bagi pembeli yang membawa botol.' },
            { id: 'b', text: 'Penjualan Bu Ratmi kembali seperti semula.' },
            { id: 'c', text: 'Siswa enggan mengantre untuk menyewa gelas.' },
            { id: 'd', text: 'Gelas sewaan dikembalikan setelah dipakai.' },
            { id: 'e', text: 'Bungkus makanan ringan belum diatur.' },
          ],
          correctIds: ['a', 'b'],
          explanation: 'Potongan harga adalah bentuk penyesuaiannya, dan penjualan yang pulih menunjukkan penyesuaian itu berhasil.',
        },
        {
          id: 'tka-q4',
          type: 'single',
          passageId: 'kantin',
          points: 1,
          prompt: 'Apa fungsi paragraf terakhir dalam teks tersebut?',
          options: [
            { id: 'a', text: 'Menunjukkan masalah yang masih tersisa' },
            { id: 'b', text: 'Merangkum pendapat para pedagang' },
            { id: 'c', text: 'Membantah data di dalam tabel' },
            { id: 'd', text: 'Menjelaskan cara menyewa gelas' },
            { id: 'e', text: 'Membandingkan kantin dengan sekolah lain' },
          ],
          correctId: 'a',
          explanation: 'Paragraf terakhir menyebut bungkus makanan ringan yang belum tersentuh aturan.',
        },
        {
          id: 'tka-q5',
          type: 'single',
          passageId: 'angkot',
          points: 1,
          prompt: 'Mengapa Ibu memasak opor pada hari itu?',
          options: [
            { id: 'a', text: 'Untuk menyambut Kak Dimas' },
            { id: 'b', text: 'Untuk merayakan Lebaran' },
            { id: 'c', text: 'Untuk dijual di terminal' },
            { id: 'd', text: 'Untuk diberikan kepada sopir' },
            { id: 'e', text: 'Untuk bekal perjalanan Sari' },
          ],
          correctId: 'a',
          explanation: 'Ibu menyebut opor sebagai makanan kesukaan Kak Dimas, dan Sari membawanya ke terminal tempat ia menunggu.',
        },
        {
          id: 'tka-q6',
          type: 'multi',
          passageId: 'angkot',
          points: 2,
          prompt: 'Manakah tindakan Sari yang menunjukkan bahwa ia sedang menunggu seseorang?',
          options: [
            { id: 'a', text: 'Tetap berdiri di terminal setelah bus pertama pergi' },
            { id: 'b', text: 'Mengamati penumpang yang turun dari bus kedua' },
            { id: 'c', text: 'Menggeser rantang di pangkuannya' },
            { id: 'd', text: 'Naik ke angkot saat hujan belum reda' },
            { id: 'e', text: 'Duduk bersama seorang bapak tua' },
          ],
          correctIds: ['a', 'b'],
          explanation: 'Sari bertahan di terminal dan mencari wajah yang dikenalnya di antara penumpang. Tindakan lain tidak berhubungan langsung dengan menunggu.',
        },
        {
          id: 'tka-q7',
          type: 'judgment',
          passageId: 'angkot',
          points: 3,
          prompt: 'Tentukan apakah setiap pernyataan berikut sesuai dengan isi cerita.',
          labels: ['Sesuai', 'Tidak sesuai'],
          statements: [
            { id: 'a', text: 'Kak Dimas sudah lama tidak memberi kabar.', answer: true },
            { id: 'b', text: 'Cerita berlangsung pada malam Lebaran.', answer: false },
            { id: 'c', text: 'Akhir cerita memberi petunjuk bahwa orang yang ditunggu datang.', answer: true },
          ],
          explanation: 'Narator menyebut "hari ini bukan Lebaran". Panggilan dengan nama kecil yang hanya dipakai di rumah mengisyaratkan kedatangan anggota keluarga.',
        },
        {
          id: 'tka-q8',
          type: 'single',
          passageId: 'angkot',
          points: 1,
          prompt: 'Frasa *seolah lupa* pada paragraf ketiga paling tepat menggambarkan bahwa Ibu …',
          options: [
            { id: 'a', text: 'tetap menaruh harapan kepada anaknya.' },
            { id: 'b', text: 'mulai pikun karena usia.' },
            { id: 'c', text: 'marah kepada Kak Dimas.' },
            { id: 'd', text: 'tidak peduli dengan perasaan Sari.' },
            { id: 'e', text: 'menyesal telah memasak opor.' },
          ],
          correctId: 'a',
          explanation: 'Ibu tetap menyiapkan makanan kesukaan Kak Dimas meski sudah tiga tahun tanpa kabar. Itu tanda ia masih berharap.',
        },
      ],
    },
  ],
};
