import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  DbdCase,
  KabupatenKota,
  Kecamatan,
  Kelurahan,
  Puskesmas,
  RegionalRecapRow,
} from '../types/dbd';
import { formatDateId, formatNumberId, getAgeGroup } from './epidemiology';

export type PdfPageOrientation = 'portrait' | 'landscape';

export interface PdfTitimangsa {
  lokasiDefault?: string; // Default: 'Garut'
  tanggalCetak?: Date;
  namaProgramer: string;
  nipProgramer: string;
  namaKepalaPuskesmas: string;
  nipKepalaPuskesmas: string;
  kepalaLabel?: string;
}

export interface PdfReportOptions {
  filename?: string;
  title: string;
  subtitle?: string;
  periodLabel: string;
  scopeLabel: string;
  unitAddress?: string;
  orientation?: PdfPageOrientation;
  includeRecapKabupaten?: boolean;
  includeRecapKecamatan?: boolean;
  includeRecapPuskesmas?: boolean;
  includeRecapKelurahan?: boolean;
  includeCaseDetails?: boolean;
  includePeVector?: boolean;
  includeLaporanBulananGolonganUmur?: boolean;
  titimangsa: PdfTitimangsa;
}

const BULAN_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function formatTitimangsaDate(date = new Date()): string {
  const day = date.getDate();
  const month = BULAN_ID[date.getMonth()];
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
}

type DocWithTable = jsPDF & {
  lastAutoTable?: {
    finalY: number;
  };
};

function getLastTableY(doc: jsPDF, fallbackY: number): number {
  const withTable = doc as DocWithTable;
  return withTable.lastAutoTable?.finalY ?? fallbackY;
}

function drawReportHeader(
  doc: jsPDF,
  options: PdfReportOptions
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  const maxWidth = pageWidth - margin * 2;

  // Kemenkes Green Top Banner Strip
  doc.setFillColor(0, 102, 71); // #006647
  doc.rect(margin, 10, maxWidth, 2.2, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12.5);
  doc.setTextColor(6, 51, 38);
  const titleText = (options.title || 'Laporan Program DBD').trim().toUpperCase();
  const titleLines = doc.splitTextToSize(titleText, maxWidth) as string[];
  let cursorY = 18.5;
  titleLines.forEach((line, idx) => {
    doc.text(line, margin, cursorY + idx * 5.2);
  });
  cursorY += titleLines.length * 5.2;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  const sub =
    options.subtitle ||
    'Sistem Informasi Pemantauan Program DBD, Chikungunya & Malaria (SIPANTAU-DCM)';
  const subLines = doc.splitTextToSize(sub, maxWidth) as string[];
  subLines.forEach((line, idx) => {
    doc.text(line, margin, cursorY + idx * 4.2);
  });
  cursorY += subLines.length * 4.2 + 1.8;

  doc.setFontSize(8.5);
  doc.setTextColor(30, 41, 59);
  doc.text(`Unit / Wilayah : ${options.scopeLabel}`, margin, cursorY);
  cursorY += 4.5;
  doc.text(`Periode Data   : ${options.periodLabel}`, margin, cursorY);
  cursorY += 4.5;

  if (options.unitAddress && options.unitAddress !== '-') {
    const addrLines = doc.splitTextToSize(
      `Alamat Unit    : ${options.unitAddress}`,
      maxWidth
    ) as string[];
    addrLines.forEach((line, idx) => {
      doc.text(line, margin, cursorY + idx * 4.2);
    });
    cursorY += addrLines.length * 4.2;
  }

  const lineY = cursorY + 1;
  doc.setDrawColor(16, 185, 129);
  doc.setLineWidth(0.4);
  doc.line(margin, lineY, pageWidth - margin, lineY);

  return lineY + 5;
}

function drawTitimangsa(
  doc: jsPDF,
  startY: number,
  titimangsa: PdfTitimangsa
): void {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const blockHeight = 46;

  let y = startY;
  if (y + blockHeight > pageHeight - 10) {
    doc.addPage();
    y = 18;
  }

  const lokasi = titimangsa.lokasiDefault?.trim() || 'Garut';
  const tanggalText = formatTitimangsaDate(titimangsa.tanggalCetak || new Date());

  const isPortrait = pageWidth < 230;
  const leftX = isPortrait ? margin + 4 : margin + 8;
  const rightX = Math.max(
    leftX + 74,
    pageWidth - margin - (isPortrait ? 64 : 72)
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);

  // Bagian Kiri Bawah Halaman Cetak
  doc.text('Mengetahui,', leftX, y);
  doc.text(titimangsa.kepalaLabel || 'Kepala Puskesmas', leftX, y + 5);

  // Bagian Kanan Bawah Halaman Cetak
  doc.text(`${lokasi}, ${tanggalText}`, rightX, y);
  doc.text('Programer DBD', rightX, y + 5);

  // Ruang Tanda Tangan
  const nameY = y + 26;
  const kepalaName =
    titimangsa.namaKepalaPuskesmas && titimangsa.namaKepalaPuskesmas !== '-'
      ? titimangsa.namaKepalaPuskesmas
      : '........................................';
  const kepalaNip =
    titimangsa.nipKepalaPuskesmas && titimangsa.nipKepalaPuskesmas !== '-'
      ? titimangsa.nipKepalaPuskesmas
      : '-';

  const progName =
    titimangsa.namaProgramer && titimangsa.namaProgramer !== '-'
      ? titimangsa.namaProgramer
      : '........................................';
  const progNip =
    titimangsa.nipProgramer && titimangsa.nipProgramer !== '-'
      ? titimangsa.nipProgramer
      : '-';

  doc.setFont('helvetica', 'bold');
  doc.text(kepalaName, leftX, nameY, { maxWidth: 70 });
  doc.text(progName, rightX, nameY, { maxWidth: 66 });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`NIP. ${kepalaNip}`, leftX, nameY + 4.8);
  doc.text(`NIP. ${progNip}`, rightX, nameY + 4.8);
}

function appendRecapSection(
  doc: jsPDF,
  startY: number,
  sectionTitle: string,
  regionColLabel: string,
  rows: RegionalRecapRow[]
): number {
  const margin = 14;
  const pageHeight = doc.internal.pageSize.getHeight();
  const isPortrait = doc.internal.pageSize.getWidth() < 230;
  let y = startY;

  if (y + 24 > pageHeight - 16) {
    doc.addPage();
    y = 16;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(6, 78, 59);
  doc.text(sectionTitle, margin, y);

  const totalPop = rows.reduce((s, r) => s + r.population, 0);
  const totalKasus = rows.reduce((s, r) => s + r.totalKasus, 0);
  const totalDd = rows.reduce((s, r) => s + r.ddCount, 0);
  const totalDbd = rows.reduce((s, r) => s + r.dbdCount, 0);
  const totalSsd = rows.reduce((s, r) => s + r.ssdCount, 0);
  const totalMeninggal = rows.reduce((s, r) => s + r.meninggalCount, 0);
  const totalPe = rows.reduce((s, r) => s + r.peDoneCount, 0);
  const abjRows = rows.filter((r) => r.peDoneCount > 0);
  const avgAbj =
    abjRows.length > 0
      ? Number((abjRows.reduce((s, r) => s + r.avgAbj, 0) / abjRows.length).toFixed(1))
      : 0;

  const body = rows.map((r, idx) => [
    String(idx + 1),
    r.regionName,
    formatNumberId(r.population),
    String(r.totalKasus),
    String(r.ddCount),
    String(r.dbdCount),
    String(r.ssdCount),
    String(r.meninggalCount),
    r.irPer100k.toFixed(2),
    `${r.cfrPercent.toFixed(1)}%`,
    `${r.pePercent.toFixed(0)}%`,
    r.peDoneCount > 0 ? `${r.avgAbj.toFixed(1)}%` : '-',
    r.alertLevel,
  ]);

  body.push([
    '',
    'TOTAL KESELURUHAN',
    formatNumberId(totalPop),
    String(totalKasus),
    String(totalDd),
    String(totalDbd),
    String(totalSsd),
    String(totalMeninggal),
    totalPop > 0 ? ((totalKasus / totalPop) * 100000).toFixed(2) : '0.00',
    totalKasus > 0 ? `${((totalMeninggal / totalKasus) * 100).toFixed(1)}%` : '0.0%',
    totalKasus > 0 ? `${((totalPe / totalKasus) * 100).toFixed(0)}%` : '0%',
    `${avgAbj.toFixed(1)}%`,
    '-',
  ]);

  autoTable(doc, {
    startY: y + 2.5,
    margin: { left: margin, right: margin },
    head: [
      [
        'No',
        regionColLabel,
        'Penduduk',
        'Kasus',
        'DD',
        'DBD',
        'SSD',
        'Mgl',
        'IR/100rb',
        'CFR',
        'PE%',
        'ABJ%',
        'Status',
      ],
    ],
    body,
    theme: 'grid',
    styles: {
      fontSize: isPortrait ? 6.2 : 7.5,
      cellPadding: isPortrait ? 1.2 : 1.8,
      textColor: [30, 41, 59],
    },
    headStyles: {
      fillColor: [0, 102, 71],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: isPortrait ? 6.5 : 9 },
      2: { halign: 'right' },
      3: { halign: 'right', fontStyle: 'bold' },
      4: { halign: 'right' },
      5: { halign: 'right' },
      6: { halign: 'right' },
      7: { halign: 'right' },
      8: { halign: 'right' },
      9: { halign: 'right' },
      10: { halign: 'right' },
      11: { halign: 'right' },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.row.index === body.length - 1) {
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.fillColor = [236, 253, 245];
      }
    },
  });

  return getLastTableY(doc, y + 20) + 7;
}

export function exportDbdPdfReport(
  params: {
    cases: DbdCase[];
    recapKabupaten?: RegionalRecapRow[];
    recapKecamatan?: RegionalRecapRow[];
    recapPuskesmas?: RegionalRecapRow[];
    recapKelurahan?: RegionalRecapRow[];
    kabupatenKotaList?: KabupatenKota[];
    kecamatanList: Kecamatan[];
    puskesmasList: Puskesmas[];
    kelurahanList: Kelurahan[];
  },
  options: PdfReportOptions
): void {
  const {
    cases,
    recapKabupaten = [],
    recapKecamatan = [],
    recapPuskesmas = [],
    recapKelurahan = [],
    kecamatanList,
    puskesmasList,
    kelurahanList,
  } = params;

  const kecMap = new Map(kecamatanList.map((k) => [k.id, k.name]));
  const pkmMap = new Map(puskesmasList.map((p) => [p.id, p.name]));
  const kelMap = new Map(kelurahanList.map((k) => [k.id, k]));

  const orientation: PdfPageOrientation = options.orientation || 'landscape';
  const doc = new jsPDF({
    orientation,
    unit: 'mm',
    format: 'a4',
  });
  const isPortrait = orientation === 'portrait';

  let currentY = drawReportHeader(doc, options);

  if (options.includeLaporanBulananGolonganUmur) {
    currentY = appendLaporanBulananGolonganUmurSection(
      doc,
      currentY,
      cases,
      options.periodLabel,
      options.scopeLabel,
      kelMap,
      kecMap
    );
  }

  if (options.includeRecapKabupaten && recapKabupaten.length > 0) {
    currentY = appendRecapSection(
      doc,
      currentY,
      'Rekapitulasi Kasus DBD per Kabupaten / Kota',
      'Kabupaten / Kota',
      recapKabupaten
    );
  }

  if (options.includeRecapKecamatan && recapKecamatan.length > 0) {
    currentY = appendRecapSection(
      doc,
      currentY,
      'Rekapitulasi Kasus DBD per Kecamatan',
      'Kecamatan',
      recapKecamatan
    );
  }

  if (options.includeRecapPuskesmas && recapPuskesmas.length > 0) {
    currentY = appendRecapSection(
      doc,
      currentY,
      'Rekapitulasi Kasus DBD per Puskesmas',
      'Puskesmas',
      recapPuskesmas
    );
  }

  if (options.includeRecapKelurahan && recapKelurahan.length > 0) {
    currentY = appendRecapSection(
      doc,
      currentY,
      'Rekapitulasi Kasus DBD per Desa / Kelurahan',
      'Desa / Kelurahan',
      recapKelurahan
    );
  }

  if (options.includeCaseDetails) {
    const margin = 14;
    const pageHeight = doc.internal.pageSize.getHeight();
    if (currentY + 24 > pageHeight - 16) {
      doc.addPage();
      currentY = 16;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(6, 78, 59);
    doc.text(
      `Daftar Rincian Kasus DBD Individu (${cases.length} Kasus)`,
      margin,
      currentY
    );

    const caseBody =
      cases.length > 0
        ? cases.map((c, idx) => {
            const kelObj = kelMap.get(c.kelurahanId);
            const kelLabel = kelObj
              ? `${kelObj.jenis === 'Desa' ? 'Ds.' : 'Kel.'} ${kelObj.name}`
              : '-';
            const ageGrp = c.kelompokUsia || getAgeGroup(c.umur);
            return [
              String(idx + 1),
              c.noRegister,
              c.namaPasien,
              c.nik,
              c.tanggalLahir ? formatDateId(c.tanggalLahir) : '-',
              `${c.umur} th (${ageGrp})`,
              c.jenisKelamin,
              `${kelLabel}, Kec. ${kecMap.get(c.kecamatanId) ?? '-'}`,
              pkmMap.get(c.puskesmasId) ?? '-',
              formatDateId(c.tanggalSakit),
              `${c.diagnosis} / NS1 ${c.lab.ns1}`,
              c.statusAkhir,
              c.pe.statusPe === 'Sudah PE' ? `${c.pe.abj}%` : 'Belum PE',
              c.verificationStatus,
            ];
          })
        : [['-', '-', 'Tidak ada data kasus pada filter terpilih', '-', '-', '-', '-', '-', '-', '-', '-', '-', '-', '-']];

    autoTable(doc, {
      startY: currentY + 2.5,
      margin: { left: margin, right: margin },
      head: [
        [
          'No',
          'No. Reg',
          'Nama Pasien',
          'NIK',
          'Tgl Lahir',
          'Usia / Kelompok',
          'JK',
          'Desa/Kel & Kec.',
          'Puskesmas',
          'Tgl Sakit',
          'Diag & NS1',
          'Akhir',
          'PE/ABJ',
          'Verifikasi',
        ],
      ],
      body: caseBody,
      theme: 'grid',
      styles: {
        fontSize: isPortrait ? 5.2 : 6.8,
        cellPadding: isPortrait ? 0.9 : 1.5,
        textColor: [30, 41, 59],
      },
      headStyles: {
        fillColor: [0, 102, 71],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: isPortrait ? 5.5 : 7 },
        6: { halign: 'center', cellWidth: isPortrait ? 5.5 : 7 },
      },
    });

    currentY = getLastTableY(doc, currentY + 20) + 7;
  }

  if (options.includePeVector) {
    const margin = 14;
    const pageHeight = doc.internal.pageSize.getHeight();
    if (currentY + 24 > pageHeight - 16) {
      doc.addPage();
      currentY = 16;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(6, 78, 59);
    doc.text('Monitoring Penyelidikan Epidemiologi (PE) & Kontrol Vektor', margin, currentY);

    const peBody =
      cases.length > 0
        ? cases.map((c, idx) => [
            String(idx + 1),
            c.noRegister,
            c.namaPasien,
            kelMap.get(c.kelurahanId)?.name ?? '-',
            kecMap.get(c.kecamatanId) ?? '-',
            c.pe.statusPe,
            c.pe.tanggalPe ? formatDateId(c.pe.tanggalPe) : '-',
            String(c.pe.rumahDiperiksa),
            String(c.pe.rumahPositifJentik),
            c.pe.statusPe === 'Sudah PE' ? `${c.pe.abj}%` : '-',
            c.pe.tindakLanjut.join(', ') || '-',
          ])
        : [['-', '-', 'Tidak ada data PE', '-', '-', '-', '-', '-', '-', '-', '-']];

    autoTable(doc, {
      startY: currentY + 2.5,
      margin: { left: margin, right: margin },
      head: [
        [
          'No',
          'No. Reg',
          'Nama Pasien',
          'Desa/Kel.',
          'Kecamatan',
          'Status PE',
          'Tgl PE',
          'Diperiksa',
          'Pos. Jentik',
          'ABJ (%)',
          'Tindak Lanjut',
        ],
      ],
      body: peBody,
      theme: 'grid',
      styles: {
        fontSize: isPortrait ? 5.8 : 7.2,
        cellPadding: isPortrait ? 1.0 : 1.6,
        textColor: [30, 41, 59],
      },
      headStyles: {
        fillColor: [0, 102, 71],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: isPortrait ? 6 : 8 },
        7: { halign: 'right' },
        8: { halign: 'right' },
        9: { halign: 'right' },
      },
    });

    currentY = getLastTableY(doc, currentY + 20) + 7;
  }

  drawTitimangsa(doc, currentY + 4, options.titimangsa);

  const safeFilename =
    options.filename ||
    `Laporan_DBD_${new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(safeFilename);
}

function appendLaporanBulananGolonganUmurSection(
  doc: jsPDF,
  startY: number,
  cases: DbdCase[],
  periodLabel: string,
  scopeLabel: string,
  kelMap: Map<string, Kelurahan>,
  kecMap: Map<string, string>
): number {
  const margin = 14;
  const pageHeight = doc.internal.pageSize.getHeight();
  const pageWidth = doc.internal.pageSize.getWidth();
  const isPortrait = pageWidth < 230;
  let y = startY;

  if (y + 30 > pageHeight - 16) {
    doc.addPage();
    y = 16;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(isPortrait ? 8.5 : 9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`PERIODE : ${periodLabel.toUpperCase()}`, margin, y);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(isPortrait ? 9.5 : 11);
  doc.text('JUMLAH PENDERITA DBD PER GOLONGAN UMUR', pageWidth / 2, y, {
    align: 'center',
  });
  doc.setFontSize(isPortrait ? 8.5 : 10);
  doc.text(scopeLabel.toUpperCase(), pageWidth / 2, y + 4.8, {
    align: 'center',
  });

  y += 10;

  const headRow1 = [
    { content: 'NO', rowSpan: 3 },
    { content: 'NAMA', rowSpan: 3 },
    { content: 'ALAMAT', rowSpan: 3 },
    { content: '< 1 th', colSpan: 4 },
    { content: '1 - 4 th', colSpan: 4 },
    { content: '5 - 14 th', colSpan: 4 },
    { content: '15 - 44 th', colSpan: 4 },
    { content: '> 44 th', colSpan: 4 },
    { content: 'Total', colSpan: 4 },
  ];

  const headRow2 = [
    { content: 'Laki-laki', colSpan: 2 },
    { content: 'Perempuan', colSpan: 2 },
    { content: 'Laki-laki', colSpan: 2 },
    { content: 'Perempuan', colSpan: 2 },
    { content: 'Laki-laki', colSpan: 2 },
    { content: 'Perempuan', colSpan: 2 },
    { content: 'Laki-laki', colSpan: 2 },
    { content: 'Perempuan', colSpan: 2 },
    { content: 'Laki-laki', colSpan: 2 },
    { content: 'Perempuan', colSpan: 2 },
    { content: 'Laki-laki', colSpan: 2 },
    { content: 'Perempuan', colSpan: 2 },
  ];

  const headRow3 = [
    'P', 'M', 'P', 'M',
    'P', 'M', 'P', 'M',
    'P', 'M', 'P', 'M',
    'P', 'M', 'P', 'M',
    'P', 'M', 'P', 'M',
    'P', 'M', 'P', 'M',
  ];

  const totals = {
    g1: { l: { p: 0, m: 0 }, p: { p: 0, m: 0 } },
    g2: { l: { p: 0, m: 0 }, p: { p: 0, m: 0 } },
    g3: { l: { p: 0, m: 0 }, p: { p: 0, m: 0 } },
    g4: { l: { p: 0, m: 0 }, p: { p: 0, m: 0 } },
    g5: { l: { p: 0, m: 0 }, p: { p: 0, m: 0 } },
    tot: { l: { p: 0, m: 0 }, p: { p: 0, m: 0 } },
  };

  const body =
    cases.length > 0
      ? cases.map((c, idx) => {
          const kelObj = kelMap.get(c.kelurahanId);
          const alamat = `${c.alamat}${kelObj ? `, ${kelObj.jenis === 'Desa' ? 'Desa' : 'Kel.'} ${kelObj.name}` : ''}, Kec. ${kecMap.get(c.kecamatanId) ?? '-'}`;
          const umur = c.umur;
          const isMale = c.jenisKelamin === 'L';
          const isMeninggal = c.statusAkhir === 'Meninggal';

          let groupIdx = 0;
          if (umur < 1) groupIdx = 0;
          else if (umur <= 4) groupIdx = 1;
          else if (umur <= 14) groupIdx = 2;
          else if (umur <= 44) groupIdx = 3;
          else groupIdx = 4;

          const rowValues = Array(24).fill('');
          const colOffset = groupIdx * 4 + (isMale ? 0 : 2);
          const pVal = 1;
          const mVal = isMeninggal ? 1 : 0;

          rowValues[colOffset] = String(pVal);
          rowValues[colOffset + 1] = mVal > 0 ? String(mVal) : '0';

          const totOffset = isMale ? 20 : 22;
          rowValues[totOffset] = String(pVal);
          rowValues[totOffset + 1] = mVal > 0 ? String(mVal) : '0';

          const targetGroup = [
            totals.g1,
            totals.g2,
            totals.g3,
            totals.g4,
            totals.g5,
          ][groupIdx];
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

          return [String(idx + 1), c.namaPasien, alamat, ...rowValues];
        })
      : [
          [
            '-',
            '-',
            'Tidak ada data kasus pada periode terpilih',
            ...Array(24).fill('0'),
          ],
        ];

  const totalRow = [
    '',
    'JUMLAH',
    '',
    String(totals.g1.l.p), String(totals.g1.l.m), String(totals.g1.p.p), String(totals.g1.p.m),
    String(totals.g2.l.p), String(totals.g2.l.m), String(totals.g2.p.p), String(totals.g2.p.m),
    String(totals.g3.l.p), String(totals.g3.l.m), String(totals.g3.p.p), String(totals.g3.p.m),
    String(totals.g4.l.p), String(totals.g4.l.m), String(totals.g4.p.p), String(totals.g4.p.m),
    String(totals.g5.l.p), String(totals.g5.l.m), String(totals.g5.p.p), String(totals.g5.p.m),
    String(totals.tot.l.p), String(totals.tot.l.m), String(totals.tot.p.p), String(totals.tot.p.m),
  ];
  body.push(totalRow);

  autoTable(doc, {
    startY: y + 2,
    margin: { left: margin, right: margin },
    head: [headRow1, headRow2, headRow3],
    body,
    theme: 'grid',
    styles: {
      fontSize: isPortrait ? 4.6 : 6.5,
      cellPadding: isPortrait ? 0.55 : 1.2,
      textColor: [30, 41, 59],
      halign: 'center',
    },
    headStyles: {
      fillColor: [0, 102, 71],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
      valign: 'middle',
    },
    columnStyles: {
      0: { cellWidth: isPortrait ? 5.5 : 8 },
      1: { cellWidth: isPortrait ? 17 : 26, halign: 'left' },
      2: { cellWidth: isPortrait ? 25 : 50, halign: 'left' },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.row.index === body.length - 1) {
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.fillColor = [236, 253, 245];
      }
    },
  });

  const finalY = getLastTableY(doc, y + 40);
  return finalY + 7;
}

export function exportSingleCasePdfReport(
  dbdCase: DbdCase,
  context: {
    title?: string;
    orientation?: PdfPageOrientation;
    kabupatenName: string;
    kecamatanName: string;
    kelurahanName: string;
    puskesmasName: string;
    unitAddress?: string;
    titimangsa: PdfTitimangsa;
  }
): void {
  const orientation: PdfPageOrientation = context.orientation || 'portrait';
  const doc = new jsPDF({
    orientation,
    unit: 'mm',
    format: 'a4',
  });

  let y = drawReportHeader(doc, {
    title:
      context.title?.trim() ||
      `Laporan Kasus Individu DBD · ${dbdCase.noRegister}`,
    subtitle: 'Formulir Laporan Penyelidikan Epidemiologi & Klinis DBD',
    periodLabel: `Minggu Epidemiologi ${dbdCase.mingguEpidemiologi} (${dbdCase.tahun})`,
    scopeLabel:
      context.puskesmasName !== '-'
        ? context.puskesmasName
        : context.kabupatenName,
    unitAddress: context.unitAddress,
    orientation,
    titimangsa: context.titimangsa,
  });

  const ageGroup = dbdCase.kelompokUsia || getAgeGroup(dbdCase.umur);
  const rows = [
    ['No. Register', dbdCase.noRegister],
    ['Nama Pasien', dbdCase.namaPasien],
    ['NIK', dbdCase.nik],
    ['Tanggal Lahir', dbdCase.tanggalLahir ? formatDateId(dbdCase.tanggalLahir) : '-'],
    ['Usia / Kelompok Usia', `${dbdCase.umur} Tahun (${ageGroup})`],
    ['Jenis Kelamin', dbdCase.jenisKelamin === 'L' ? 'Laki-laki' : 'Perempuan'],
    ['Alamat Domisili', `${dbdCase.alamat} (RT/RW ${dbdCase.rtRw})`],
    ['Desa / Kelurahan & Kecamatan', `${context.kelurahanName}, Kec. ${context.kecamatanName}`],
    ['Kabupaten / Kota', context.kabupatenName],
    ['Puskesmas Pelapor', context.puskesmasName],
    ['RS / Faskes Perawat', dbdCase.faskesPerawat],
    ['Tgl Sakit / Masuk RS / Lapor', `${formatDateId(dbdCase.tanggalSakit)} / ${formatDateId(dbdCase.tanggalMasukFaskes)} / ${formatDateId(dbdCase.tanggalLapor)}`],
    ['Diagnosis & Status Akhir', `${dbdCase.diagnosis} · ${dbdCase.statusAkhir}`],
    ['Trombosit / Hematokrit', `${formatNumberId(dbdCase.lab.trombosit)} /uL · ${dbdCase.lab.hematokrit}%`],
    ['Rapid Test NS1 / IgM-IgG', `NS1 ${dbdCase.lab.ns1} · IgM/IgG ${dbdCase.lab.igmIgg}`],
    ['Status Penyelidikan Epidemiologi', dbdCase.pe.statusPe === 'Sudah PE' ? `Sudah PE (${formatDateId(dbdCase.pe.tanggalPe)})` : 'Belum PE'],
    ['Pemeriksaan Jentik (ABJ)', dbdCase.pe.statusPe === 'Sudah PE' ? `${dbdCase.pe.rumahDiperiksa} rumah diperiksa, ${dbdCase.pe.rumahPositifJentik} positif (ABJ ${dbdCase.pe.abj}%)` : '-'],
    ['Tindak Lanjut Vektor', dbdCase.pe.tindakLanjut.join(', ') || '-'],
    ['Status Verifikasi Dinkes', dbdCase.verificationStatus],
  ];

  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    head: [['Parameter Laporan', 'Keterangan Data']],
    body: rows,
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.1, textColor: [30, 41, 59] },
    headStyles: { fillColor: [0, 102, 71], textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: { 0: { cellWidth: orientation === 'landscape' ? 80 : 62, fontStyle: 'bold' } },
  });

  y = getLastTableY(doc, y + 60) + 10;
  drawTitimangsa(doc, y, context.titimangsa);
  doc.save(`Laporan_Kasus_${dbdCase.noRegister}.pdf`);
}
