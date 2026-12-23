/**
 * Jalan keluar jika admin sekolah lupa kata sandinya sendiri.
 *
 *   docker compose exec app node atur-sandi.cjs username
 */
import { resetPassword } from '@/lib/server/akun';

const [username] = process.argv.slice(2);
if (!username) {
  console.error('Tulis username-nya, misalnya: node atur-sandi.cjs admin');
  process.exit(1);
}
resetPassword({ username }).then(
  ({ password }) => {
    console.log(`Kata sandi sementara untuk ${username}: ${password}`);
    process.exit(0);
  },
  (cause: Error) => {
    console.error(cause.message);
    process.exit(1);
  },
);
