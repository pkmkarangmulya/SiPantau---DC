import * as XLSX from 'xlsx';
import {
  DbdCase,
  KabupatenKota,
  Kecamatan,
  Kelurahan,
  Puskesmas,
  RegionalRecapRow,
} from '../types/dbd';
import { getAgeGroup } from './epidemiology';

export interface ExcelExportOptions {
  filename?: string;
  reportTitle?: string;
  includeRecapKabupaten?: boolean;
  includeRecapKecamatan?: boolean;
  includeRecapPuskesmas?: boolean;
  includeRecapKelurahan?: boolean;
  includeCaseDetails?: boolean;
  includePeVector?: boolean;
  includeLaporanBulananGolonganUmur?: boolean;
  periodLabel: string;
  scopeLabel: string;
  exportedBy: string;
}

function autoFitColumns(rows: Record<string, unknown>[]): { wch: number }[] {
  if (rows.length === 0) return [];
  const keys = Object.keys(rows[0]);
  return keys.map((key) => {
    let maxLen = key.length;
    for (const row of rows) {
      const val = row[key];
      const len = val === null || val === undefined ? 0 : String(val).length;
      if (len > maxLen) maxLen = len;
    }
    return { wch: Math.min(48, Math.max(12, maxLen + 3)) };
  });
}

function mapRecapRows(
  rows: RegionalRecapRow[],
  regionColumnLabel: string
): Record<string, string | number>[] {
  const mapped: Record<string, string | number>[] = rows.map((r, idx) => ({
    No: idx + 1,
    Kode_Wilayah: r.regionCode,
    [regionColumnLabel]: r.regionName,
    Induk_Wilayah: r.parentName,
    Jumlah_Penduduk: r.population,
    Total_Kasus: r.totalKasus,
    Kasus_DD: r.ddCount,
    Kasus_DBD: r.dbdCount,
    Kasus_SSD: r.ssdCount,
    Suspek: r.suspekCount,
    Dirawat: r.dirawatCount,
    Sembuh: r.sembuhCount,
    Meninggal: r.meninggalCount,
    'IR_per_100rb': r.irPer100k,
    'CFR_(%)': r.cfrPercent,
    PE_Selesai: r.peDoneCount,
    'Cakupan_PE_(%)': r.pePercent,
    'Rata_ABJ_(%)': r.avgAbj,
    Fogging_Fokus: r.foggingCount,
    Terverifikasi: r.verifiedCount,
    Status_Kewaspadaan: r.alertLevel,
  }));

  const totalPop = rows.reduce((s, r) => s + r.population, 0);
  const totalKasus = rows.reduce((s, r) => s + r.totalKasus, 0);
  const totalDd = rows.reduce((s, r) => s + r.ddCount, 0);
  const totalDbd = rows.reduce((s, r) => s + r.dbdCount, 0);
  const totalSsd = rows.reduce((s, r) => s + r.ssdCount, 0);
  const totalSuspek = rows.reduce((s, r) => s + r.suspekCount, 0);
  const totalDirawat = rows.reduce((s, r) => s + r.dirawatCount, 0);
  const totalSembuh = rows.reduce((s, r) => s + r.sembuhCount, 0);
  const totalMeninggal = rows.reduce((s, r) => s + r.meninggalCount, 0);
  const totalPe = rows.reduce((s, r) => s + r.peDoneCount, 0);
  const totalFogging = rows.reduce((s, r) => s + r.foggingCount, 0);
  const totalVerified = rows.reduce((s, r) => s + r.verifiedCount, 0);

  const abjRows = rows.filter((r) => r.peDoneCount > 0);
  const avgAbj =
    abjRows.length > 0
      ? Number((abjRows.reduce((s, r) => s + r.avgAbj, 0) / abjRows.length).toFixed(1))
      : 0;

  mapped.push({
    No: '',
    Kode_Wilayah: 'TOTAL',
    [regionColumnLabel]: 'TOTAL KESELURUHAN',
    Induk_Wilayah: '-',
    Jumlah_Penduduk: totalPop,
    Total_Kasus: totalKasus,
    Kasus_DD: totalDd,
    Kasus_DBD: totalDbd,
    Kasus_SSD: totalSsd,
    Suspek: totalSuspek,
    Dirawat: totalDirawat,
    Sembuh: totalSembuh,
    Meninggal: totalMeninggal,
    'IR_per_100rb': totalPop > 0 ? Number(((totalKasus / totalPop) * 100000).toFixed(2)) : 0,
    'CFR_(%)': totalKasus > 0 ? Number(((totalMeninggal / totalKasus) * 100).toFixed(2)) : 0,
    PE_Selesai: totalPe,
    'Cakupan_PE_(%)': totalKasus > 0 ? Number(((totalPe / totalKasus) * 100).toFixed(1)) : 0,
    'Rata_ABJ_(%)': avgAbj,
    Fogging_Fokus: totalFogging,
    Terverifikasi: totalVerified,
    Status_Kewaspadaan: '-',
  });

  return mapped;
}

export function exportDbdWorkbook(
  params: {
    cases: DbdCase[];
    recapKabupaten?: RegionalRecapRow[];
    recapKecamatan: RegionalRecapRow[];
    recapPuskesmas: RegionalRecapRow[];
    recapKelurahan: RegionalRecapRow[];
    kabupatenKotaList?: KabupatenKota[];
    kecamatanList: Kecamatan[];
    puskesmasList: Puskesmas[];
    kelurahanList: Kelurahan[];
  },
  options: ExcelExportOptions
): void {
  const {
    cases,
    recapKabupaten = [],
    recapKecamatan,
    recapPuskesmas,
    recapKelurahan,
    kabupatenKotaList = [],
    kecamatanList,
    puskesmasList,
    kelurahanList,
  } = params;

  const kabMap = new Map(kabupatenKotaList.map((k) => [k.id, k.name]));
  const kecMap = new Map(kecamatanList.map((k) => [k.id, k.name]));
  const pkmMap = new Map(puskesmasList.map((p) => [p.id, p.name]));
  const kelMap = new Map(kelurahanList.map((k) => [k.id, k]));

  const wb = XLSX.utils.book_new();

  // Metadata / Cover summary sheet
  const infoRows = [
    {
      Keterangan: 'Judul Laporan',
      Nilai:
        options.reportTitle?.trim() ||
        'Laporan Program Pengendalian Demam Berdarah Dengue (DBD)',
    },
    { Keterangan: 'Sistem', Nilai: 'SIPANTAU-DCM — Provinsi Jawa Barat' },
    { Keterangan: 'Provinsi', Nilai: 'Provinsi Jawa Barat' },
    { Keterangan: 'Cakupan Wilayah', Nilai: options.scopeLabel },
    { Keterangan: 'Periode Laporan', Nilai: options.periodLabel },
    { Keterangan: 'Diekspor Oleh', Nilai: options.exportedBy },
    {
      Keterangan: 'Tanggal Ekspor',
      Nilai: new Intl.DateTimeFormat('id-ID', {
        dateStyle: 'full',
        timeStyle: 'short',
      }).format(new Date()),
    },
    { Keterangan: 'Jumlah Baris Kasus', Nilai: cases.length },
  ];
  const infoSheet = XLSX.utils.json_to_sheet(infoRows);
  infoSheet['!cols'] = [{ wch: 24 }, { wch: 64 }];
  XLSX.utils.book_append_sheet(wb, infoSheet, 'Info_Laporan');

  if (options.includeLaporanBulananGolonganUmur) {
    const totals = {
      g1: { l: { p: 0, m: 0 }, p: { p: 0, m: 0 } },
      g2: { l: { p: 0, m: 0 }, p: { p: 0, m: 0 } },
      g3: { l: { p: 0, m: 0 }, p: { p: 0, m: 0 } },
      g4: { l: { p: 0, m: 0 }, p: { p: 0, m: 0 } },
      g5: { l: { p: 0, m: 0 }, p: { p: 0, m: 0 } },
      tot: { l: { p: 0, m: 0 }, p: { p: 0, m: 0 } },
    };

    const bulananRows: Record<string, string | number>[] = cases.map((c, idx) => {
      const kelObj = kelMap.get(c.kelurahanId);
      const alamat = `${c.alamat}${kelObj ? `, ${kelObj.jenis === 'Desa' ? 'Desa' : 'Kel.'} ${kelObj.name}` : ''}, Kec. ${kecMap.get(c.kecamatanId) ?? '-'}`;
      const isMale = c.jenisKelamin === 'L';
      const mVal = c.statusAkhir === 'Meninggal' ? 1 : 0;
      const pVal = 1;

      let groupIdx = 0;
      if (c.umur < 1) groupIdx = 0;
      else if (c.umur <= 4) groupIdx = 1;
      else if (c.umur <= 14) groupIdx = 2;
      else if (c.umur <= 44) groupIdx = 3;
      else groupIdx = 4;

      const targetGroup = [totals.g1, totals.g2, totals.g3, totals.g4, totals.g5][groupIdx];
      if (isMale) {
        targetGroup.l.p += pVal;
        targetGroup.l.m += mVal;
        totals.tot.l.p += pVal;
        totals.tot.l.m += mVal;
      } else {
        targetGroup.p.p += pVal;
        targetGroup.p.m += mVal;
        totals.tot.p.p += pVal;
        totals.tot.p.m += mVal;
      }

      const cell = (g: number, gender: 'L' | 'P', kind: 'P' | 'M'): number | '' => {
        if (groupIdx !== g || c.jenisKelamin !== gender) return '';
        return kind === 'P' ? pVal : mVal;
      };

      return {
        No: idx + 1,
        Nama_Pasien: c.namaPasien,
        Alamat: alamat,
        '<1th_L_P': cell(0, 'L', 'P'),
        '<1th_L_M': cell(0, 'L', 'M'),
        '<1th_P_P': cell(0, 'P', 'P'),
        '<1th_P_M': cell(0, 'P', 'M'),
        '1-4th_L_P': cell(1, 'L', 'P'),
        '1-4th_L_M': cell(1, 'L', 'M'),
        '1-4th_P_P': cell(1, 'P', 'P'),
        '1-4th_P_M': cell(1, 'P', 'M'),
        '5-14th_L_P': cell(2, 'L', 'P'),
        '5-14th_L_M': cell(2, 'L', 'M'),
        '5-14th_P_P': cell(2, 'P', 'P'),
        '5-14th_P_M': cell(2, 'P', 'M'),
        '15-44th_L_P': cell(3, 'L', 'P'),
        '15-44th_L_M': cell(3, 'L', 'M'),
        '15-44th_P_P': cell(3, 'P', 'P'),
        '15-44th_P_M': cell(3, 'P', 'M'),
        '>44th_L_P': cell(4, 'L', 'P'),
        '>44th_L_M': cell(4, 'L', 'M'),
        '>44th_P_P': cell(4, 'P', 'P'),
        '>44th_P_M': cell(4, 'P', 'M'),
        Total_L_P: isMale ? pVal : '',
        Total_L_M: isMale ? mVal : '',
        Total_P_P: !isMale ? pVal : '',
        Total_P_M: !isMale ? mVal : '',
      };
    });

    bulananRows.push({
      No: '',
      Nama_Pasien: 'JUMLAH KESELURUHAN',
      Alamat: '',
      '<1th_L_P': totals.g1.l.p,
      '<1th_L_M': totals.g1.l.m,
      '<1th_P_P': totals.g1.p.p,
      '<1th_P_M': totals.g1.p.m,
      '1-4th_L_P': totals.g2.l.p,
      '1-4th_L_M': totals.g2.l.m,
      '1-4th_P_P': totals.g2.p.p,
      '1-4th_P_M': totals.g2.p.m,
      '5-14th_L_P': totals.g3.l.p,
      '5-14th_L_M': totals.g3.l.m,
      '5-14th_P_P': totals.g3.p.p,
      '5-14th_P_M': totals.g3.p.m,
      '15-44th_L_P': totals.g4.l.p,
      '15-44th_L_M': totals.g4.l.m,
      '15-44th_P_P': totals.g4.p.p,
      '15-44th_P_M': totals.g4.p.m,
      '>44th_L_P': totals.g5.l.p,
      '>44th_L_M': totals.g5.l.m,
      '>44th_P_P': totals.g5.p.p,
      '>44th_P_M': totals.g5.p.m,
      Total_L_P: totals.tot.l.p,
      Total_L_M: totals.tot.l.m,
      Total_P_P: totals.tot.p.p,
      Total_P_M: totals.tot.p.m,
    });

    const wsBulanan = XLSX.utils.json_to_sheet(bulananRows);
    wsBulanan['!cols'] = autoFitColumns(bulananRows);
    XLSX.utils.book_append_sheet(wb, wsBulanan, 'Laporan_Bulanan_Umur');
  }

  if (options.includeRecapKabupaten && recapKabupaten.length > 0) {
    const rows = mapRecapRows(recapKabupaten, 'Nama_Kabupaten_Kota');
    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = autoFitColumns(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'Rekap_Kabupaten_Kota');
  }

  if (options.includeRecapKecamatan && recapKecamatan.length > 0) {
    const rows = mapRecapRows(recapKecamatan, 'Nama_Kecamatan');
    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = autoFitColumns(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'Rekap_Kecamatan');
  }

  if (options.includeRecapPuskesmas && recapPuskesmas.length > 0) {
    const rows = mapRecapRows(recapPuskesmas, 'Nama_Puskesmas');
    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = autoFitColumns(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'Rekap_Puskesmas');
  }

  if (options.includeRecapKelurahan && recapKelurahan.length > 0) {
    const rows = mapRecapRows(recapKelurahan, 'Nama_Desa_Kelurahan');
    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = autoFitColumns(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'Rekap_Desa_Kelurahan');
  }

  if (options.includeCaseDetails) {
    const caseRows = cases.map((c, idx) => ({
      No: idx + 1,
      No_Register: c.noRegister,
      NIK: c.nik,
      Nama_Pasien: c.namaPasien,
      Tanggal_Lahir: c.tanggalLahir ?? '-',
      Umur_Thn: c.umur,
      Kelompok_Usia: c.kelompokUsia ?? getAgeGroup(c.umur),
      JK: c.jenisKelamin,
      Alamat: c.alamat,
      RT_RW: c.rtRw,
      Desa_Kelurahan: kelMap.get(c.kelurahanId)?.name ?? '-',
      Kecamatan: kecMap.get(c.kecamatanId) ?? '-',
      Kabupaten_Kota: kabMap.get(c.kabupatenKotaId) ?? '-',
      Provinsi: 'Jawa Barat',
      Puskesmas_Pelapor: pkmMap.get(c.puskesmasId) ?? '-',
      Faskes_Perawat: c.faskesPerawat,
      Tanggal_Sakit: c.tanggalSakit,
      Tanggal_Masuk_Faskes: c.tanggalMasukFaskes,
      Tanggal_Lapor: c.tanggalLapor,
      Minggu_Epi: `M-${c.mingguEpidemiologi}`,
      Diagnosis: c.diagnosis,
      Trombosit_per_uL: c.lab.trombosit,
      'Hematokrit_(%)': c.lab.hematokrit,
      NS1: c.lab.ns1,
      IgG_IgM: c.lab.igmIgg,
      Status_Akhir: c.statusAkhir,
      Status_PE: c.pe.statusPe,
      Tanggal_PE: c.pe.tanggalPe ?? '-',
      Rumah_Diperiksa: c.pe.rumahDiperiksa,
      Rumah_Positif_Jentik: c.pe.rumahPositifJentik,
      'ABJ_(%)': c.pe.abj,
      Tindak_Lanjut: c.pe.tindakLanjut.join(', ') || '-',
      Status_Verifikasi: c.verificationStatus,
      Flag_KLB: c.isKlbFlag ? 'Ya' : 'Tidak',
      Petugas_Pelapor: c.reportedByName,
      Catatan: c.catatan ?? '-',
    }));

    const ws = XLSX.utils.json_to_sheet(
      caseRows.length > 0
        ? caseRows
        : [{ Keterangan: 'Tidak ada data kasus pada filter yang dipilih' }]
    );
    ws['!cols'] = autoFitColumns(caseRows);
    XLSX.utils.book_append_sheet(wb, ws, 'Detail_Kasus_DBD');
  }

  if (options.includePeVector) {
    const peRows = cases.map((c, idx) => ({
      No: idx + 1,
      No_Register: c.noRegister,
      Nama_Pasien: c.namaPasien,
      Desa_Kelurahan: kelMap.get(c.kelurahanId)?.name ?? '-',
      Kecamatan: kecMap.get(c.kecamatanId) ?? '-',
      Kabupaten_Kota: kabMap.get(c.kabupatenKotaId) ?? '-',
      Puskesmas: pkmMap.get(c.puskesmasId) ?? '-',
      Tanggal_Lapor: c.tanggalLapor,
      Status_PE: c.pe.statusPe,
      Tanggal_PE: c.pe.tanggalPe ?? '-',
      Rumah_Diperiksa: c.pe.rumahDiperiksa,
      Rumah_Positif_Jentik: c.pe.rumahPositifJentik,
      'ABJ_(%)': c.pe.abj,
      PSN_3M_Plus: c.pe.tindakLanjut.includes('PSN 3M Plus') ? 'Ya' : 'Tidak',
      Larvasidasi: c.pe.tindakLanjut.includes('Larvasidasi') ? 'Ya' : 'Tidak',
      Fogging_Fokus: c.pe.tindakLanjut.includes('Fogging Fokus') ? 'Ya' : 'Tidak',
      Penyuluhan: c.pe.tindakLanjut.includes('Penyuluhan') ? 'Ya' : 'Tidak',
    }));
    const ws = XLSX.utils.json_to_sheet(
      peRows.length > 0
        ? peRows
        : [{ Keterangan: 'Tidak ada data PE pada filter yang dipilih' }]
    );
    ws['!cols'] = autoFitColumns(peRows);
    XLSX.utils.book_append_sheet(wb, ws, 'Monitoring_PE_Vektor');
  }

  const stamp = new Date().toISOString().slice(0, 10);
  const finalName = options.filename || `Laporan_DBD_${stamp}.xlsx`;
  XLSX.writeFile(wb, finalName);
}
