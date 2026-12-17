import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Edit3,
  Eye,
  Pencil,
  Printer,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import {
  DbdCase,
  KabupatenKota,
  Kecamatan,
  Kelurahan,
  Puskesmas,
  UserAccount,
  VerificationStatus,
} from '../types/dbd';
import {
  formatDateId,
  formatDecimalId,
  formatNumberId,
  getAgeGroup,
} from '../utils/epidemiology';
import { PdfPageOrientation } from '../utils/pdfExport';

interface CaseDetailModalProps {
  dbdCase: DbdCase | null;
  onClose: () => void;
  currentUser: UserAccount;
  kabupatenKotaList: KabupatenKota[];
  kecamatanList: Kecamatan[];
  puskesmasList: Puskesmas[];
  kelurahanList: Kelurahan[];
  onEdit: (dbdCase: DbdCase) => void;
  onDelete: (caseId: string) => void;
  onVerify: (
    caseId: string,
    status: VerificationStatus,
    note?: string,
    klbFlag?: boolean
  ) => void;
  onExportPdf?: (
    dbdCase: DbdCase,
    options?: { title: string; orientation: PdfPageOrientation }
  ) => void;
}

export function CaseDetailModal({
  dbdCase,
  onClose,
  currentUser,
  kabupatenKotaList,
  kecamatanList,
  puskesmasList,
  kelurahanList,
  onEdit,
  onDelete,
  onVerify,
  onExportPdf,
}: CaseDetailModalProps) {
  const [note, setNote] = useState(dbdCase?.verificationNote || '');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [showPrintPreview, setShowPrintPreview] = useState(false);
  const [printTitle, setPrintTitle] = useState('');
  const [printOrientation, setPrintOrientation] =
    useState<PdfPageOrientation>('portrait');

  useEffect(() => {
    setNote(dbdCase?.verificationNote || '');
    setConfirmDelete(false);
    setShowPrintPreview(false);
    setPrintTitle(
      dbdCase ? `Laporan Kasus Individu DBD · ${dbdCase.noRegister}` : ''
    );
    setPrintOrientation('portrait');
  }, [dbdCase]);

  if (!dbdCase) return null;

  const kabName =
    kabupatenKotaList.find((k) => k.id === dbdCase.kabupatenKotaId)?.name ??
    'Jawa Barat';
  const kecName =
    kecamatanList.find((k) => k.id === dbdCase.kecamatanId)?.name ?? '-';
  const pkmName =
    puskesmasList.find((p) => p.id === dbdCase.puskesmasId)?.name ?? '-';
  const kelObj = kelurahanList.find((k) => k.id === dbdCase.kelurahanId);
  const kelName = kelObj
    ? `${kelObj.jenis === 'Desa' ? 'Desa' : 'Kel.'} ${kelObj.name}`
    : '-';

  const unitClean = (currentUser.unitName || '')
    .replace(/\s*\(Mode Admin\)\s*$/i, '')
    .trim()
    .toLowerCase();
  const isOwnerUnit =
    currentUser.role === 'puskesmas'
      ? currentUser.puskesmasId === dbdCase.puskesmasId
      : currentUser.role === 'rumah_sakit'
        ? dbdCase.puskesmasId === currentUser.puskesmasId ||
          dbdCase.reportedByUserId === currentUser.id ||
          (Boolean(unitClean) &&
            (dbdCase.faskesPerawat || '').trim().toLowerCase() === unitClean)
        : false;

  const canEdit =
    currentUser.role === 'dinkes' ||
    (isOwnerUnit && dbdCase.verificationStatus !== 'Terverifikasi');

  const handleAction = (status: VerificationStatus) => {
    onVerify(dbdCase.id, status, note, dbdCase.isKlbFlag);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/65">
      <div className="glass-modal rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 bg-kemenkes-50">
          <div>
            <div className="flex items-center gap-2.5 text-xs text-slate-700 font-semibold font-mono tabular-nums">
              <span>{dbdCase.noRegister}</span>
              <span aria-hidden="true">·</span>
              <span>Minggu Epi {dbdCase.mingguEpidemiologi}</span>
              {dbdCase.isKlbFlag && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-red-700 font-semibold font-sans">
                    Tanda Klaster / KLB
                  </span>
                </>
              )}
            </div>
            <h2 className="font-display text-lg font-bold text-kemenkes-950 mt-0.5">
              {dbdCase.namaPasien}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail"
            className="p-2 text-slate-500 hover:text-kemenkes-900 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-sm">
          {showPrintPreview ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-kemenkes-50/80 border border-kemenkes-200 grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                <div className="md:col-span-7">
                  <label
                    htmlFor="case-pdf-title"
                    className="flex items-center gap-1.5 text-xs font-semibold text-kemenkes-950 mb-1"
                  >
                    <Pencil className="w-3.5 h-3.5 text-kemenkes-700" />
                    <span>Judul Laporan PDF</span>
                  </label>
                  <input
                    id="case-pdf-title"
                    type="text"
                    value={printTitle}
                    onChange={(e) => setPrintTitle(e.target.value)}
                    placeholder={`Laporan Kasus Individu DBD · ${dbdCase.noRegister}`}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                  />
                </div>
                <div className="md:col-span-5">
                  <div className="text-xs font-semibold text-kemenkes-950 mb-1">
                    Orientasi Halaman
                  </div>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-white rounded-xl border border-kemenkes-200">
                    <button
                      type="button"
                      onClick={() => setPrintOrientation('portrait')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                        printOrientation === 'portrait'
                          ? 'bg-kemenkes-700 text-white shadow-xs'
                          : 'text-slate-600 hover:text-kemenkes-950'
                      }`}
                    >
                      Portrait
                    </button>
                    <button
                      type="button"
                      onClick={() => setPrintOrientation('landscape')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                        printOrientation === 'landscape'
                          ? 'bg-kemenkes-700 text-white shadow-xs'
                          : 'text-slate-600 hover:text-kemenkes-950'
                      }`}
                    >
                      Landscape
                    </button>
                  </div>
                </div>
              </div>

              <div
                className={`${
                  printOrientation === 'portrait' ? 'max-w-xl mx-auto' : 'w-full'
                } bg-white border border-slate-300 rounded-xl p-5 shadow-xs space-y-4 transition-all duration-200`}
              >
                <div className="border-t-4 border-kemenkes-700 pt-3 pb-3 border-b border-slate-200 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-kemenkes-800">
                      Pratinjau A4 {printOrientation === 'portrait' ? 'Portrait' : 'Landscape'}
                    </span>
                    <span className="text-[11px] font-mono text-slate-500">
                      {dbdCase.noRegister}
                    </span>
                  </div>
                  <h3 className="font-display text-sm font-bold text-slate-900 uppercase">
                    {printTitle.trim() ||
                      `Laporan Kasus Individu DBD · ${dbdCase.noRegister}`}
                  </h3>
                  <p className="text-xs text-slate-600">
                    Unit: {pkmName !== '-' ? pkmName : kabName} · Minggu Epi{' '}
                    {dbdCase.mingguEpidemiologi} ({dbdCase.tahun})
                  </p>
                </div>

                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-kemenkes-700 text-white">
                      <th className="py-2 px-3 border border-kemenkes-800 w-44">
                        Parameter Laporan
                      </th>
                      <th className="py-2 px-3 border border-kemenkes-800">
                        Keterangan Data
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 tabular-nums">
                    <tr>
                      <td className="py-1.5 px-3 font-semibold border border-slate-200">
                        Nama Pasien / NIK
                      </td>
                      <td className="py-1.5 px-3 border border-slate-200">
                        {dbdCase.namaPasien} ·{' '}
                        {dbdCase.nikBelumDiketahui ||
                        dbdCase.nik === '0000000000000000'
                          ? 'Belum Diketahui'
                          : dbdCase.nik}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1.5 px-3 font-semibold border border-slate-200">
                        Usia / JK
                      </td>
                      <td className="py-1.5 px-3 border border-slate-200">
                        {dbdCase.umur} th (
                        {dbdCase.kelompokUsia || getAgeGroup(dbdCase.umur)}) ·{' '}
                        {dbdCase.jenisKelamin === 'L' ? 'Laki-laki' : 'Perempuan'}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1.5 px-3 font-semibold border border-slate-200">
                        Alamat &amp; Wilayah
                      </td>
                      <td className="py-1.5 px-3 border border-slate-200">
                        {dbdCase.alamat}, {kelName}, Kec. {kecName}, {kabName}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1.5 px-3 font-semibold border border-slate-200">
                        Faskes &amp; Diagnosis
                      </td>
                      <td className="py-1.5 px-3 border border-slate-200">
                        {dbdCase.faskesPerawat} · {dbdCase.diagnosis} ·{' '}
                        {dbdCase.statusAkhir}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1.5 px-3 font-semibold border border-slate-200">
                        Laboratorium
                      </td>
                      <td className="py-1.5 px-3 border border-slate-200">
                        Trombosit {formatNumberId(dbdCase.lab.trombosit)} /uL ·
                        Ht {dbdCase.lab.hematokrit}% · NS1 {dbdCase.lab.ns1}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1.5 px-3 font-semibold border border-slate-200">
                        PE &amp; Tindak Lanjut
                      </td>
                      <td className="py-1.5 px-3 border border-slate-200">
                        {dbdCase.pe.statusPe}
                        {dbdCase.pe.statusPe === 'Sudah PE'
                          ? ` (${formatDateId(dbdCase.pe.tanggalPe)}, ABJ ${formatDecimalId(dbdCase.pe.abj, 1)}%)`
                          : ''}{' '}
                        · {dbdCase.pe.tindakLanjut.join(', ') || '-'}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1.5 px-3 font-semibold border border-slate-200">
                        Status Verifikasi
                      </td>
                      <td className="py-1.5 px-3 border border-slate-200">
                        {dbdCase.verificationStatus}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <>
          {dbdCase.verificationNote && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs space-y-1">
              <div className="font-semibold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-700" />
                <span>Catatan Verifikasi Dinkes:</span>
              </div>
              <p>{dbdCase.verificationNote}</p>
            </div>
          )}

          {dbdCase.isBackdate && (
            <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-950 text-xs space-y-1">
              <div className="font-bold flex items-center gap-1.5 text-blue-900">
                <AlertTriangle className="w-4 h-4 text-blue-700" />
                <span>Pengajuan Backdate Tanggal Lapor: {formatDateId(dbdCase.backdateProposedDate || '')}</span>
              </div>
              <p className="text-blue-800">
                Alasan: {dbdCase.backdateReason || '-'} · Status:{' '}
                <span className="font-semibold">{dbdCase.backdateStatus || 'Menunggu Persetujuan Dinkes'}</span>
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-kemenkes-800 tracking-wide">
                Identitas & Domisili
              </h3>
              <dl className="space-y-2 text-xs">
                <div className="flex justify-between gap-4 py-1 border-b border-kemenkes-900/10">
                  <dt className="text-slate-600 font-medium">NIK</dt>
                  <dd className="font-mono tabular-nums font-medium text-kemenkes-950">
                    {dbdCase.nikBelumDiketahui || dbdCase.nik === '0000000000000000'
                      ? 'Belum Diketahui'
                      : dbdCase.nik}
                  </dd>
                </div>
                {dbdCase.tanggalLahir && (
                  <div className="flex justify-between gap-4 py-1 border-b border-kemenkes-900/10">
                    <dt className="text-slate-600 font-medium">Tanggal Lahir</dt>
                    <dd className="font-mono tabular-nums font-medium text-kemenkes-950">
                      {formatDateId(dbdCase.tanggalLahir)}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between gap-4 py-1 border-b border-kemenkes-900/10">
                  <dt className="text-slate-600 font-medium">Usia / Kelompok Usia / JK</dt>
                  <dd className="font-medium text-kemenkes-950 tabular-nums text-right">
                    {dbdCase.umur} tahun ({dbdCase.kelompokUsia || getAgeGroup(dbdCase.umur)}) ·{' '}
                    {dbdCase.jenisKelamin === 'L' ? 'Laki-laki' : 'Perempuan'}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-1 border-b border-kemenkes-900/10">
                  <dt className="text-slate-600 font-medium">Alamat</dt>
                  <dd className="font-medium text-kemenkes-950 text-right">
                    {dbdCase.alamat} (RT {dbdCase.rt || '001'} / RW {dbdCase.rw || '001'})
                  </dd>
                </div>
                {dbdCase.noTelepon && (
                  <div className="flex justify-between gap-4 py-1 border-b border-kemenkes-900/10">
                    <dt className="text-slate-600 font-medium">No. HP / WhatsApp</dt>
                    <dd className="font-mono tabular-nums font-medium text-kemenkes-950 text-right">
                      {dbdCase.noTelepon}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between gap-4 py-1 border-b border-kemenkes-900/10">
                  <dt className="text-slate-600 font-medium">Desa/Kel. & Kecamatan</dt>
                  <dd className="font-medium text-kemenkes-950 text-right">
                    {kelName}, Kec. {kecName}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-1 border-b border-kemenkes-900/10">
                  <dt className="text-slate-600 font-medium">Kabupaten / Kota</dt>
                  <dd className="font-medium text-kemenkes-950 text-right">
                    {kabName}, Prov. Jawa Barat
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-1 border-b border-kemenkes-900/10">
                  <dt className="text-slate-600 font-medium">Puskesmas Pelapor</dt>
                  <dd className="font-medium text-kemenkes-950 text-right">
                    {pkmName}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-1 border-b border-kemenkes-900/10">
                  <dt className="text-slate-600 font-medium">Status Perawatan / Faskes</dt>
                  <dd className="font-medium text-kemenkes-950 text-right">
                    {dbdCase.statusPerawatan || 'Rawat Inap'} · {dbdCase.faskesPerawat}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-bold text-kemenkes-800 tracking-wide">
                Klinis, Lab & Epidemiologi
              </h3>
              <dl className="space-y-2 text-xs">
                <div className="flex justify-between gap-4 py-1 border-b border-kemenkes-900/10">
                  <dt className="text-slate-600 font-medium">Kategori Kasus</dt>
                  <dd className="font-semibold text-kemenkes-950 text-right">
                    {(dbdCase.caseCategories && dbdCase.caseCategories.length > 0
                      ? dbdCase.caseCategories
                      : ['Dengue']
                    ).join(', ')}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-1 border-b border-kemenkes-900/10">
                  <dt className="text-slate-600 font-medium">Diagnosa / Status Akhir</dt>
                  <dd className="font-semibold text-kemenkes-950 text-right">
                    {(() => {
                      const diags: string[] = [];
                      if (dbdCase.categoryDiagnoses?.dengue) {
                        diags.push(`Dengue: ${dbdCase.categoryDiagnoses.dengue}`);
                      }
                      if (dbdCase.categoryDiagnoses?.chikungunya) {
                        diags.push(dbdCase.categoryDiagnoses.chikungunya);
                      }
                      if (dbdCase.categoryDiagnoses?.malaria) {
                        diags.push(dbdCase.categoryDiagnoses.malaria);
                      }
                      return diags.length > 0 ? diags.join(', ') : dbdCase.diagnosis;
                    })()}{' '}
                    ·{' '}
                    <span
                      className={
                        dbdCase.statusAkhir === 'Meninggal'
                          ? 'text-red-700'
                          : dbdCase.statusAkhir === 'Sembuh'
                            ? 'text-kemenkes-700'
                            : 'text-amber-700'
                      }
                    >
                      {dbdCase.statusAkhir}
                    </span>
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-1 border-b border-kemenkes-900/10">
                  <dt className="text-slate-600 font-medium">Onset / Masuk RS / Pencatatan</dt>
                  <dd className="font-mono tabular-nums font-medium text-kemenkes-950 text-right">
                    {formatDateId(dbdCase.tanggalSakit)} ·{' '}
                    {formatDateId(dbdCase.tanggalMasukFaskes)} ·{' '}
                    {formatDateId(dbdCase.tanggalLapor)}
                  </dd>
                </div>
                {(!dbdCase.caseCategories ||
                  dbdCase.caseCategories.includes('Dengue')) && (
                  <>
                    <div className="flex justify-between gap-4 py-1 border-b border-kemenkes-900/10">
                      <dt className="text-slate-600 font-medium">Trombosit & Hematokrit</dt>
                      <dd className="font-mono tabular-nums font-medium text-kemenkes-950">
                        {formatNumberId(dbdCase.lab.trombosit)} /uL ·{' '}
                        {dbdCase.lab.hematokrit}%
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4 py-1 border-b border-kemenkes-900/10">
                      <dt className="text-slate-600 font-medium">NS1 / IgM-IgG Dengue</dt>
                      <dd className="font-medium text-kemenkes-950">
                        NS1 {dbdCase.lab.ns1} · IgM/IgG {dbdCase.lab.igmIgg}
                      </dd>
                    </div>
                  </>
                )}
                {dbdCase.caseCategories?.includes('Chikungunya') && (
                  <div className="flex justify-between gap-4 py-1 border-b border-kemenkes-900/10">
                    <dt className="text-slate-600 font-medium">Lab Chikungunya</dt>
                    <dd className="font-medium text-kemenkes-950 text-right">
                      IgM {dbdCase.lab.chikungunyaIgm || 'Belum Diperiksa'} · PCR{' '}
                      {dbdCase.lab.chikungunyaPcr || 'Belum Diperiksa'}
                    </dd>
                  </div>
                )}
                {dbdCase.caseCategories?.includes('Malaria') && (
                  <div className="flex justify-between gap-4 py-1 border-b border-kemenkes-900/10">
                    <dt className="text-slate-600 font-medium">Lab Malaria</dt>
                    <dd className="font-medium text-kemenkes-950 text-right">
                      RDT {dbdCase.lab.malariaRdt || 'Belum Diperiksa'} · Mikroskopis{' '}
                      {dbdCase.lab.malariaMikroskopis || 'Belum Diperiksa'}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between gap-4 py-1 border-b border-kemenkes-900/10">
                  <dt className="text-slate-600 font-medium">Penyelidikan Epidemiologi</dt>
                  <dd className="font-medium text-kemenkes-950 tabular-nums text-right">
                    {dbdCase.pe.statusPe}
                    {dbdCase.pe.statusPe === 'Sudah PE'
                      ? ` (${formatDateId(dbdCase.pe.tanggalPe)}) · ABJ ${formatDecimalId(dbdCase.pe.abj, 1)}%`
                      : ''}
                  </dd>
                </div>
                {dbdCase.pe.statusPe === 'Sudah PE' && dbdCase.pe.kepalaKeluarga && (
                  <div className="flex justify-between gap-4 py-1 border-b border-kemenkes-900/10">
                    <dt className="text-slate-600 font-medium">KK Indeks / No. KK</dt>
                    <dd className="font-medium text-kemenkes-950 font-mono tabular-nums text-right">
                      {dbdCase.pe.kepalaKeluarga} ·{' '}
                      {dbdCase.pe.noKkBelumDiketahui || dbdCase.pe.noKk === '0000000000000000'
                        ? 'No KK Belum Diketahui'
                        : dbdCase.pe.noKk || '-'}
                    </dd>
                  </div>
                )}
                {dbdCase.pe.statusPe === 'Sudah PE' && (
                  <div className="flex justify-between gap-4 py-1 border-b border-kemenkes-900/10">
                    <dt className="text-slate-600 font-medium">Rumah Diperiksa / Positif</dt>
                    <dd className="font-mono font-medium text-kemenkes-950 tabular-nums text-right">
                      {dbdCase.pe.rumahDiperiksa} rumah ({dbdCase.pe.rumahPositifJentik} positif)
                    </dd>
                  </div>
                )}
                {dbdCase.pe.statusPe === 'Sudah PE' &&
                  (dbdCase.pe.hi !== undefined ||
                    dbdCase.pe.ci !== undefined ||
                    dbdCase.pe.bi !== undefined) && (
                    <div className="flex justify-between gap-4 py-1 border-b border-kemenkes-900/10">
                      <dt className="text-slate-600 font-medium">Indeks Vektor (HI/CI/BI)</dt>
                      <dd className="font-mono font-medium text-kemenkes-950 tabular-nums text-right">
                        HI {formatDecimalId(dbdCase.pe.hi ?? 0, 1)}% · CI{' '}
                        {formatDecimalId(dbdCase.pe.ci ?? 0, 1)}% · BI{' '}
                        {formatDecimalId(dbdCase.pe.bi ?? 0, 1)}
                      </dd>
                    </div>
                  )}
                {dbdCase.pe.statusPe === 'Sudah PE' && dbdCase.pe.kesimpulanPe && (
                  <div className="flex justify-between gap-4 py-1 border-b border-kemenkes-900/10">
                    <dt className="text-slate-600 font-medium">Kesimpulan PE</dt>
                    <dd className="font-medium text-kemenkes-950 text-right">
                      {dbdCase.pe.kesimpulanPe}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between gap-4 py-1 border-b border-kemenkes-900/10">
                  <dt className="text-slate-600 font-medium">Tindak Lanjut</dt>
                  <dd className="font-medium text-kemenkes-950 text-right">
                    {dbdCase.pe.tindakLanjut.join(', ') || '-'}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-1 border-b border-kemenkes-900/10">
                  <dt className="text-slate-600 font-medium">Pemantauan Kasus</dt>
                  <dd className="font-medium text-kemenkes-950 text-right">
                    {dbdCase.monitoringStatus || 'Aktif Dipantau'} ·{' '}
                    {(dbdCase.monitoringLogs || []).length} log harian
                  </dd>
                </div>
                {dbdCase.tanggalAkhirPemantauan && (
                  <div className="flex justify-between gap-4 py-1 border-b border-kemenkes-900/10">
                    <dt className="text-slate-600 font-medium">Tgl Akhir Pemantauan</dt>
                    <dd className="font-mono tabular-nums font-medium text-kemenkes-950 text-right">
                      {formatDateId(dbdCase.tanggalAkhirPemantauan)}
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          </div>

          {dbdCase.catatan && (
            <div className="p-3.5 rounded-xl bg-kemenkes-50/70 border border-kemenkes-200 text-xs text-slate-700">
              <span className="font-semibold text-kemenkes-950">
                Catatan Lapangan:{' '}
              </span>
              {dbdCase.catatan}
            </div>
          )}

          {currentUser.role === 'dinkes' && (
            <div className="pt-4 border-t border-kemenkes-900/10 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-kemenkes-950">
                  Panel Verifikasi Dinas Kesehatan
                </h3>
                <span
                  className={`text-xs font-semibold ${
                    dbdCase.verificationStatus === 'Terverifikasi'
                      ? 'text-kemenkes-700'
                      : dbdCase.verificationStatus === 'Perlu Revisi'
                        ? 'text-red-700'
                        : 'text-amber-700'
                  }`}
                >
                  Status saat ini: {dbdCase.verificationStatus}
                </span>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Catatan Verifikasi / Arahan Revisi (Opsional jika menyetujui)
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Contoh: Mohon lengkapi hasil NS1 dan pelaksanaan PE..."
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => handleAction('Terverifikasi')}
                  className="px-4 py-2 text-xs font-semibold bg-kemenkes-700 hover:bg-kemenkes-800 text-white rounded-xl transition-colors flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Verifikasi & Setujui</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAction('Perlu Revisi')}
                  className="px-4 py-2 text-xs font-semibold bg-white border border-red-300 text-red-700 hover:bg-red-50 rounded-xl transition-colors flex items-center gap-1.5"
                >
                  <XCircle className="w-4 h-4" />
                  <span>Minta Revisi Puskesmas</span>
                </button>
              </div>
            </div>
          )}
            </>
          )}
        </div>

        <div className="px-6 py-4 border-t border-kemenkes-900/10 bg-kemenkes-50/50 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-600">
            Dilaporkan oleh{' '}
            <strong className="text-kemenkes-950">{dbdCase.reportedByName}</strong>{' '}
            pada {formatDateId(dbdCase.tanggalLapor)}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onExportPdf && (
              <>
                <button
                  type="button"
                  onClick={() => setShowPrintPreview((prev) => !prev)}
                  className="px-3.5 py-1.5 text-xs font-semibold bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl transition-colors flex items-center gap-1.5 whitespace-nowrap"
                >
                  {showPrintPreview ? (
                    <>
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Kembali ke Detail</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      <span>Pratinjau Cetak</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onExportPdf(dbdCase, {
                      title:
                        printTitle.trim() ||
                        `Laporan Kasus Individu DBD · ${dbdCase.noRegister}`,
                      orientation: printOrientation,
                    })
                  }
                  className="px-3.5 py-1.5 text-xs font-semibold bg-kemenkes-950 hover:bg-kemenkes-900 text-white rounded-xl transition-colors flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>
                    Cetak PDF ({printOrientation === 'portrait' ? 'Portrait' : 'Landscape'})
                  </span>
                </button>
              </>
            )}
            {canEdit && (
              <>
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 border border-slate-300 rounded-xl transition-colors flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(dbdCase.id);
                      onClose();
                    }}
                    className="px-3 py-1.5 text-xs font-semibold bg-red-700 text-white rounded-xl hover:bg-red-800 transition-colors"
                  >
                    Konfirmasi Hapus
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onEdit(dbdCase);
                  }}
                  className="px-4 py-1.5 text-xs font-semibold bg-kemenkes-700 hover:bg-kemenkes-800 text-white rounded-xl transition-colors flex items-center gap-1.5"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Data</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 text-xs font-medium bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 rounded-xl transition-colors"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
