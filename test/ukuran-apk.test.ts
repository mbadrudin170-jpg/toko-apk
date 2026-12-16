import { TipeUkuran } from '../src/dummy/apk-dummy';
import {
  byteDariUkuran,
  formatUkuran,
  formatUkuranDariNilai,
  ukuranDariByte,
  ukuranDariUrl,
} from '../src/lib/ukuran-apk';

const aslinyaFetch: typeof fetch = global.fetch;
const fetchMock = jest.fn<Promise<unknown>, [string, RequestInit?]>();

function responsMock(
  header: Record<string, string>,
  json: () => Promise<unknown> = async () => ({})
): {
  ok: boolean;
  headers: { get: (nama: string) => string | null };
  json: () => Promise<unknown>;
} {
  return {
    ok: true,
    headers: {
      get: (nama: string) => header[nama.toLowerCase()] ?? null,
    },
    json,
  };
}

function asetGitHub(nama: string, ukuran: number): unknown {
  return { name: nama, size: ukuran };
}

beforeEach(() => {
  fetchMock.mockReset();
  Object.defineProperty(global, 'fetch', {
    configurable: true,
    value: fetchMock,
    writable: true,
  });
});

afterEach(() => {
  global.fetch = aslinyaFetch;
});

describe('ukuranDariByte', () => {
  test('mengubah byte ke satuan yang paling pas', () => {
    expect(ukuranDariByte(1024)).toEqual({ nilai: 1, satuan: TipeUkuran.KB });
    expect(ukuranDariByte(2 * 1024 ** 2)).toEqual({
      nilai: 2,
      satuan: TipeUkuran.MB,
    });
    expect(ukuranDariByte(2 * 1024 ** 3)).toEqual({
      nilai: 2,
      satuan: TipeUkuran.GB,
    });
  });

  test('membulatkan ukuran desimal', () => {
    expect(ukuranDariByte(28409373)).toEqual({
      nilai: 27.09,
      satuan: TipeUkuran.MB,
    });
  });

  test('menolak byte nol, negatif, dan bukan angka', () => {
    expect(ukuranDariByte(0)).toBeUndefined();
    expect(ukuranDariByte(-1)).toBeUndefined();
    expect(ukuranDariByte(Number.NaN)).toBeUndefined();
    expect(ukuranDariByte(Number.POSITIVE_INFINITY)).toBeUndefined();
  });
});

describe('byteDariUkuran', () => {
  test('mengubah satuan kembali ke byte', () => {
    expect(byteDariUkuran(12, TipeUkuran.KB)).toBe(12 * 1024);
    expect(byteDariUkuran(12, TipeUkuran.MB)).toBe(12 * 1024 ** 2);
    expect(byteDariUkuran(12, TipeUkuran.GB)).toBe(12 * 1024 ** 3);
  });

  test('menolak nilai tidak valid', () => {
    expect(byteDariUkuran(0, TipeUkuran.MB)).toBeNull();
    expect(byteDariUkuran(Number.NaN, TipeUkuran.MB)).toBeNull();
  });
});

describe('formatUkuran', () => {
  test('memakai koma desimal dan satuan', () => {
    expect(formatUkuran(28409373)).toBe('27,09 MB');
    expect(formatUkuranDariNilai(12, TipeUkuran.MB)).toBe('12 MB');
    expect(formatUkuranDariNilai(12.5, TipeUkuran.KB)).toBe('12,5 KB');
  });

  test('menampilkan teks ketika ukuran tidak valid', () => {
    expect(formatUkuran(0)).toBe('Ukuran tidak diketahui');
    expect(formatUkuranDariNilai(-1, TipeUkuran.MB)).toBe(
      'Ukuran tidak diketahui'
    );
  });
});

describe('ukuranDariUrl', () => {
  test('memakai content-length dari HEAD', async () => {
    fetchMock.mockResolvedValueOnce(
      responsMock({
        'content-length': '28409373',
        'content-type': 'application/octet-stream',
      })
    );

    await expect(ukuranDariUrl('https://example.com/app.apk')).resolves.toBe(
      28409373
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const panggilan = fetchMock.mock.calls[0];
    expect(panggilan[0]).toBe('https://example.com/app.apk');
    expect(panggilan[1]).toMatchObject({ method: 'HEAD' });
  });

  test('memakai API GitHub ketika HEAD mengembalikan halaman HTML', async () => {
    fetchMock
      .mockResolvedValueOnce(
        responsMock({
          'content-length': '999',
          'content-type': 'text/html; charset=utf-8',
        })
      )
      .mockResolvedValueOnce(
        responsMock({}, async () => ({
          assets: [asetGitHub('MusicFree-v1.0.1-arm64-v8a.apk', 28409373)],
        }))
      );

    await expect(
      ukuranDariUrl(
        'https://github.com/maotoumao/MusicFree/releases/tag/v1.0.1'
      )
    ).resolves.toBe(28409373);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  test('memilih aset sesuai nama pada URL unduhan', async () => {
    fetchMock
      .mockResolvedValueOnce(
        responsMock({ 'content-type': 'application/octet-stream' })
      )
      .mockResolvedValueOnce(
        responsMock({}, async () => ({
          assets: [
            asetGitHub('aplikasi-lain.apk', 1000),
            asetGitHub('app.apk', 28409373),
          ],
        }))
      );

    await expect(
      ukuranDariUrl(
        'https://github.com/bsmcoc1/aplikasi-satu/releases/download/v1/app.apk'
      )
    ).resolves.toBe(28409373);
  });

  test('menolak halaman tag dengan lebih dari satu aset APK', async () => {
    fetchMock
      .mockResolvedValueOnce(responsMock({ 'content-type': 'text/html' }))
      .mockResolvedValueOnce(
        responsMock({}, async () => ({
          assets: [
            asetGitHub('app-arm64.apk', 1000),
            asetGitHub('app-x86.apk', 2000),
          ],
        }))
      );

    await expect(
      ukuranDariUrl('https://github.com/owner/repo/releases/tag/v1')
    ).resolves.toBeNull();
  });

  test('menolak respons API GitHub yang tidak sukses', async () => {
    fetchMock
      .mockResolvedValueOnce(responsMock({ 'content-type': 'text/html' }))
      .mockResolvedValueOnce({ ok: false, headers: responsMock({}).headers });

    await expect(
      ukuranDariUrl('https://github.com/owner/repo/releases/tag/v1')
    ).resolves.toBeNull();
  });

  test('menolak tautan non-GitHub tanpa content-length', async () => {
    fetchMock.mockResolvedValueOnce(
      responsMock({ 'content-type': 'application/octet-stream' })
    );

    await expect(
      ukuranDariUrl('https://contoh.com/app.apk')
    ).resolves.toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
