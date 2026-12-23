/**
 * Klien ujian di gawai peserta. Setiap perubahan disimpan di gawai dulu, baru dikirim ke server.
 * Modul ini tidak menyentuh browser secara langsung, jadi bisa diuji dengan jaringan tiruan.
 */
import { sectionEndsAt } from './attempt';
import { progressOf } from './sync';
import type { Attempt, Paper, Participant } from './types';

const SEND_DELAY = 800;
const HEARTBEAT = 10_000;
/** Setelah selesai, sesekali tanya apakah pengawas membuka ujiannya lagi. */
const FINISHED_CHECK = 15_000;
const FINISHED_WATCH = 2 * 3_600_000;
const RETRY_MIN = 2_000;
const RETRY_MAX = 15_000;

/** Server menjawab, tetapi menolak. Kegagalan jaringan memakai error lain. */
export class Rejected extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }

  /** Server sedang bermasalah, bukan menolak. Layak dicoba lagi. */
  get temporary() {
    return this.status >= 500;
  }
}

export interface Saved {
  key: string;
  token: string;
  number: string;
  sessionName: string;
  attempt: Attempt | null;
  /** Tambahan menit per bagian dari pengawas. */
  extra: number[];
  /** Jam server dikurangi jam gawai. */
  offset: number;
  rev: number;
  /** Revisi terakhir yang sudah pasti diterima server. */
  acked: number;
  /** Ronde ujian yang diketahui gawai ini. Lihat `Incoming` di lib/sync.ts. */
  round?: number;
}

export interface Seat {
  participant: Participant;
  sessionName: string;
  examTitle: string;
  questionCount: number;
  minutes: number;
  hasRoster: boolean;
  resuming: boolean;
}

export interface ClaimReply {
  sessionName: string;
  paper: Paper;
}

export interface StartReply {
  attempt: Attempt;
  extra: number[];
  rev: number;
  round: number;
  now: number;
}

export interface SyncReply {
  rev: number;
  extra: number[];
  round: number;
  now: number;
  /** Hanya dikirim jika pengawas mengubah ujiannya sejak kabar terakhir. */
  attempt?: Attempt;
}

export interface MoveReply {
  /** Ditampilkan di gawai dan di papan pengawas, supaya izinnya tidak salah orang. */
  code: string;
}

export interface Device {
  read(): Saved | null;
  write(saved: Saved | null): void;
  readPaper(): Promise<Paper | null>;
  writePaper(paper: Paper | null): Promise<void>;
  /** Simpan halaman dan font supaya ujian bisa dibuka ulang tanpa internet. */
  prepare(paper: Paper): Promise<void>;
  post<T>(action: 'masuk' | 'siapkan' | 'mulai' | 'kirim' | 'hasil' | 'pindah', body: unknown): Promise<T>;
  newKey(): string;
  now(): number;
  /** Mengembalikan fungsi pembatal. */
  later(run: () => void, ms: number): () => void;
}

export interface ClientState {
  loaded: boolean;
  saved: Saved | null;
  paper: Paper | null;
  /** `replaced`: server tidak lagi mengenali gawai ini. */
  link: 'ok' | 'lost' | 'replaced';
}

export const isDelivered = (saved: Saved) => saved.acked >= saved.rev;

export function createExamClient(device: Device) {
  let state: ClientState = { loaded: false, saved: null, paper: null, link: 'ok' };
  const listeners = new Set<() => void>();
  let cancelTimer = () => {};
  let sending = false;
  let failures = 0;

  function set(patch: Partial<ClientState>) {
    state = { ...state, ...patch };
    listeners.forEach((listener) => listener());
  }

  function commit(saved: Saved, patch: Partial<ClientState> = {}) {
    const attempt = saved.attempt && { ...saved.attempt, extraMinutes: saved.extra[saved.attempt.sectionIndex] ?? 0 };
    const next = { ...saved, attempt };
    device.write(next);
    set({ ...patch, saved: next });
  }

  /** Data terbaru, termasuk yang ditulis tab lain di gawai yang sama. */
  function latest(): Saved | null {
    const memory = state.saved;
    const stored = device.read();
    return stored && (!memory || (stored.key === memory.key && stored.rev >= memory.rev)) ? stored : memory;
  }

  function schedule(ms: number) {
    cancelTimer();
    cancelTimer = device.later(() => void sync(), ms);
  }

  async function sync(): Promise<void> {
    const saved = latest();
    // Tab lain di gawai yang sama bisa sudah mengubah atau mengirimkannya lebih dulu.
    if (saved && (saved.rev !== state.saved?.rev || saved.acked !== state.saved.acked)) set({ saved });
    if (!saved?.attempt || sending || state.link === 'replaced') return;
    const { finishedAt } = saved.attempt;
    const now = device.now() + saved.offset;
    if (finishedAt !== null && isDelivered(saved) && now - finishedAt > FINISHED_WATCH) return;
    cancelTimer();
    sending = true;
    let next = HEARTBEAT;
    try {
      const sentAt = device.now();
      const reply = await device.post<SyncReply>('kirim', {
        key: saved.key,
        rev: saved.rev,
        round: saved.round ?? 0,
        progress: isDelivered(saved) ? undefined : progressOf(saved.attempt),
        ranOut: finishedAt !== null && state.paper !== null && finishedAt >= sectionEndsAt(saved.attempt, state.paper),
      });
      failures = 0;
      const current = latest() ?? saved;
      // Peserta bisa menjawab lagi selagi balasan ini di jalan. Jawaban itu tidak boleh tertimpa.
      const adopted = reply.attempt && (current.rev === saved.rev || reply.attempt.finishedAt !== null) ? reply.attempt : null;
      const updated: Saved = {
        ...current,
        attempt: adopted ?? current.attempt,
        round: reply.round,
        extra: reply.extra,
        offset: Math.round(reply.now - (sentAt + device.now()) / 2),
        rev: adopted ? reply.rev : Math.max(current.rev, reply.rev),
        acked: Math.max(current.acked, reply.rev),
      };
      commit(updated, { link: 'ok' });
      if (!isDelivered(updated)) next = SEND_DELAY;
      else if (updated.attempt?.finishedAt !== null) next = FINISHED_CHECK;
    } catch (cause) {
      if (cause instanceof Rejected && cause.status === 401) {
        set({ link: 'replaced' });
        next = 0;
      } else {
        // Jeda diacak supaya satu kelas tidak menyerbu server bersamaan saat internet kembali.
        next = Math.min(RETRY_MAX, RETRY_MIN * 1.6 ** failures++) * (0.7 + Math.random() * 0.6);
        set({ link: 'lost' });
      }
    } finally {
      sending = false;
    }
    if (next > 0) schedule(next);
  }

  async function claim(saved: Saved): Promise<{ sessionName: string; paper: Paper }> {
    const reply = await device.post<ClaimReply>('siapkan', { token: saved.token, number: saved.number, key: saved.key });
    await device.writePaper(reply.paper);
    return reply;
  }

  return {
    getState: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    now: () => device.now() + (state.saved?.offset ?? 0),

    /** Buka lagi ujian yang tersimpan di gawai ini, jika ada. */
    async open(): Promise<void> {
      const saved = device.read();
      if (!saved?.attempt) return set({ loaded: true });
      let paper = await device.readPaper();
      try {
        paper ??= (await claim(saved)).paper;
      } catch (cause) {
        set({ link: cause instanceof Rejected && !cause.temporary ? 'replaced' : 'lost' });
      }
      set({ loaded: true, saved, paper });
      void sync();
    },

    check(token: string, number: string): Promise<Seat> {
      const saved = device.read();
      const key = saved?.token === token && saved.number === number ? saved.key : undefined;
      return device.post<Seat>('masuk', { token, number, key });
    },

    /** Minta pengawas memindahkan ujian ini ke gawai ini. Setelah diizinkan, `check` berhasil. */
    async requestMove(token: string, number: string): Promise<string> {
      const previous = device.read();
      const key = previous?.token === token && previous.number === number ? previous.key : device.newKey();
      const { code } = await device.post<MoveReply>('pindah', { token, number, key });
      device.write({ key, token, number, sessionName: '', attempt: null, extra: [], offset: 0, rev: 0, acked: 0 });
      return code;
    },

    /** Unduh semua soal dulu, baru minta server menjalankan waktu. Aman diulang jika jawabannya hilang di jalan. */
    async begin(token: string, number: string): Promise<void> {
      const previous = device.read();
      let saved: Saved =
        previous?.token === token && previous.number === number
          ? previous
          : { key: device.newKey(), token, number, sessionName: '', attempt: null, extra: [], offset: 0, rev: 0, acked: 0 };
      device.write(saved);
      try {
        const { sessionName, paper } = await claim(saved);
        saved = { ...saved, sessionName };
        await device.prepare(paper);
        const started = await device.post<StartReply>('mulai', { key: saved.key });
        commit(
          { ...saved, attempt: started.attempt, extra: started.extra, offset: started.now - device.now(), rev: started.rev, acked: started.rev, round: started.round },
          { loaded: true, paper, link: 'ok' },
        );
        void sync();
      } catch (cause) {
        if (cause instanceof Rejected && !cause.temporary) device.write(null);
        throw cause;
      }
    },

    update(change: (attempt: Attempt) => Attempt): void {
      const saved = latest();
      if (!saved?.attempt || saved.attempt.finishedAt !== null) return;
      const attempt = change(saved.attempt);
      const changed = JSON.stringify(progressOf(attempt)) !== JSON.stringify(progressOf(saved.attempt));
      if (!changed) return;
      commit({ ...saved, attempt, rev: saved.rev + 1 });
      if (attempt.finishedAt !== null) void sync();
      // Selama internet putus, jadwal coba ulang yang berlaku.
      else if (state.link === 'ok' && !sending) schedule(SEND_DELAY);
    },

    /** Coba kirim sekarang juga, misalnya saat browser melaporkan internet kembali. */
    sync,

    result: <T>() => device.post<T>('hasil', { key: state.saved?.key }),

    /** Kosongkan gawai untuk peserta lain. Ditolak selama masih ada jawaban yang belum terkirim. */
    async leave(): Promise<boolean> {
      const saved = latest();
      if (saved?.attempt && !isDelivered(saved) && state.link !== 'replaced') return false;
      cancelTimer();
      device.write(null);
      await device.writePaper(null);
      set({ saved: null, paper: null, link: 'ok' });
      return true;
    },
    stop: () => cancelTimer(),
  };
}

export type ExamClient = ReturnType<typeof createExamClient>;
