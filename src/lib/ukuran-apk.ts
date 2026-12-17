import { TipeUkuran } from '@/dummy/apk-dummy';

const BAZAR_KB = 1024;
const BAZAR_MB = 1024 ** 2;
const BAZAR_GB = 1024 ** 3;

export type UkuranByte = {
  nilai: number;
  satuan: TipeUkuran;
};

type RuteGithub = {
  pemilik: string;
  repositori: string;
  tag: string;
  namaAset: string | undefined;
};

export function ukuranDariByte(byte: number): UkuranByte | undefined {
  if (!Number.isFinite(byte) || byte <= 0) {
    return undefined;
  }
  if (byte >= BAZAR_GB) {
    return {
      nilai: bulatkanDuaDesimal(byte / BAZAR_GB),
      satuan: TipeUkuran.GB,
    };
  }
  if (byte >= BAZAR_MB) {
    return {
      nilai: bulatkanDuaDesimal(byte / BAZAR_MB),
      satuan: TipeUkuran.MB,
    };
  }
  return { nilai: Math.round(byte / BAZAR_KB), satuan: TipeUkuran.KB };
}

export function byteDariUkuran(
  nilai: number,
  satuan: TipeUkuran
): number | null {
  if (!Number.isFinite(nilai) || nilai <= 0) {
    return null;
  }
  switch (satuan) {
    case TipeUkuran.KB:
      return nilai * BAZAR_KB;
    case TipeUkuran.MB:
      return nilai * BAZAR_MB;
    case TipeUkuran.GB:
      return nilai * BAZAR_GB;
    default:
      return null;
  }
}

export function formatUkuranDariNilai(
  nilai: number,
  satuan: TipeUkuran
): string {
  if (!Number.isFinite(nilai) || nilai <= 0) {
    return 'Ukuran tidak diketahui';
  }
  const tampilan = Number.isInteger(nilai)
    ? nilai.toString()
    : nilai.toString().replace('.', ',');
  return `${tampilan} ${satuan}`;
}

export function formatUkuran(byte: number): string {
  const hasil = ukuranDariByte(byte);
  if (hasil === undefined) {
    return 'Ukuran tidak diketahui';
  }
  return formatUkuranDariNilai(hasil.nilai, hasil.satuan);
}

export async function ukuranDariUrl(alamat: string): Promise<number | null> {
  const dariHeader = await ukuranDariHead(alamat);
  if (dariHeader !== null) {
    return dariHeader;
  }
  const rute = parsingRuteGithub(alamat);
  if (rute === undefined) {
    return null;
  }
  return ukuranDariApiGithub(rute);
}

function bulatkanDuaDesimal(nilai: number): number {
  return Math.round(nilai * 100) / 100;
}

function ambilPanjangHeader(nilai: string | null): number | null {
  if (nilai === null) {
    return null;
  }
  const byte = Number(nilai);
  return Number.isFinite(byte) && byte > 0 ? byte : null;
}

async function ukuranDariHead(alamat: string): Promise<number | null> {
  try {
    const respons = await fetch(alamat, {
      method: 'HEAD',
      headers: { Accept: '*/*' },
    });
    if (!respons.ok) {
      return null;
    }
    const jenisBahasa = respons.headers.get('content-type') ?? '';
    if (jenisBahasa.includes('text/html')) {
      return null;
    }
    return ambilPanjangHeader(respons.headers.get('content-length'));
  } catch {
    return null;
  }
}

export function parsingRuteGithub(alamat: string): RuteGithub | undefined {
  try {
    const url = new URL(alamat);
    const host = url.hostname.toLowerCase();
    if (host !== 'github.com' && host !== 'www.github.com') {
      return undefined;
    }
    const segmen = url.pathname.split('/').filter((item) => item.length > 0);
    if (segmen.length < 4 || segmen[2] !== 'releases') {
      return undefined;
    }
    if (segmen[3] === 'download' && segmen.length >= 6) {
      return {
        pemilik: decodeURIComponent(segmen[0]),
        repositori: decodeURIComponent(segmen[1]),
        tag: decodeURIComponent(segmen[4]),
        namaAset: decodeURIComponent(segmen[5]),
      };
    }
    if (segmen[3] === 'tag' && segmen.length === 5) {
      return {
        pemilik: decodeURIComponent(segmen[0]),
        repositori: decodeURIComponent(segmen[1]),
        tag: decodeURIComponent(segmen[4]),
        namaAset: undefined,
      };
    }
    return undefined;
  } catch {
    return undefined;
  }
}

async function ukuranDariApiGithub(rute: RuteGithub): Promise<number | null> {
  const alamatApi = `https://api.github.com/repos/${encodeURIComponent(
    rute.pemilik
  )}/${encodeURIComponent(rute.repositori)}/releases/tags/${encodeURIComponent(
    rute.tag
  )}`;
  try {
    const respons = await fetch(alamatApi, {
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'toko-apk',
      },
    });
    if (!respons.ok) {
      return null;
    }
    const data: unknown = await respons.json();
    if (!adalahObjekRekam(data) || !Array.isArray(data.assets)) {
      return null;
    }
    const daftarAset: unknown[] = Array.isArray(data.assets) ? data.assets : [];
    const kandidat = daftarAset.filter(adalahAsetGitHub);
    const pilihan =
      rute.namaAset === undefined
        ? kandidat.length === 1
          ? kandidat[0]
          : undefined
        : kandidat.find((item) => item.name === rute.namaAset);
    return pilihan?.size ?? null;
  } catch {
    return null;
  }
}

interface AsetGitHub {
  name: string;
  size: number;
}

function adalahAsetGitHub(nilai: unknown): nilai is AsetGitHub {
  if (typeof nilai !== 'object' || nilai === null) {
    return false;
  }
  const nama: unknown = Reflect.get(nilai, 'name');
  const ukuran: unknown = Reflect.get(nilai, 'size');
  return (
    typeof nama === 'string' &&
    nama.toLowerCase().endsWith('.apk') &&
    typeof ukuran === 'number' &&
    Number.isFinite(ukuran) &&
    ukuran > 0
  );
}

function adalahObjekRekam(nilai: unknown): nilai is Record<string, unknown> {
  return typeof nilai === 'object' && nilai !== null;
}
