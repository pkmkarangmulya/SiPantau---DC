import {
  AgeGroup,
  DbdCase,
  KabupatenKota,
  Kecamatan,
  Kelurahan,
  OutcomeStatus,
  Puskesmas,
  RegionalRecapRow,
} from '../types/dbd';

export function calculateAgeYears(
  birthDateStr: string,
  referenceDateStr?: string
): number | null {
  if (!birthDateStr) return null;
  const dob = new Date(birthDateStr + 'T00:00:00');
  if (Number.isNaN(dob.getTime())) return null;
  const ref = referenceDateStr
    ? new Date(referenceDateStr + 'T00:00:00')
    : new Date();
  if (Number.isNaN(ref.getTime())) return null;
  if (dob.getTime() > ref.getTime()) return 0;

  let age = ref.getFullYear() - dob.getFullYear();
  const monthDiff = ref.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && ref.getDate() < dob.getDate())) {
    age -= 1;
  }
  return Math.max(0, age);
}

export function getAgeGroup(ageYears: number): AgeGroup {
  if (ageYears < 1) return '< 1 Tahun';
  if (ageYears <= 4) return '1 - 4 Tahun';
  if (ageYears <= 14) return '5 - 14 Tahun';
  if (ageYears <= 44) return '15 - 44 Tahun';
  return '> 44 Tahun';
}

export function getEpiWeek(dateString: string): number {
  const date = new Date(dateString + 'T00:00:00');
  if (Number.isNaN(date.getTime())) return 1;
  const startOfYear = new Date(date.getFullYear(), 0, 1);
  const dayOfYear = Math.floor((date.getTime() - startOfYear.getTime()) / 86400000) + 1;
  const week = Math.ceil((dayOfYear + startOfYear.getDay()) / 7);
  return Math.max(1, Math.min(53, week));
}

export function calculateAbj(rumahDiperiksa: number, rumahPositifJentik: number): number {
  if (!rumahDiperiksa || rumahDiperiksa <= 0) return 0;
  const bebas = Math.max(0, rumahDiperiksa - rumahPositifJentik);
  return Number(((bebas / rumahDiperiksa) * 100).toFixed(1));
}

export function formatDateId(dateStr?: string): string {
  if (!dateStr) return '-';
  const d = new Date(dateStr + (dateStr.includes('T') ? '' : 'T00:00:00'));
  if (Number.isNaN(d.getTime())) return dateStr;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function formatNumberId(num: number): string {
  return new Intl.NumberFormat('id-ID').format(num);
}

export function formatDecimalId(num: number, decimals = 1): string {
  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(num);
}

export function generateRegisterNo(existingCount: number, tahun: number): string {
  const seq = String(existingCount + 1).padStart(4, '0');
  return `DBD-${tahun}-${seq}`;
}

export const BULAN_OPTIONS = [
  { value: 0, label: 'Semua Bulan' },
  { value: 1, label: 'Januari' },
  { value: 2, label: 'Februari' },
  { value: 3, label: 'Maret' },
  { value: 4, label: 'April' },
  { value: 5, label: 'Mei' },
  { value: 6, label: 'Juni' },
  { value: 7, label: 'Juli' },
  { value: 8, label: 'Agustus' },
  { value: 9, label: 'September' },
  { value: 10, label: 'Oktober' },
  { value: 11, label: 'November' },
  { value: 12, label: 'Desember' },
];

export function computeRegionalRecap(
  cases: DbdCase[],
  groupBy: 'kabupaten' | 'kecamatan' | 'puskesmas' | 'kelurahan',
  kecamatanList: Kecamatan[],
  puskesmasList: Puskesmas[],
  kelurahanList: Kelurahan[],
  kabupatenKotaList: KabupatenKota[] = []
): RegionalRecapRow[] {
  const kabupatenMap = new Map(kabupatenKotaList.map((k) => [k.id, k]));
  const kecamatanMap = new Map(kecamatanList.map((k) => [k.id, k]));
  const puskesmasMap = new Map(puskesmasList.map((p) => [p.id, p]));

  type RegionSeed = {
    id: string;
    code: string;
    name: string;
    parentName: string;
    population: number;
  };

  let regions: RegionSeed[] = [];

  if (groupBy === 'kabupaten') {
    regions = kabupatenKotaList.map((kab) => ({
      id: kab.id,
      code: kab.code,
      name: kab.name,
      parentName: 'Provinsi Jawa Barat',
      population: kab.population,
    }));
  } else if (groupBy === 'kecamatan') {
    regions = kecamatanList.map((k) => {
      const kab = kabupatenMap.get(k.kabupatenKotaId);
      return {
        id: k.id,
        code: k.code,
        name: k.name,
        parentName: kab ? kab.name : 'Provinsi Jawa Barat',
        population: k.population,
      };
    });
  } else if (groupBy === 'puskesmas') {
    regions = puskesmasList.map((p) => {
      const kec = kecamatanMap.get(p.kecamatanId);
      const kab = kabupatenMap.get(p.kabupatenKotaId);
      const pop = kelurahanList
        .filter((kel) => kel.puskesmasId === p.id)
        .reduce((acc, cur) => acc + cur.population, 0);
      return {
        id: p.id,
        code: p.code,
        name: p.name,
        parentName: kec
          ? `Kec. ${kec.name}${kab ? ` · ${kab.name}` : ''}`
          : kab?.name ?? '-',
        population: pop || kec?.population || 0,
      };
    });
  } else {
    regions = kelurahanList.map((kel) => {
      const kec = kecamatanMap.get(kel.kecamatanId);
      const kab = kabupatenMap.get(kel.kabupatenKotaId);
      const pkm = puskesmasMap.get(kel.puskesmasId);
      const prefix = kel.jenis === 'Desa' ? 'Desa ' : 'Kel. ';
      return {
        id: kel.id,
        code: kel.code,
        name: `${prefix}${kel.name}`,
        parentName: kec
          ? `Kec. ${kec.name}${kab ? ` · ${kab.name}` : ''}`
          : pkm?.name ?? '-',
        population: kel.population,
      };
    });
  }

  return regions
    .map((reg) => {
      const matched = cases.filter((c) => {
        if (groupBy === 'kabupaten') return c.kabupatenKotaId === reg.id;
        if (groupBy === 'kecamatan') return c.kecamatanId === reg.id;
        if (groupBy === 'puskesmas') return c.puskesmasId === reg.id;
        return c.kelurahanId === reg.id;
      });

      const totalKasus = matched.length;
      const ddCount = matched.filter((c) => c.diagnosis === 'DD').length;
      const dbdCount = matched.filter((c) => c.diagnosis === 'DBD').length;
      const ssdCount = matched.filter((c) => c.diagnosis === 'SSD').length;
      const suspekCount = matched.filter((c) => c.diagnosis === 'Suspek').length;

      const dirawatCount = matched.filter((c) => c.statusAkhir === 'Dirawat').length;
      const sembuhCount = matched.filter((c) => c.statusAkhir === 'Sembuh').length;
      const meninggalCount = matched.filter((c) => c.statusAkhir === 'Meninggal').length;

      const irPer100k =
        reg.population > 0 ? Number(((totalKasus / reg.population) * 100000).toFixed(2)) : 0;
      const cfrPercent =
        totalKasus > 0 ? Number(((meninggalCount / totalKasus) * 100).toFixed(2)) : 0;

      const peDoneCases = matched.filter((c) => c.pe.statusPe === 'Sudah PE');
      const peDoneCount = peDoneCases.length;
      const pePercent =
        totalKasus > 0 ? Number(((peDoneCount / totalKasus) * 100).toFixed(1)) : 0;

      const abjCases = peDoneCases.filter((c) => c.pe.rumahDiperiksa > 0);
      const avgAbj =
        abjCases.length > 0
          ? Number(
              (
                abjCases.reduce((sum, c) => sum + c.pe.abj, 0) / abjCases.length
              ).toFixed(1)
            )
          : 0;

      const foggingCount = matched.filter((c) =>
        c.pe.tindakLanjut.includes('Fogging Fokus')
      ).length;

      const verifiedCount = matched.filter(
        (c) => c.verificationStatus === 'Terverifikasi'
      ).length;
      const pendingCount = matched.filter(
        (c) => c.verificationStatus === 'Menunggu Verifikasi'
      ).length;
      const revisionCount = matched.filter(
        (c) => c.verificationStatus === 'Perlu Revisi'
      ).length;

      let alertLevel: RegionalRecapRow['alertLevel'] = 'Normal';
      if (meninggalCount > 0 || irPer100k >= 49) {
        alertLevel = 'Prioritas Tinggi';
      } else if (irPer100k >= 25 || (abjCases.length > 0 && avgAbj < 95) || ssdCount > 0) {
        alertLevel = 'Waspada';
      }

      return {
        regionId: reg.id,
        regionCode: reg.code,
        regionName: reg.name,
        parentName: reg.parentName,
        population: reg.population,
        totalKasus,
        ddCount,
        dbdCount,
        ssdCount,
        suspekCount,
        dirawatCount,
        sembuhCount,
        meninggalCount,
        irPer100k,
        cfrPercent,
        peDoneCount,
        pePercent,
        avgAbj,
        foggingCount,
        verifiedCount,
        pendingCount,
        revisionCount,
        alertLevel,
      };
    })
    .sort((a, b) => b.totalKasus - a.totalKasus || b.irPer100k - a.irPer100k);
}

export function getOutcomeColor(status: OutcomeStatus): string {
  switch (status) {
    case 'Sembuh':
      return 'text-emerald-700';
    case 'Dirawat':
      return 'text-amber-700';
    case 'Meninggal':
      return 'text-red-700';
  }
}
