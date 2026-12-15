import { useEffect, useState } from 'react';
import {
  Activity,
  Bell,
  Building2,
  ChevronDown,
  ClipboardList,
  DoorOpen,
  FileSpreadsheet,
  Hospital,
  LayoutDashboard,
  LayoutTemplate,
  Lock,
  MapPin,
  Palette,
  PanelTop,
  ShieldCheck,
  SlidersHorizontal,
  Stethoscope,
  Type,
  Users,
  X,
} from 'lucide-react';
import {
  ActiveTab,
  DinkesPageSettings,
  MasterSubMenu,
  Puskesmas,
  PuskesmasPageSettings,
  RsPageSettings,
  SettingsSubMenu,
  UserAccount,
} from '../types/dbd';
import {
  DEFAULT_DINKES_PAGE_SETTINGS,
  DEFAULT_PUSKESMAS_PAGE_SETTINGS,
  DEFAULT_RS_PAGE_SETTINGS,
} from '../utils/themeRegistry';

interface SidebarProps {
  currentUser: UserAccount;
  activeTab: ActiveTab;
  navigatingTab: ActiveTab | null;
  activeSettingsSubMenu: SettingsSubMenu;
  navigatingSubMenu: SettingsSubMenu | null;
  activeMasterSubMenu: MasterSubMenu;
  navigatingMasterSubMenu: MasterSubMenu | null;
  activePuskesmasSubMenu: 'puskesmas' | 'rs_klinik';
  navigatingPuskesmasSubMenu: 'puskesmas' | 'rs_klinik' | null;
  onSelectTab: (tab: ActiveTab) => void;
  onSelectSettingsSubMenu: (subMenu: SettingsSubMenu) => void;
  onSelectMasterSubMenu: (subMenu: MasterSubMenu) => void;
  onSelectPuskesmasSubMenu: (sub: 'puskesmas' | 'rs_klinik') => void;
  pendingVerifyCount: number;
  pendingPeCount: number;
  pendingMonitoringCount?: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  puskesmasList: Puskesmas[];
  dinkesSettings?: DinkesPageSettings;
  puskesmasSettings?: PuskesmasPageSettings;
  rsSettings?: RsPageSettings;
}

const PUSKESMAS_SUB_MENU_ITEMS: {
  id: 'puskesmas' | 'rs_klinik';
  label: string;
  icon: typeof Hospital;
}[] = [
  { id: 'puskesmas', label: 'Daftar Nama Puskesmas', icon: Hospital },
  { id: 'rs_klinik', label: 'Daftar Nama RS/Klinik', icon: Building2 },
];

const MASTER_SUB_MENU_ITEMS: {
  id: MasterSubMenu;
  label: string;
  icon: typeof MapPin;
}[] = [
  { id: 'wilayah', label: 'Master Wilayah', icon: MapPin },
  { id: 'akun', label: 'Data Akun', icon: Users },
  { id: 'profil_dinkes', label: 'Profil Dinkes', icon: ShieldCheck },
];

const SETTINGS_SUB_MENU_ITEMS: {
  id: SettingsSubMenu;
  label: string;
  icon: typeof Palette;
}[] = [
  { id: 'theme', label: 'Tema Warna', icon: Palette },
  { id: 'typography', label: 'Typografi (e-Pus)', icon: Type },
  { id: 'home', label: 'Halaman Beranda', icon: LayoutTemplate },
  { id: 'dinkes_page', label: 'Setting Halaman Dinkes', icon: Building2 },
  { id: 'puskesmas_page', label: 'Setting Halaman Puskesmas', icon: Hospital },
  { id: 'rs_page', label: 'Setting Halaman RS', icon: Stethoscope },
  { id: 'login_form', label: 'Form Login', icon: Lock },
  { id: 'header', label: 'Top Header Bar', icon: PanelTop },
];

export function Sidebar({
  currentUser,
  activeTab,
  navigatingTab,
  activeSettingsSubMenu,
  navigatingSubMenu,
  activeMasterSubMenu,
  navigatingMasterSubMenu,
  activePuskesmasSubMenu,
  navigatingPuskesmasSubMenu,
  onSelectTab,
  onSelectSettingsSubMenu,
  onSelectMasterSubMenu,
  onSelectPuskesmasSubMenu,
  pendingVerifyCount,
  pendingPeCount,
  pendingMonitoringCount = 0,
  mobileOpen,
  onCloseMobile,
  puskesmasList,
  dinkesSettings = DEFAULT_DINKES_PAGE_SETTINGS,
  puskesmasSettings = DEFAULT_PUSKESMAS_PAGE_SETTINGS,
  rsSettings = DEFAULT_RS_PAGE_SETTINGS,
}: SidebarProps) {
  const isDinkes = currentUser.role === 'dinkes';
  const unitSettings =
    currentUser.role === 'rumah_sakit' ? rsSettings : puskesmasSettings;
  const isSettingsRoute =
    activeTab === 'settings_system' ||
    activeTab === 'cms_program' ||
    activeTab === 'cms_berita';
  const isMasterDinkesRoute = isDinkes && activeTab === 'master';
  const isPuskesmasListRoute = isDinkes && activeTab === 'puskesmas_list';

  const [settingsDropdownOpen, setSettingsDropdownOpen] =
    useState<boolean>(isSettingsRoute);
  const [masterDropdownOpen, setMasterDropdownOpen] =
    useState<boolean>(isMasterDinkesRoute);
  const [puskesmasDropdownOpen, setPuskesmasDropdownOpen] =
    useState<boolean>(isPuskesmasListRoute);

  useEffect(() => {
    if (isSettingsRoute) {
      setSettingsDropdownOpen(true);
    }
  }, [isSettingsRoute, activeSettingsSubMenu]);

  useEffect(() => {
    if (isMasterDinkesRoute) {
      setMasterDropdownOpen(true);
    }
  }, [isMasterDinkesRoute, activeMasterSubMenu]);

  useEffect(() => {
    if (isPuskesmasListRoute) {
      setPuskesmasDropdownOpen(true);
    }
  }, [isPuskesmasListRoute, activePuskesmasSubMenu]);

  const navItems: {
    id: ActiveTab;
    label: string;
    icon: typeof LayoutDashboard;
    count?: number;
  }[] = [
    {
      id: 'dashboard',
      label: isDinkes
        ? dinkesSettings.navDashboard
        : unitSettings.navDashboard,
      icon: LayoutDashboard,
    },
    ...(isDinkes
      ? [
          {
            id: 'room_puskesmas' as ActiveTab,
            label: dinkesSettings.navRoomPuskesmas,
            icon: DoorOpen,
            count: puskesmasList.length,
          },
        ]
      : []),
    {
      id: 'cases',
      label: isDinkes ? dinkesSettings.navCases : unitSettings.navCases,
      icon: ClipboardList,
      count: isDinkes ? pendingVerifyCount : undefined,
    },
    {
      id: 'monitoring',
      label:
        (isDinkes ? dinkesSettings.navMonitoring : unitSettings.navMonitoring) ||
        'Monitoring Kasus',
      icon: Bell,
      count: pendingMonitoringCount > 0 ? pendingMonitoringCount : undefined,
    },
    {
      id: 'recap',
      label: isDinkes ? dinkesSettings.navRecap : unitSettings.navRecap,
      icon: MapPin,
    },
    {
      id: 'vector',
      label: isDinkes ? dinkesSettings.navVector : unitSettings.navVector,
      icon: Activity,
      count: pendingPeCount > 0 ? pendingPeCount : undefined,
    },
    {
      id: 'export',
      label: isDinkes ? dinkesSettings.navExport : unitSettings.navExport,
      icon: FileSpreadsheet,
    },
    ...(isDinkes
      ? [
          {
            id: 'puskesmas_list' as ActiveTab,
            label: dinkesSettings.navPuskesmasList,
            icon: Hospital,
            count: puskesmasList.length,
          },
          {
            id: 'dinkes_profile' as ActiveTab,
            label: dinkesSettings.navDinkesProfile || 'Profil Dinkes',
            icon: ShieldCheck,
          },
        ]
      : []),
    {
      id: 'master',
      label: isDinkes ? dinkesSettings.navMaster : unitSettings.navProfile,
      icon: Building2,
    },
    ...(isDinkes
      ? [
          {
            id: 'settings_system' as ActiveTab,
            label: dinkesSettings.navSettings,
            icon: SlidersHorizontal,
          },
        ]
      : []),
  ];

  const handleNav = (id: ActiveTab) => {
    onSelectTab(id);
    onCloseMobile();
  };

  const handleToggleMaster = () => {
    if (!isMasterDinkesRoute) {
      setMasterDropdownOpen(true);
      onSelectMasterSubMenu(activeMasterSubMenu || 'wilayah');
      return;
    }
    setMasterDropdownOpen((prev) => !prev);
  };

  const handleSelectMasterSubMenu = (subMenu: MasterSubMenu) => {
    onSelectMasterSubMenu(subMenu);
    onCloseMobile();
  };

  const handleTogglePuskesmas = () => {
    if (!isPuskesmasListRoute) {
      setPuskesmasDropdownOpen(true);
      onSelectPuskesmasSubMenu('puskesmas');
      return;
    }
    setPuskesmasDropdownOpen((prev) => !prev);
  };

  const handleSelectPuskesmasSubMenu = (sub: 'puskesmas' | 'rs_klinik') => {
    onSelectPuskesmasSubMenu(sub);
    onCloseMobile();
  };

  const handleToggleSettings = () => {
    if (!isSettingsRoute) {
      setSettingsDropdownOpen(true);
      onSelectSettingsSubMenu(activeSettingsSubMenu || 'theme');
      return;
    }
    setSettingsDropdownOpen((prev) => !prev);
  };

  const handleSelectSubMenu = (subMenu: SettingsSubMenu) => {
    onSelectSettingsSubMenu(subMenu);
    onCloseMobile();
  };

  const renderNavBtn = (item: {
    id: ActiveTab;
    label: string;
    icon: typeof LayoutDashboard;
    count?: number;
  }) => {
    const Icon = item.icon;
    const isActive =
      activeTab === item.id ||
      (item.id === 'settings_system' && isSettingsRoute);
    const isLoading = navigatingTab === item.id;

    if (isDinkes && item.id === 'puskesmas_list') {
      return (
        <div key={item.id} className="space-y-0.5">
          <button
            type="button"
            onClick={handleTogglePuskesmas}
            aria-expanded={puskesmasDropdownOpen}
            className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 text-left ${
              isActive
                ? 'bg-white/18 text-white border border-kemenkes-300/45 shadow-xs'
                : 'text-white/90 hover:bg-white/10 hover:text-white border border-transparent'
            }`}
          >
            <span className="flex items-center gap-3 min-w-0">
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  isActive ? 'text-kemenkes-300' : 'text-kemenkes-300/75'
                }`}
              />
              <span className="truncate">{item.label}</span>
            </span>
            <span className="flex items-center gap-1.5 shrink-0">
              {isLoading && (
                <span className="text-[11px] font-mono text-kemenkes-300">
                  ...
                </span>
              )}
              <ChevronDown
                className={`w-4 h-4 text-kemenkes-200 transition-transform duration-200 ${
                  puskesmasDropdownOpen ? 'rotate-180' : ''
                }`}
              />
            </span>
          </button>

          <div
            className={`grid transition-all duration-200 ease-out ${
              puskesmasDropdownOpen
                ? 'grid-rows-[1fr] opacity-100 mt-1'
                : 'grid-rows-[0fr] opacity-0'
            }`}
          >
            <div className="overflow-hidden">
              <ul
                aria-label="Sub-menu Daftar Nama Puskesmas & RS/Klinik"
                className="ml-3.5 pl-2.5 border-l border-kemenkes-300/25 space-y-0.5 py-0.5"
              >
                {PUSKESMAS_SUB_MENU_ITEMS.map((sub) => {
                  const SubIcon = sub.icon;
                  const subActive =
                    isPuskesmasListRoute && activePuskesmasSubMenu === sub.id;
                  const subLoading = navigatingPuskesmasSubMenu === sub.id;
                  return (
                    <li key={sub.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectPuskesmasSubMenu(sub.id)}
                        className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs transition-all duration-150 text-left ${
                          subActive
                            ? 'bg-white/16 text-white font-semibold border border-kemenkes-300/35 shadow-xs'
                            : 'text-white/85 hover:bg-white/10 hover:text-white border border-transparent font-medium'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <SubIcon
                            className={`w-3.5 h-3.5 shrink-0 ${
                              subActive
                                ? 'text-kemenkes-300'
                                : 'text-kemenkes-300/70'
                            }`}
                          />
                          <span className="truncate">{sub.label}</span>
                        </span>
                        {subLoading && (
                          <span className="text-[10px] font-mono text-kemenkes-300 shrink-0">
                            ...
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>
      );
    }

    if (isDinkes && item.id === 'master') {
      return (
        <div key={item.id} className="space-y-0.5">
          <button
            type="button"
            onClick={handleToggleMaster}
            aria-expanded={masterDropdownOpen}
            className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 text-left ${
              isActive
                ? 'bg-white/18 text-white border border-kemenkes-300/45 shadow-xs'
                : 'text-white/90 hover:bg-white/10 hover:text-white border border-transparent'
            }`}
          >
            <span className="flex items-center gap-3 min-w-0">
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  isActive ? 'text-kemenkes-300' : 'text-kemenkes-300/75'
                }`}
              />
              <span className="truncate">{item.label}</span>
            </span>
            <span className="flex items-center gap-1.5 shrink-0">
              {isLoading && (
                <span className="text-[11px] font-mono text-kemenkes-300">
                  ...
                </span>
              )}
              <ChevronDown
                className={`w-4 h-4 text-kemenkes-200 transition-transform duration-200 ${
                  masterDropdownOpen ? 'rotate-180' : ''
                }`}
              />
            </span>
          </button>

          <div
            className={`grid transition-all duration-200 ease-out ${
              masterDropdownOpen
                ? 'grid-rows-[1fr] opacity-100 mt-1'
                : 'grid-rows-[0fr] opacity-0'
            }`}
          >
            <div className="overflow-hidden">
              <ul
                aria-label="Sub-menu Master Wilayah & Akun"
                className="ml-3.5 pl-2.5 border-l border-kemenkes-300/25 space-y-0.5 py-0.5"
              >
                {MASTER_SUB_MENU_ITEMS.map((sub) => {
                  const SubIcon = sub.icon;
                  const subActive =
                    isMasterDinkesRoute && activeMasterSubMenu === sub.id;
                  const subLoading = navigatingMasterSubMenu === sub.id;
                  return (
                    <li key={sub.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectMasterSubMenu(sub.id)}
                        className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs transition-all duration-150 text-left ${
                          subActive
                            ? 'bg-white/16 text-white font-semibold border border-kemenkes-300/35 shadow-xs'
                            : 'text-white/85 hover:bg-white/10 hover:text-white border border-transparent font-medium'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <SubIcon
                            className={`w-3.5 h-3.5 shrink-0 ${
                              subActive
                                ? 'text-kemenkes-300'
                                : 'text-kemenkes-300/70'
                            }`}
                          />
                          <span className="truncate">{sub.label}</span>
                        </span>
                        {subLoading && (
                          <span className="text-[10px] font-mono text-kemenkes-300 shrink-0">
                            ...
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>
      );
    }

    if (item.id === 'settings_system') {
      return (
        <div key={item.id} className="space-y-0.5">
          <button
            type="button"
            onClick={handleToggleSettings}
            aria-expanded={settingsDropdownOpen}
            className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 text-left ${
              isActive
                ? 'bg-white/18 text-white border border-kemenkes-300/45 shadow-xs'
                : 'text-white/90 hover:bg-white/10 hover:text-white border border-transparent'
            }`}
          >
            <span className="flex items-center gap-3 min-w-0">
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  isActive ? 'text-kemenkes-300' : 'text-kemenkes-300/75'
                }`}
              />
              <span className="truncate">{item.label}</span>
            </span>
            <span className="flex items-center gap-1.5 shrink-0">
              {isLoading && (
                <span className="text-[11px] font-mono text-kemenkes-300">
                  ...
                </span>
              )}
              <ChevronDown
                className={`w-4 h-4 text-kemenkes-200 transition-transform duration-200 ${
                  settingsDropdownOpen ? 'rotate-180' : ''
                }`}
              />
            </span>
          </button>

          <div
            className={`grid transition-all duration-200 ease-out ${
              settingsDropdownOpen
                ? 'grid-rows-[1fr] opacity-100 mt-1'
                : 'grid-rows-[0fr] opacity-0'
            }`}
          >
            <div className="overflow-hidden">
              <ul
                aria-label="Sub-menu Settings System"
                className="ml-3.5 pl-2.5 border-l border-kemenkes-300/25 space-y-0.5 py-0.5"
              >
                {SETTINGS_SUB_MENU_ITEMS.map((sub) => {
                  const SubIcon = sub.icon;
                  const subActive =
                    isSettingsRoute && activeSettingsSubMenu === sub.id;
                  const subLoading = navigatingSubMenu === sub.id;
                  return (
                    <li key={sub.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectSubMenu(sub.id)}
                        className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs transition-all duration-150 text-left ${
                          subActive
                            ? 'bg-white/16 text-white font-semibold border border-kemenkes-300/35 shadow-xs'
                            : 'text-white/85 hover:bg-white/10 hover:text-white border border-transparent font-medium'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <SubIcon
                            className={`w-3.5 h-3.5 shrink-0 ${
                              subActive
                                ? 'text-kemenkes-300'
                                : 'text-kemenkes-300/70'
                            }`}
                          />
                          <span className="truncate">{sub.label}</span>
                        </span>
                        {subLoading && (
                          <span className="text-[10px] font-mono text-kemenkes-300 shrink-0">
                            ...
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>
      );
    }

    return (
      <button
        key={item.id}
        type="button"
        onClick={() => handleNav(item.id)}
        className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 text-left ${
          isActive
            ? 'bg-white/18 text-white border border-kemenkes-300/45 shadow-xs'
            : 'text-white/90 hover:bg-white/10 hover:text-white border border-transparent'
        }`}
      >
        <span className="flex items-center gap-3 min-w-0">
          <Icon
            className={`w-4 h-4 shrink-0 ${
              isActive ? 'text-kemenkes-300' : 'text-kemenkes-300/75'
            }`}
          />
          <span className="truncate">{item.label}</span>
        </span>
        {isLoading ? (
          <span className="text-[11px] font-mono text-kemenkes-300 shrink-0">
            ...
          </span>
        ) : (
          item.count !== undefined &&
          item.count > 0 && (
            <span
              className={`text-xs font-mono tabular-nums shrink-0 ${
                isActive ? 'text-kemenkes-200' : 'text-amber-300'
              }`}
            >
              {item.count}
            </span>
          )
        )}
      </button>
    );
  };

  const content = (
    <div className="glass-sidebar flex flex-col h-full text-kemenkes-100 w-64 shrink-0">
      <div className="px-5 py-5 border-b border-kemenkes-800/70 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <ShieldCheck className="w-5 h-5 text-kemenkes-300 shrink-0" />
          <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap truncate">
            {isDinkes
              ? dinkesSettings.sidebarBrandTitle
              : unitSettings.sidebarBrandTitle}
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Tutup menu"
          className="lg:hidden p-1.5 text-kemenkes-200 hover:text-white rounded-md"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav
        className="flex-1 px-3 py-4 space-y-5 overflow-y-auto"
        aria-label="Navigasi utama"
      >
        <div className="space-y-1">{navItems.map(renderNavBtn)}</div>
      </nav>

      <div className="px-5 py-3.5 border-t border-kemenkes-800/70 text-[11px] font-medium text-kemenkes-100">
        {isDinkes
          ? dinkesSettings.sidebarFooterText
          : unitSettings.sidebarFooterText}
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:flex shrink-0">{content}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/65"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full">{content}</div>
        </div>
      )}
    </>
  );
}
