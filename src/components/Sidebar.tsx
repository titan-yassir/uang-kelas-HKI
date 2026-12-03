import {
  Archive,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  UserCircle2,
  Wallet,
  X,
} from 'lucide-react';
import { formatBytes } from '../lib/format';
import { VAULT_LIMITS, type NavSection } from '../types/vault';
import { BrandMark } from './BrandMark';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  counts: {
    semua: number;
    dokumen: number;
    media: number;
    arsip: number;
  };
  usedBytes: number;
  userName: string;
  userEmail: string;
  onLogout: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activeSection,
  onSelectSection,
  counts,
  usedBytes,
  userName,
  userEmail,
  onLogout,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const usagePercent = Math.min(
    100,
    Math.round((usedBytes / VAULT_LIMITS.MAX_USER_QUOTA_BYTES) * 100),
  );

  const navItems: {
    id: NavSection;
    label: string;
    count?: number;
    icon: typeof FolderOpen;
  }[] = [
    { id: 'dasbor', label: 'Dasbor', icon: LayoutDashboard },
    { id: 'keuangan', label: 'Keuangan', icon: Wallet },
    { id: 'semua', label: 'Semua File', count: counts.semua, icon: FolderOpen },
    { id: 'dokumen', label: 'Dokumen', count: counts.dokumen, icon: FileText },
    { id: 'media', label: 'Gambar & Media', count: counts.media, icon: ImageIcon },
    { id: 'arsip', label: 'Arsip & Lainnya', count: counts.arsip, icon: Archive },
    { id: 'akun', label: 'Akun Saya', icon: UserCircle2 },
  ];

  const handleSelect = (section: NavSection) => {
    onSelectSection(section);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#0B192C] text-white">
      <div>
        {/* Brand Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/10">
          <div className="flex items-center gap-2.5 text-white">
            <BrandMark className="h-7 w-7 text-white shrink-0" />
            <span className="font-display text-lg font-bold tracking-tight whitespace-nowrap shrink-0">
              ClientVault
            </span>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Tutup menu"
            className="lg:hidden rounded-md p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="px-3 py-5 space-y-1" aria-label="Menu Utama">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`w-full flex items-center justify-between gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-white/12 text-white'
                    : 'text-slate-300 hover:bg-white/6 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="h-4 w-4 shrink-0 opacity-85" />
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.count === 'number' && (
                  <span className="text-xs text-slate-400 tabular-nums shrink-0">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Storage & User Info */}
      <div className="px-5 py-5 border-t border-white/10 space-y-4">
        <div>
          <div className="flex items-center justify-between text-xs text-slate-300 mb-1.5">
            <span>Penyimpanan</span>
            <span className="tabular-nums text-slate-200">{usagePercent}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-sky-400 transition-all duration-300"
              style={{ width: `${usagePercent}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs text-slate-400 tabular-nums">
            {formatBytes(usedBytes)} dari {formatBytes(VAULT_LIMITS.MAX_USER_QUOTA_BYTES)}
          </p>
        </div>

        <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-medium text-white truncate">{userName}</p>
            <p className="text-xs text-slate-400 truncate">{userEmail}</p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            title="Keluar"
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            <LogOut className="h-3.5 w-3.5" />
            Keluar
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-[#0B192C] min-h-screen sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[82vw] h-full shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
