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

export interface PdfTitimangsa {
  lokasiDefault?: string; // Default: 'Garut'
  tanggalCetak?: Date;
  namaProgramer: string;
  nipProgramer: string;
  namaKepalaPuskesmas: string;
  nipKepalaPuskesmas: string;
}

export interface PdfReportOptions {
  filename?: string;
  title: string;
  subtitle?: string;
  periodLabel: string;
  scopeLabel: string;
  unitAddress?: string;
  includeRecapKabupaten?: boolean;
  includeRecapKecamatan?: boolean;
  includeRecapPuskesmas?: boolean;
  includeRecapKelurahan?: boolean;
  includeCaseDetails?: boolean;
  includePeVector?: boolean;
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

  // Kemenkes Green Top Banner Strip
  doc.setFillColor(0, 102, 71); // #006647
  doc.rect(margin, 10, pageWidth - margin * 2, 2.2, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(6, 51, 38);
  doc.text(options.title.toUpperCase(), margin, 19);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  const sub =
    options.subtitle ||
    'Sistem Informasi Monitoring & Evaluasi Program Demam Berdarah Dengue (SISMONEV DBD)';
  doc.text(sub, margin, 24.5);

  doc.setFontSize(8.5);
  doc.setTextColor(30, 41, 59);
  doc.text(`Unit / Wilayah : ${options.scopeLabel}`, margin, 30.5);
  doc.text(`Periode Data   : ${options.periodLabel}`, margin, 35);
  if (options.unitAddress && options.unitAddress !== '-') {
    doc.text(`Alamat Unit    : ${options.unitAddress}`, margin, 39.5);
  }

  const lineY = options.unitAddress && options.unitAddress !== '-' ? 42.5 : 38;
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

  const leftX = margin + 8;
  const rightX = pageWidth - margin - 72;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);

  // Bagian Kiri Bawah Halaman Cetak
  doc.text('Mengetahui,', leftX, y);
  doc.text('Kepala Puskesmas', leftX, y + 5);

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
  doc.text(kepalaName, leftX, nameY);
  doc.text(progName, rightX, nameY);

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
      fontSize: 7.5,
      cellPadding: 1.8,
      textColor: [30, 41, 59],
    },
    headStyles: {
      fillColor: [0, 102, 71],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 9 },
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

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  let currentY = drawReportHeader(doc, options);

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
        fontSize: 6.8,
        cellPadding: 1.5,
        textColor: [30, 41, 59],
      },
      headStyles: {
        fillColor: [0, 102, 71],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 7 },
        6: { halign: 'center', cellWidth: 7 },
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
        fontSize: 7.2,
        cellPadding: 1.6,
        textColor: [30, 41, 59],
      },
      headStyles: {
        fillColor: [0, 102, 71],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 8 },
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

export function exportSingleCasePdfReport(
  dbdCase: DbdCase,
  context: {
    kabupatenName: string;
    kecamatanName: string;
    kelurahanName: string;
    puskesmasName: string;
    unitAddress?: string;
    titimangsa: PdfTitimangsa;
  }
): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  let y = drawReportHeader(doc, {
    title: `Laporan Kasus Individu DBD · ${dbdCase.noRegister}`,
    subtitle: 'Formulir Laporan Penyelidikan Epidemiologi & Klinis DBD',
    periodLabel: `Minggu Epidemiologi ${dbdCase.mingguEpidemiologi} (${dbdCase.tahun})`,
    scopeLabel: context.puskesmasName !== '-' ? context.puskesmasName : context.kabupatenName,
    unitAddress: context.unitAddress,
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
    styles: { fontSize: 8.5, cellPadding: 2.2, textColor: [30, 41, 59] },
    headStyles: { fillColor: [0, 102, 71], textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: { 0: { cellWidth: 62, fontStyle: 'bold' } },
  });

  y = getLastTableY(doc, y + 60) + 10;
  drawTitimangsa(doc, y, context.titimangsa);
  doc.save(`Laporan_Kasus_${dbdCase.noRegister}.pdf`);
}
