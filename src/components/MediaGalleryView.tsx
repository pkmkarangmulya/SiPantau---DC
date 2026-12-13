import { useRef, useState } from 'react';
import { ImagePlus, Plus, Trash2, Upload } from 'lucide-react';
import { MediaContentItem } from '../types/dbd';
import { formatDateId } from '../utils/epidemiology';

interface MediaGalleryViewProps {
  type: 'program' | 'berita';
  title: string;
  subtitle: string;
  items: MediaContentItem[];
  isAdminManager?: boolean;
  onAddItem: (item: Omit<MediaContentItem, 'id'>) => void;
  onUpdateImage: (id: string, imageUrl: string) => void;
  onDeleteItem?: (id: string) => void;
  authorName?: string;
}

function readAndOptimizeImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const img = new Image();
      img.onload = () => {
        const maxWidth = 1440;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const outMime =
          file.type === 'image/png' || file.type === 'image/webp'
            ? 'image/png'
            : 'image/jpeg';
        resolve(canvas.toDataURL(outMime, 0.92));
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function MediaGalleryView({
  type,
  title,
  subtitle,
  items,
  isAdminManager = false,
  onAddItem,
  onUpdateImage,
  onDeleteItem,
  authorName = 'Admin Dinkes',
}: MediaGalleryViewProps) {
  const [newTitle, setNewTitle] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newImageData, setNewImageData] = useState<string>('');
  const [newFileName, setNewFileName] = useState<string>('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [showUploadBox, setShowUploadBox] = useState(isAdminManager);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filteredItems = items.filter((item) => item.type === type);

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    if (!file.type.startsWith('image/')) {
      setUploadError('Mohon pilih file gambar (JPG, PNG, atau WebP).');
      return;
    }
    try {
      const optimized = await readAndOptimizeImage(file);
      setNewImageData(optimized);
      setNewFileName(file.name);
    } catch {
      setUploadError('Gagal memproses gambar yang dipilih.');
    }
  };

  const handleReplaceCardImage = async (
    id: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    try {
      const optimized = await readAndOptimizeImage(file);
      onUpdateImage(id, optimized);
      setBrokenImages((prev) => ({ ...prev, [id]: false }));
    } catch {
      // ignore
    }
  };

  const handleSubmitNew = (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError(null);

    if (!newImageData) {
      setUploadError('Silakan pilih dan unggah file gambar terlebih dahulu.');
      return;
    }
    if (!newTitle.trim()) {
      setUploadError('Judul konten wajib diisi.');
      return;
    }

    onAddItem({
      type,
      title: newTitle.trim(),
      subtitle:
        newSubtitle.trim() ||
        (type === 'program' ? 'Dokumentasi Program DBD' : 'Berita Kesehatan'),
      description:
        newDesc.trim() || 'Dokumentasi kegiatan pengendalian program DBD.',
      imageUrl: newImageData,
      date: new Date().toISOString().slice(0, 10),
      author: authorName,
    });

    setNewTitle('');
    setNewSubtitle('');
    setNewDesc('');
    setNewImageData('');
    setNewFileName('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (!isAdminManager) setShowUploadBox(false);
  };

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-kemenkes-950 tracking-tight">
            {title}
          </h2>
        </div>

        {isAdminManager && (
          <button
            type="button"
            onClick={() => setShowUploadBox((prev) => !prev)}
            className="px-4 py-2.5 text-sm font-semibold bg-kemenkes-700 hover:bg-kemenkes-800 text-white rounded-xl transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 shadow-xs"
          >
            <Upload className="w-4 h-4" />
            <span>{showUploadBox ? 'Tutup Form Upload' : 'Upload Gambar Baru'}</span>
          </button>
        )}
      </div>

      {/* Box Upload Gambar (Hanya tersedia di Settings System) */}
      {isAdminManager && showUploadBox && (
        <form
          onSubmit={handleSubmitNew}
          className="glass-panel rounded-2xl p-6 space-y-4 border-kemenkes-300"
        >
          <div className="flex items-center gap-2 text-sm font-bold text-kemenkes-950">
            <ImagePlus className="w-4 h-4 text-kemenkes-700" />
            <span>
              Upload Gambar {type === 'program' ? 'Program & Kegiatan' : 'Berita & Informasi'}
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Image Picker & Preview */}
            <div className="lg:col-span-5 space-y-3">
              <label className="block border-2 border-dashed border-kemenkes-300 hover:border-kemenkes-600 rounded-xl p-4 text-center cursor-pointer bg-kemenkes-50/50 transition-colors">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFilePick}
                  className="hidden"
                />
                {newImageData ? (
                  <img
                    src={newImageData}
                    alt="Pratinjau unggahan"
                    referrerPolicy="no-referrer"
                    className="w-full aspect-[4/3] object-cover rounded-lg"
                  />
                ) : (
                  <div className="py-8 flex flex-col items-center gap-2 text-kemenkes-800">
                    <Upload className="w-7 h-7 text-kemenkes-600" />
                    <span className="text-xs font-semibold">
                      Klik untuk memilih file gambar
                    </span>
                    <span className="text-[11px] text-slate-500">
                      JPG, PNG, atau WebP
                    </span>
                  </div>
                )}
              </label>
              {newFileName && (
                <div className="text-xs text-kemenkes-800 truncate">
                  File terpilih: <strong>{newFileName}</strong>
                </div>
              )}
            </div>

            {/* Metadata Fields */}
            <div className="lg:col-span-7 space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Judul Konten
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder={
                    type === 'program'
                      ? 'Contoh: PSN 3M Plus Serentak Kecamatan Sukmajaya'
                      : 'Contoh: Himbauan Kewaspadaan DBD Awal Tahun'
                  }
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Kategori / Subjudul Singkat
                </label>
                <input
                  type="text"
                  value={newSubtitle}
                  onChange={(e) => setNewSubtitle(e.target.value)}
                  placeholder="Contoh: Pengendalian Vektor · Puskesmas"
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Keterangan Singkat
                </label>
                <textarea
                  rows={3}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Tuliskan deskripsi ringkas kegiatan atau berita..."
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-kemenkes-600"
                />
              </div>

              {uploadError && (
                <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                  {uploadError}
                </div>
              )}

              <button
                type="submit"
                className="px-5 py-2.5 bg-kemenkes-700 hover:bg-kemenkes-800 text-white text-sm font-semibold rounded-xl transition-colors flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                <span>Simpan ke Box Konten</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Image Content Boxes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredItems.map((item) => {
          const isBroken = brokenImages[item.id];
          return (
            <article
              key={item.id}
              className="glass-panel rounded-2xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="relative aspect-[4/3] bg-kemenkes-50 overflow-hidden border-b border-kemenkes-900/10">
                  {!isBroken ? (
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenImages((prev) => ({ ...prev, [item.id]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-kemenkes-50 to-kemenkes-100 text-kemenkes-800">
                      <ImagePlus className="w-8 h-8 mb-2 text-kemenkes-600" />
                      <span className="text-xs font-semibold">{item.title}</span>
                    </div>
                  )}
                </div>

                <div className="p-5 space-y-2">
                  <div className="text-xs text-slate-500 flex items-center gap-2">
                    <span>{item.subtitle}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {formatDateId(item.date)}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-kemenkes-950 leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>

              {isAdminManager && (
                <div className="px-5 py-3.5 border-t border-kemenkes-900/10 bg-kemenkes-50/40 flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-kemenkes-700 hover:text-kemenkes-900 cursor-pointer flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Ganti Gambar</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleReplaceCardImage(item.id, e)}
                      className="hidden"
                    />
                  </label>

                  {onDeleteItem && (
                    <button
                      type="button"
                      onClick={() => onDeleteItem(item.id)}
                      className="text-xs font-medium text-red-700 hover:text-red-900 flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus</span>
                    </button>
                  )}
                </div>
              )}
            </article>
          );
        })}

        {filteredItems.length === 0 && (
          <div className="md:col-span-2 lg:col-span-3 glass-panel rounded-2xl p-10 text-center text-sm text-slate-600">
            {isAdminManager
              ? 'Belum ada konten gambar. Klik tombol "Upload Gambar Baru" untuk menambahkan.'
              : 'Belum ada dokumentasi konten tersedia.'}
          </div>
        )}
      </div>
    </div>
  );
}
