import { useState } from 'react';
import { X, Printer, Download, Eye, FileText, CheckCircle2 } from 'lucide-react';
import {
  DbdCase,
  Kecamatan,
  Kelurahan,
  Puskesmas,
  RegionalRecapRow,
} from '../types/dbd';
import { PdfTitimangsa, formatTitimangsaDate } from '../utils/pdfExport';
import { formatDecimalId, formatNumberId } from '../utils/epidemiology';

interface ExportPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  cases: DbdCase[];
  recapKab: RegionalRecapRow[];
  recapKec: RegionalRecapRow[];
  recapPkm: RegionalRecapRow[];
  recapKel: RegionalRecapRow[];
  kecamatanList: Kecamatan[];
  puskesmasList: Puskesmas[];
  kelurahanList: Kelurahan[];
  monthLabel: string;
  scopeLabel: string;
  titimangsa: PdfTitimangsa;
  onDownloadPdf: () => void;
  onDownloadExcel: () => void;
}

export function ExportPreviewModal({
  isOpen,
  onClose,
  cases,
  recapKec,
  recapPkm,
  recapKel,
  kecamatanList,
  kelurahanList,
  monthLabel,
  scopeLabel,
  titimangsa,
  onDownloadPdf,
  onDownloadExcel,
}: ExportPreviewModalProps) {
  const [activeTab, setActiveTab] = useState<'bulanan' | 'rekap' | 'titimangsa'>('bulanan');

  if (!isOpen) return null;

  const kecMap = new Map(kecamatanList.map((k) => [k.id, k.name]));
  const kelMap = new Map(kelurahanList.map((k) => [k.id, k]));

  // Compute age group totals for official Kemenkes format preview
  const totals = {
    g1: { l: { p: 0, m: 0 }, p: { p: 0, m: 0 } },
    g2: { l: { p: 0, m: 0 }, p: { p: 0, m: 0 } },
    g3: { l: { p: 0, m: 0 }, p: { p: 0, m: 0 } },
    g4: { l: { p: 0, m: 0 }, p: { p: 0, m: 0 } },
    g5: { l: { p: 0, m: 0 }, p: { p: 0, m: 0 } },
    tot: { l: { p: 0, m: 0 }, p: { p: 0, m: 0 } },
  };

  const processedCases = cases.map((c) => {
    const umur = c.umur;
    const isMale = c.jenisKelamin === 'L';
    const isMeninggal = c.statusAkhir === 'Meninggal';

    let groupIdx = 0;
    if (umur < 1) groupIdx = 0;
    else if (umur <= 4) groupIdx = 1;
    else if (umur <= 14) groupIdx = 2;
    else if (umur <= 44) groupIdx = 3;
    else groupIdx = 4;

    const pVal = 1;
    const mVal = isMeninggal ? 1 : 0;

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

    return { ...c, groupIdx, pVal, mVal };
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-fade-in">
      <div className="relative w-full max-w-6xl bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-kemenkes-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl">
              <Eye className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold tracking-wide">
                Pratinjau Dokumen Resmi Kemenkes (Preview)
              </h2>
              <p className="text-xs text-emerald-200/80">
                {monthLabel} 2026 · Wilayah: {scopeLabel} · Total {cases.length} Kasus
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-xl transition-colors text-white/80 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="px-6 py-3 bg-kemenkes-50 border-b border-kemenkes-200 flex items-center gap-2 overflow-x-auto shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('bulanan')}
            className={`px-4 py-2 text-xs font-semibold rounded-xl transition-colors flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'bulanan'
                ? 'bg-kemenkes-700 text-white shadow-xs'
                : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-300'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Format Resmi Laporan Bulanan (Golongan Umur)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('rekap')}
            className={`px-4 py-2 text-xs font-semibold rounded-xl transition-colors flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'rekap'
                ? 'bg-kemenkes-700 text-white shadow-xs'
                : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-300'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Rekapitulasi & Rincian Kasus</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('titimangsa')}
            className={`px-4 py-2 text-xs font-semibold rounded-xl transition-colors flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'titimangsa'
                ? 'bg-kemenkes-700 text-white shadow-xs'
                : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-300'
            }`}
          >
            <Printer className="w-4 h-4" />
            <span>Blok Tanda Tangan & Titimangsa</span>
          </button>
        </div>

        {/* Modal Body / Preview Content */}
        <div className="p-6 overflow-y-auto space-y-6 bg-slate-50 flex-1">
          {activeTab === 'bulanan' && (
            <div className="bg-white border border-slate-300 rounded-2xl p-6 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-200 pb-4">
                <div className="text-xs font-bold text-slate-800">
                  BULAN : {monthLabel.toUpperCase()}
                </div>
                <div className="text-center flex-1">
                  <h3 className="font-display font-bold text-sm sm:text-base text-slate-900 tracking-tight">
                    JUMLAH PENDERITA DBD PER GOLONGAN UMUR
                  </h3>
                  <p className="text-xs font-semibold text-slate-700">
                    KABUPATEN GARUT TAHUN 2026
                  </p>
                </div>
                <div className="text-xs text-slate-600 font-mono">
                  Unit: {scopeLabel}
                </div>
              </div>

              <div className="overflow-x-auto border border-slate-300 rounded-xl">
                <table className="w-full text-left border-collapse text-[11px]">
                  <thead>
                    <tr className="bg-kemenkes-700 text-white text-center font-bold">
                      <th className="p-2 border border-kemenkes-800" rowSpan={3}>NO</th>
                      <th className="p-2 border border-kemenkes-800 text-left" rowSpan={3}>NAMA PASIEN</th>
                      <th className="p-2 border border-kemenkes-800 text-left" rowSpan={3}>ALAMAT DOMISILI</th>
                      <th className="p-1.5 border border-kemenkes-800" colSpan={4}>&lt; 1 th</th>
                      <th className="p-1.5 border border-kemenkes-800" colSpan={4}>1 - 4 th</th>
                      <th className="p-1.5 border border-kemenkes-800" colSpan={4}>5 - 14 th</th>
                      <th className="p-1.5 border border-kemenkes-800" colSpan={4}>15 - 44 th</th>
                      <th className="p-1.5 border border-kemenkes-800" colSpan={4}>&gt; 44 th</th>
                      <th className="p-1.5 border border-kemenkes-800" colSpan={4}>Total</th>
                    </tr>
                    <tr className="bg-kemenkes-800 text-white text-center font-semibold">
                      <th className="p-1 border border-kemenkes-900" colSpan={2}>Laki-laki</th>
                      <th className="p-1 border border-kemenkes-900" colSpan={2}>Perempuan</th>
                      <th className="p-1 border border-kemenkes-900" colSpan={2}>Laki-laki</th>
                      <th className="p-1 border border-kemenkes-900" colSpan={2}>Perempuan</th>
                      <th className="p-1 border border-kemenkes-900" colSpan={2}>Laki-laki</th>
                      <th className="p-1 border border-kemenkes-900" colSpan={2}>Perempuan</th>
                      <th className="p-1 border border-kemenkes-900" colSpan={2}>Laki-laki</th>
                      <th className="p-1 border border-kemenkes-900" colSpan={2}>Perempuan</th>
                      <th className="p-1 border border-kemenkes-900" colSpan={2}>Laki-laki</th>
                      <th className="p-1 border border-kemenkes-900" colSpan={2}>Perempuan</th>
                      <th className="p-1 border border-kemenkes-900" colSpan={2}>Laki-laki</th>
                      <th className="p-1 border border-kemenkes-900" colSpan={2}>Perempuan</th>
                    </tr>
                    <tr className="bg-emerald-900 text-white text-center font-medium">
                      {Array.from({ length: 6 }).map((_, i) => (
                        <span key={i} className="contents">
                          <th className="p-0.5 border border-emerald-950">P</th>
                          <th className="p-0.5 border border-emerald-950">M</th>
                          <th className="p-0.5 border border-emerald-950">P</th>
                          <th className="p-0.5 border border-emerald-950">M</th>
                        </span>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {processedCases.length > 0 ? (
                      processedCases.map((c, idx) => {
                        const kelObj = kelMap.get(c.kelurahanId);
                        const alamat = `${c.alamat}${kelObj ? `, Kel/Desa ${kelObj.name}` : ''}, Kec. ${kecMap.get(c.kecamatanId) ?? '-'}`;
                        const isMale = c.jenisKelamin === 'L';
                        const rowVals = Array(24).fill('');
                        const colOffset = c.groupIdx * 4 + (isMale ? 0 : 2);
                        rowVals[colOffset] = String(c.pVal);
                        rowVals[colOffset + 1] = c.mVal > 0 ? String(c.mVal) : '0';

                        const totOffset = isMale ? 20 : 22;
                        rowVals[totOffset] = String(c.pVal);
                        rowVals[totOffset + 1] = c.mVal > 0 ? String(c.mVal) : '0';

                        return (
                          <tr key={c.id} className="hover:bg-slate-50 text-slate-800">
                            <td className="p-1.5 border border-slate-300 text-center font-mono">{idx + 1}</td>
                            <td className="p-1.5 border border-slate-300 font-medium">{c.namaPasien}</td>
                            <td className="p-1.5 border border-slate-300 text-slate-600 truncate max-w-[200px]">{alamat}</td>
                            {rowVals.map((val, vIdx) => (
                              <td key={vIdx} className="p-1.5 border border-slate-300 text-center font-mono">
                                {val || ''}
                              </td>
                            ))}
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={27} className="p-6 text-center text-slate-500 italic">
                          Tidak ada data kasus pada periode pratinjau terpilih.
                        </td>
                      </tr>
                    )}
                  </tbody>
                  <tfoot>
                    <tr className="bg-emerald-50 font-bold text-slate-900 text-center">
                      <td className="p-2 border border-slate-300" colSpan={3}>JUMLAH KESELURUHAN</td>
                      <td className="p-2 border border-slate-300 font-mono">{totals.g1.l.p}</td>
                      <td className="p-2 border border-slate-300 font-mono">{totals.g1.l.m}</td>
                      <td className="p-2 border border-slate-300 font-mono">{totals.g1.p.p}</td>
                      <td className="p-2 border border-slate-300 font-mono">{totals.g1.p.m}</td>
                      <td className="p-2 border border-slate-300 font-mono">{totals.g2.l.p}</td>
                      <td className="p-2 border border-slate-300 font-mono">{totals.g2.l.m}</td>
                      <td className="p-2 border border-slate-300 font-mono">{totals.g2.p.p}</td>
                      <td className="p-2 border border-slate-300 font-mono">{totals.g2.p.m}</td>
                      <td className="p-2 border border-slate-300 font-mono">{totals.g3.l.p}</td>
                      <td className="p-2 border border-slate-300 font-mono">{totals.g3.l.m}</td>
                      <td className="p-2 border border-slate-300 font-mono">{totals.g3.p.p}</td>
                      <td className="p-2 border border-slate-300 font-mono">{totals.g3.p.m}</td>
                      <td className="p-2 border border-slate-300 font-mono">{totals.g4.l.p}</td>
                      <td className="p-2 border border-slate-300 font-mono">{totals.g4.l.m}</td>
                      <td className="p-2 border border-slate-300 font-mono">{totals.g4.p.p}</td>
                      <td className="p-2 border border-slate-300 font-mono">{totals.g4.p.m}</td>
                      <td className="p-2 border border-slate-300 font-mono">{totals.g5.l.p}</td>
                      <td className="p-2 border border-slate-300 font-mono">{totals.g5.l.m}</td>
                      <td className="p-2 border border-slate-300 font-mono">{totals.g5.p.p}</td>
                      <td className="p-2 border border-slate-300 font-mono">{totals.g5.p.m}</td>
                      <td className="p-2 border border-slate-300 font-mono text-emerald-800">{totals.tot.l.p}</td>
                      <td className="p-2 border border-slate-300 font-mono text-emerald-800">{totals.tot.l.m}</td>
                      <td className="p-2 border border-slate-300 font-mono text-emerald-800">{totals.tot.p.p}</td>
                      <td className="p-2 border border-slate-300 font-mono text-emerald-800">{totals.tot.p.m}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'rekap' && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-300 rounded-2xl p-6 shadow-xs space-y-4">
                <h3 className="font-display text-sm font-bold text-slate-900">
                  Rekapitulasi Kasus per Puskesmas ({recapPkm.length} Unit)
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-kemenkes-50 text-kemenkes-950 font-semibold border-b border-slate-300">
                        <th className="py-2.5 px-3">No</th>
                        <th className="py-2.5 px-3">Nama Puskesmas</th>
                        <th className="py-2.5 px-3 text-right">Penduduk</th>
                        <th className="py-2.5 px-3 text-right">Kasus</th>
                        <th className="py-2.5 px-3 text-right">DD</th>
                        <th className="py-2.5 px-3 text-right">DBD</th>
                        <th className="py-2.5 px-3 text-right">Meninggal</th>
                        <th className="py-2.5 px-3 text-right">IR / 100rb</th>
                        <th className="py-2.5 px-3 text-right">PE %</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {recapPkm.map((r, idx) => (
                        <tr key={r.regionId} className="hover:bg-slate-50">
                          <td className="py-2 px-3 text-center font-mono">{idx + 1}</td>
                          <td className="py-2 px-3 font-medium text-slate-900">{r.regionName}</td>
                          <td className="py-2 px-3 text-right font-mono">{formatNumberId(r.population)}</td>
                          <td className="py-2 px-3 text-right font-mono font-bold text-kemenkes-950">{r.totalKasus}</td>
                          <td className="py-2 px-3 text-right font-mono">{r.ddCount}</td>
                          <td className="py-2 px-3 text-right font-mono">{r.dbdCount}</td>
                          <td className="py-2 px-3 text-right font-mono text-red-600">{r.meninggalCount}</td>
                          <td className="py-2 px-3 text-right font-mono">{formatDecimalId(r.irPer100k, 2)}</td>
                          <td className="py-2 px-3 text-right font-mono">{formatDecimalId(r.pePercent, 0)}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-white border border-slate-300 rounded-2xl p-6 shadow-xs space-y-4">
                <h3 className="font-display text-sm font-bold text-slate-900">
                  Rekapitulasi Kasus per Kecamatan ({recapKec.length} Kecamatan)
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-kemenkes-50 text-kemenkes-950 font-semibold border-b border-slate-300">
                        <th className="py-2.5 px-3">No</th>
                        <th className="py-2.5 px-3">Kecamatan</th>
                        <th className="py-2.5 px-3 text-right">Penduduk</th>
                        <th className="py-2.5 px-3 text-right">Kasus</th>
                        <th className="py-2.5 px-3 text-right">IR / 100rb</th>
                        <th className="py-2.5 px-3 text-right">CFR %</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {recapKec.map((r, idx) => (
                        <tr key={r.regionId} className="hover:bg-slate-50">
                          <td className="py-2 px-3 text-center font-mono">{idx + 1}</td>
                          <td className="py-2 px-3 font-medium text-slate-900">{r.regionName}</td>
                          <td className="py-2 px-3 text-right font-mono">{formatNumberId(r.population)}</td>
                          <td className="py-2 px-3 text-right font-mono font-bold text-kemenkes-950">{r.totalKasus}</td>
                          <td className="py-2 px-3 text-right font-mono">{formatDecimalId(r.irPer100k, 2)}</td>
                          <td className="py-2 px-3 text-right font-mono">{formatDecimalId(r.cfrPercent, 1)}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-white border border-slate-300 rounded-2xl p-6 shadow-xs space-y-4">
                <h3 className="font-display text-sm font-bold text-slate-900">
                  Daftar Rincian Kasus Individu ({cases.length} Kasus)
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-kemenkes-50 text-kemenkes-950 font-semibold border-b border-slate-300">
                        <th className="py-2 px-3">No. Reg</th>
                        <th className="py-2 px-3">Nama Pasien</th>
                        <th className="py-2 px-3">Usia / JK</th>
                        <th className="py-2 px-3">Faskes / Puskesmas</th>
                        <th className="py-2 px-3">Diagnosis</th>
                        <th className="py-2 px-3">Status Akhir</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {cases.map((c) => (
                        <tr key={c.id} className="hover:bg-slate-50">
                          <td className="py-2 px-3 font-mono text-slate-600">{c.noRegister}</td>
                          <td className="py-2 px-3 font-medium text-slate-900">{c.namaPasien}</td>
                          <td className="py-2 px-3">{c.umur} th ({c.jenisKelamin})</td>
                          <td className="py-2 px-3">{c.faskesPerawat}</td>
                          <td className="py-2 px-3 font-semibold text-kemenkes-800">{c.diagnosis}</td>
                          <td className="py-2 px-3">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              c.statusAkhir === 'Sembuh'
                                ? 'bg-emerald-100 text-emerald-800'
                                : c.statusAkhir === 'Meninggal'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}>
                              {c.statusAkhir}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'titimangsa' && (
            <div className="bg-white border border-slate-300 rounded-2xl p-8 shadow-xs space-y-6 max-w-2xl mx-auto">
              <div className="text-center space-y-1">
                <h3 className="font-display text-base font-bold text-slate-900">
                  Pratinjau Blok Titimangsa & Tanda Tangan Dokumen Cetak
                </h3>
                <p className="text-xs text-slate-500">
                  Sesuai standar administrasi pelaporan resmi Puskesmas / Dinas Kesehatan.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 p-6 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800">
                <div className="space-y-1 text-center sm:text-left">
                  <div className="font-medium">Mengetahui,</div>
                  <div className="font-bold">{titimangsa.kepalaLabel || 'Kepala Puskesmas'}</div>
                  <div className="h-16" aria-hidden="true" />
                  <div className="font-bold text-slate-900 border-b border-slate-400 pb-0.5 inline-block min-w-[160px]">
                    {titimangsa.namaKepalaPuskesmas}
                  </div>
                  <div className="font-mono text-[11px] text-slate-600 mt-0.5">
                    NIP. {titimangsa.nipKepalaPuskesmas}
                  </div>
                </div>

                <div className="space-y-1 text-center sm:text-left">
                  <div className="font-medium">Garut, {formatTitimangsaDate(new Date())}</div>
                  <div className="font-bold">Programer DBD</div>
                  <div className="h-16" aria-hidden="true" />
                  <div className="font-bold text-slate-900 border-b border-slate-400 pb-0.5 inline-block min-w-[160px]">
                    {titimangsa.namaProgramer}
                  </div>
                  <div className="font-mono text-[11px] text-slate-600 mt-0.5">
                    NIP. {titimangsa.nipProgramer}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Actions */}
        <div className="px-6 py-4 bg-white border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2.5 text-sm font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors"
          >
            Tutup Pratinjau
          </button>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => {
                onDownloadExcel();
                onClose();
              }}
              className="flex-1 sm:flex-none px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 shadow-xs"
            >
              <Download className="w-4 h-4" />
              <span>Unduh Excel (.xlsx)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onDownloadPdf();
                onClose();
              }}
              className="flex-1 sm:flex-none px-4 py-2.5 bg-kemenkes-950 hover:bg-kemenkes-900 text-white text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 shadow-xs"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak / Unduh PDF</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
