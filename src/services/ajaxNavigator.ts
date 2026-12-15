import {
  ActiveTab,
  MasterSubMenu,
  PublicSection,
  SettingsSubMenu,
  UserRole,
} from '../types/dbd';

export interface AjaxNavPayload {
  id: ActiveTab;
  title: string;
  subMenu?: SettingsSubMenu | MasterSubMenu;
  subTitle?: string;
  breadcrumb: string;
  subtitle: string;
  fetchedAt: string;
}

export const MASTER_SUB_MENU_TITLES: Record<MasterSubMenu, string> = {
  wilayah: 'Master Wilayah',
  akun: 'Data Akun',
  profil_dinkes: 'Profil Dinkes',
};

export const SETTINGS_SUB_MENU_TITLES: Record<SettingsSubMenu, string> = {
  theme: 'Tema Warna',
  typography: 'Typografi (e-Pus)',
  home: 'Halaman Beranda',
  dinkes_page: 'Setting Halaman Dinkes',
  puskesmas_page: 'Setting Halaman Puskesmas',
  rs_page: 'Setting Halaman RS',
  login_form: 'Form Login',
  header: 'Top Header Bar',
};

export interface AjaxPublicPayload {
  id: PublicSection;
  title: string;
  subtitle: string;
  fetchedAt: string;
}

const FALLBACK_META: Record<ActiveTab, Omit<AjaxNavPayload, 'fetchedAt'>> = {
  dashboard: {
    id: 'dashboard',
    title: 'Ringkasan Program',
    breadcrumb: 'Program DBD / Ringkasan Program',
    subtitle:
      'Pemantauan kasus, indikator epidemiologi (IR & CFR), dan cakupan Penyelidikan Epidemiologi.',
  },
  room_puskesmas: {
    id: 'room_puskesmas',
    title: 'Room Puskesmas',
    breadcrumb: 'Program DBD / Room Puskesmas',
    subtitle:
      'Akses cepat ke portal masing-masing Puskesmas di Kabupaten Garut.',
  },
  cases: {
    id: 'cases',
    title: 'Data Kasus & Input',
    breadcrumb: 'Program DBD / Data Kasus & Input',
    subtitle:
      'Pencatatan kasus klinis, hasil laboratorium (NS1/Trombosit), dan verifikasi laporan.',
  },
  monitoring: {
    id: 'monitoring',
    title: 'Monitoring Kasus',
    breadcrumb: 'Program DBD / Monitoring Kasus',
    subtitle: '',
  },
  recap: {
    id: 'recap',
    title: 'Rekapitulasi Wilayah',
    breadcrumb: 'Program DBD / Rekapitulasi Wilayah',
    subtitle:
      'Analisis beban kasus, Incidence Rate (IR per 100.000), CFR, dan cakupan PE per wilayah.',
  },
  vector: {
    id: 'vector',
    title: 'PE & Kontrol Vektor',
    breadcrumb: 'Program DBD / PE & Kontrol Vektor',
    subtitle:
      'Pemantauan tindak lanjut 1x24 jam pasca laporan kasus, capaian ABJ, dan fogging fokus.',
  },
  export: {
    id: 'export',
    title: 'Ekspor Laporan (Excel & PDF)',
    breadcrumb: 'Program DBD / Ekspor Laporan (Excel & PDF)',
    subtitle:
      'Penyusunan workbook Excel (.xlsx) serta pencetakan laporan PDF resmi lengkap dengan Titimangsa Kepala Puskesmas & Programer DBD.',
  },
  puskesmas_list: {
    id: 'puskesmas_list',
    title: 'Daftar Nama Puskesmas',
    breadcrumb: 'Program DBD / Daftar Nama Puskesmas',
    subtitle:
      'Kelola daftar nama Puskesmas Kabupaten Garut lengkap dengan Kode Resmi Kemenkes RI.',
  },
  dinkes_profile: {
    id: 'dinkes_profile',
    title: 'Profil Dinkes',
    breadcrumb: 'Program DBD / Profil Dinkes',
    subtitle:
      'Kelola identitas instansi Dinas Kesehatan, profil petugas administrator, dan keamanan kata sandi.',
  },
  cms_program: {
    id: 'cms_program',
    title: 'Program & Kegiatan',
    breadcrumb: 'Konten Publik / Program & Kegiatan',
    subtitle:
      'Kelola dokumentasi gambar dan informasi Program & Kegiatan pengendalian DBD.',
  },
  cms_berita: {
    id: 'cms_berita',
    title: 'Berita & Informasi',
    breadcrumb: 'Konten Publik / Berita & Informasi',
    subtitle:
      'Kelola publikasi gambar dan berita kegiatan pengendalian DBD untuk halaman beranda.',
  },
  master: {
    id: 'master',
    title: 'Master Wilayah & Akun',
    breadcrumb: 'Program DBD / Master Wilayah & Akun',
    subtitle:
      'Master wilayah Provinsi Jawa Barat (Kab/Kota hingga Desa/Kelurahan), proyeksi penduduk, dan manajemen akun petugas.',
  },
  settings_system: {
    id: 'settings_system',
    title: 'Settings System',
    breadcrumb: 'Program DBD / Settings System',
    subtitle:
      'Pengaturan instan tema warna aplikasi, tipografi global, konten halaman beranda, dan kustomisasi Top Header Bar.',
  },
};

const FALLBACK_PUBLIC: Record<
  PublicSection,
  Omit<AjaxPublicPayload, 'fetchedAt'>
> = {
  dasboard: {
    id: 'dasboard',
    title: 'Peta Sebaran Kasus Dengue, Chikungunya & Malaria di Kabupaten Garut',
    subtitle:
      'Visualisasi Target dan Capaian Program serta Peta Sebaran Wilayah Puskesmas dan Rumah Sakit Kabupaten Garut.',
  },
  standar: {
    id: 'standar',
    title: 'Standar Program Pengendalian DBD, Chikungunya & Malaria',
    subtitle:
      'Acuan indikator program DBD, Chikungunya, dan Malaria Kementerian Kesehatan RI.',
  },
  program: {
    id: 'program',
    title: 'Program & Kegiatan Pengendalian DBD',
    subtitle: 'Galeri dokumentasi program dan kegiatan lapangan.',
  },
  berita: {
    id: 'berita',
    title: 'Berita & Informasi Program DBD',
    subtitle:
      'Informasi terkini, edukasi masyarakat, dan publikasi kegiatan Dinas Kesehatan & Puskesmas.',
  },
};

export async function navigateModuleAjax(
  moduleId: ActiveTab,
  role: UserRole,
  signal?: AbortSignal,
  subMenu?: SettingsSubMenu | MasterSubMenu
): Promise<AjaxNavPayload> {
  const subParam =
    (moduleId === 'settings_system' || (moduleId === 'master' && role === 'dinkes')) &&
    subMenu
      ? `&sub=${encodeURIComponent(subMenu)}`
      : '';
  const url = `/api/nav/modules/${encodeURIComponent(moduleId)}?role=${encodeURIComponent(role)}${subParam}`;

  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      throw new Error('Non-JSON response');
    }
    const data = (await res.json()) as {
      ok: boolean;
      module?: AjaxNavPayload;
      fetchedAt?: string;
    };
    if (data.ok && data.module) {
      return {
        ...data.module,
        fetchedAt: data.fetchedAt || new Date().toISOString(),
      };
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
  }

  const fb = FALLBACK_META[moduleId];
  const title =
    moduleId === 'master' && role === 'puskesmas'
      ? 'Profil Unit, Akun & Sandi'
      : moduleId === 'master' && role === 'rumah_sakit'
        ? 'Profil RS, Akun & Sandi'
        : fb.title;
  const subTitle =
    moduleId === 'settings_system' && subMenu && subMenu in SETTINGS_SUB_MENU_TITLES
      ? SETTINGS_SUB_MENU_TITLES[subMenu as SettingsSubMenu]
      : moduleId === 'master' &&
          role === 'dinkes' &&
          subMenu &&
          subMenu in MASTER_SUB_MENU_TITLES
        ? MASTER_SUB_MENU_TITLES[subMenu as MasterSubMenu]
        : undefined;

  return {
    ...fb,
    title,
    subMenu:
      moduleId === 'settings_system' || (moduleId === 'master' && role === 'dinkes')
        ? subMenu
        : undefined,
    subTitle,
    breadcrumb: subTitle
      ? `Program DBD / ${title} / ${subTitle}`
      : moduleId.startsWith('cms_')
        ? fb.breadcrumb
        : `Program DBD / ${title}`,
    fetchedAt: new Date().toISOString(),
  };
}

export async function navigatePublicSectionAjax(
  sectionId: PublicSection,
  signal?: AbortSignal
): Promise<AjaxPublicPayload> {
  const url = `/api/public/sections/${encodeURIComponent(sectionId)}`;

  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      throw new Error('Non-JSON response');
    }
    const data = (await res.json()) as {
      ok: boolean;
      section?: AjaxPublicPayload;
      fetchedAt?: string;
    };
    if (data.ok && data.section) {
      return {
        ...data.section,
        fetchedAt: data.fetchedAt || new Date().toISOString(),
      };
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
  }

  return {
    ...FALLBACK_PUBLIC[sectionId],
    fetchedAt: new Date().toISOString(),
  };
}

export function getInitialTabFromUrl(): ActiveTab {
  try {
    const params = new URLSearchParams(window.location.search);
    const mod = params.get('modul') as ActiveTab | null;
    if (
      mod &&
      [
        'dashboard',
        'room_puskesmas',
        'cases',
        'monitoring',
        'recap',
        'vector',
        'export',
        'puskesmas_list',
        'cms_program',
        'cms_berita',
        'master',
        'settings_system',
      ].includes(mod)
    ) {
      return mod;
    }
  } catch {
    // ignore
  }
  return 'dashboard';
}

export function getInitialSettingsSubMenuFromUrl(): SettingsSubMenu {
  try {
    const params = new URLSearchParams(window.location.search);
    const mod = params.get('modul');
    if (mod === 'cms_program' || mod === 'cms_berita') {
      return 'home';
    }
    const sub = params.get('sub') as SettingsSubMenu | null;
    if (
      sub &&
      [
        'theme',
        'typography',
        'home',
        'dinkes_page',
        'puskesmas_page',
        'rs_page',
        'login_form',
        'header',
      ].includes(sub)
    ) {
      return sub;
    }
  } catch {
    // ignore
  }
  return 'theme';
}

export function getInitialMasterSubMenuFromUrl(): MasterSubMenu {
  try {
    const params = new URLSearchParams(window.location.search);
    const mod = params.get('modul');
    if (mod === 'master') {
      const sub = params.get('sub') as MasterSubMenu | null;
      if (sub === 'wilayah' || sub === 'akun' || sub === 'profil_dinkes') {
        return sub;
      }
    }
  } catch {
    // ignore
  }
  return 'wilayah';
}

export function getInitialPublicSectionFromUrl(): PublicSection {
  try {
    const params = new URLSearchParams(window.location.search);
    const sec = params.get('menu') as PublicSection | null;
    if (sec && ['dasboard', 'standar', 'program', 'berita'].includes(sec)) {
      return sec;
    }
  } catch {
    // ignore
  }
  return 'dasboard';
}
