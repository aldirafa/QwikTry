/** Panggilan dari halaman guru dan pengawas ke server. */
export async function callSchool<T = void>(action: string, body: object = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/sekolah/${action}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('Tidak bisa menghubungi server. Periksa internetmu.');
  }
  const reply = await response.json().catch(() => null);
  // Muat ulang sepenuhnya, karena data yang tampil milik login yang sudah berakhir.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  if (response.status === 401 && action !== 'masuk') window.location.assign('/masuk');
  if (!response.ok) throw new Error(reply?.reason ?? 'Server sedang bermasalah. Coba lagi sebentar.');
  return reply as T;
}
