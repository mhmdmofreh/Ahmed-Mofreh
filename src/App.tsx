import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Clock,
  HeartHandshake,
  Home,
  LayoutGrid,
  Moon,
  Sun,
  WifiOff,
} from 'lucide-react';
import {
  AppTab,
  ColorPalette,
  DeceasedPhotoSettings,
  DedicationSettings,
  MoreSection,
  PrayerKey,
  PrayerSettings,
  PronounMode,
} from './types';
import { useLocalStorage } from './hooks/useLocalStorage';
import { useOnlineStatus } from './hooks/usePWA';
import { calculatePrayerSchedule } from './lib/prayerCalc';
import { playGentleAdhanChime, toArabicDigits } from './lib/utils';
import { HomeView } from './components/HomeView';
import { MushafView } from './components/MushafView';
import { PrayerView } from './components/PrayerView';
import { DuaView } from './components/DuaView';
import { MoreView } from './components/MoreView';
import { MufrehLogoMark } from './components/IslamicOrnament';
import { PWAInstallButton } from './components/PWAInstallButton';

const DEFAULT_DEDICATION: DedicationSettings = {
  deceasedName: 'الحاج مُفرح',
  deathDate: '١٤٤٧ هـ',
  pronoun: 'male',
  customShortDua: '',
};

const DEFAULT_PHOTO: DeceasedPhotoSettings = {
  dataUrl: null,
  mode: 'both',
  opacity: 20,
};

const DEFAULT_PRAYER_SETTINGS: PrayerSettings = {
  mode: 'city',
  cityId: 'cairo',
  lat: 30.0444,
  lng: 31.2357,
  locationLabel: 'القاهرة، مصر',
  method: 'Egyptian',
  notifications: {
    fajr: true,
    dhuhr: true,
    asr: true,
    maghrib: true,
    isha: true,
  },
  soundEnabled: false,
};

const NAV_ITEMS: { id: AppTab; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'home', label: 'الرئيسية', icon: Home },
  { id: 'mushaf', label: 'المصحف', icon: BookOpen },
  { id: 'prayer', label: 'المواقيت', icon: Clock },
  { id: 'dua', label: 'الدعاء', icon: HeartHandshake },
  { id: 'more', label: 'المزيد', icon: LayoutGrid },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [moreSection, setMoreSection] = useState<MoreSection>('menu');

  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark');
    }
    return false;
  });

  const [palette, setPalette] = useState<ColorPalette>(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.getAttribute('data-palette') === 'green' ? 'green' : 'blue';
    }
    return 'blue';
  });

  const [dedication, setDedication] = useLocalStorage<DedicationSettings>(
    'mufreh_dedication',
    DEFAULT_DEDICATION
  );
  const [deceasedPhoto, setDeceasedPhoto] = useLocalStorage<DeceasedPhotoSettings>(
    'mufreh_deceased_photo',
    DEFAULT_PHOTO
  );
  const [prayerSettings, setPrayerSettings] = useLocalStorage<PrayerSettings>(
    'mufreh_prayer_settings',
    DEFAULT_PRAYER_SETTINGS
  );
  const [lastReadPage, setLastReadPage] = useLocalStorage<number>('mufreh_last_page', 1);
  const [bookmarkPage, setBookmarkPage] = useLocalStorage<number | null>('mufreh_bookmark', null);
  const [totalTasbihCount, setTotalTasbihCount] = useLocalStorage<number>('mufreh_tasbih_total', 0);

  const [now, setNow] = useState<Date>(() => new Date());
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const lastAlertedRef = useRef<string>('');
  const isOnline = useOnlineStatus();

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2800);
  };

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('mufreh_theme', isDark ? 'dark' : 'light');
    } catch {
      // Ignore
    }
  }, [isDark]);

  // Sync Islamic Blue / Emerald Green palette on <html> and browser theme-color
  useEffect(() => {
    document.documentElement.setAttribute('data-palette', palette);
    const meta = document.getElementById('meta-theme-color');
    if (meta) {
      meta.setAttribute('content', palette === 'green' ? '#1B4332' : '#1B365D');
    }
    try {
      window.localStorage.setItem('mufreh_palette', palette);
    } catch {
      // Ignore
    }
  }, [palette]);

  // 1-second timer for live countdown + active-app prayer alerts
  useEffect(() => {
    const id = window.setInterval(() => {
      const current = new Date();
      setNow(current);

      const sched = calculatePrayerSchedule(
        prayerSettings.lat,
        prayerSettings.lng,
        prayerSettings.method,
        current
      );
      for (const entry of sched.entries) {
        if (entry.key === 'sunrise') continue;
        const pKey = entry.key as Exclude<PrayerKey, 'sunrise'>;
        if (!prayerSettings.notifications[pKey]) continue;

        const diffMs = Math.abs(current.getTime() - entry.time.getTime());
        const stamp = `${current.toDateString()}_${pKey}`;
        if (diffMs < 1500 && lastAlertedRef.current !== stamp) {
          lastAlertedRef.current = stamp;
          showToast(`حان الآن موعد صلاة ${entry.label}`);
          if (prayerSettings.soundEnabled) {
            playGentleAdhanChime();
          }
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            try {
              new Notification(`مُفرح — حان وقت صلاة ${entry.label}`, {
                body: prayerSettings.locationLabel,
                icon: '/pwa-192x192.png',
              });
            } catch {
              // Ignore
            }
          }
        }
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [prayerSettings]);

  const handleNavigate = (tab: AppTab, sub?: MoreSection) => {
    setActiveTab(tab);
    if (tab === 'more') {
      setMoreSection(sub ?? 'menu');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenMushafAtPage = (page: number) => {
    setLastReadPage(page);
    setActiveTab('mushaf');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleBookmark = (page: number) => {
    if (bookmarkPage === page) {
      setBookmarkPage(null);
      showToast('تمت إزالة العلامة المرجعية');
    } else {
      setBookmarkPage(page);
      showToast(`تم حفظ العلامة المرجعية عند صفحة ${toArabicDigits(page)}`);
    }
  };

  const handleChangePalette = (next: ColorPalette) => {
    setPalette(next);
    showToast(next === 'blue' ? 'تم تفعيل اللون الأزرق الإسلامي' : 'تم تفعيل اللون الأخضر الزمردي');
  };

  const handleChangePronoun = (pronoun: PronounMode) => {
    setDedication((prev) => ({ ...prev, pronoun }));
  };

  const handleUpdatePrayerSettings = (patch: Partial<PrayerSettings>) => {
    setPrayerSettings((prev) => ({ ...prev, ...patch }));
  };

  const showFullAppPhotoBg =
    Boolean(deceasedPhoto.dataUrl) &&
    activeTab !== 'mushaf' &&
    (deceasedPhoto.mode === 'both' || deceasedPhoto.mode === 'bg');

  return (
    <div className="relative min-h-screen bg-[var(--bg-canvas)] text-[var(--text-main)] islamic-pattern transition-colors duration-200 flex flex-col">
      {/* Optional Deceased Photo Full-App Serene Background Layer */}
      {showFullAppPhotoBg && (
        <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
          <img
            src={deceasedPhoto.dataUrl!}
            alt=""
            className="w-full h-full object-cover object-center"
            style={{ opacity: deceasedPhoto.opacity / 100 }}
          />
          <div
            className="absolute inset-0 bg-[var(--bg-canvas)]"
            style={{ opacity: Math.max(0.42, 0.88 - deceasedPhoto.opacity / 100) }}
          />
        </div>
      )}

      {/* Top Bar (hidden on mobile during Mushaf reading for full-screen page space) */}
      <header
        className={`sticky top-0 z-30 bg-[var(--bg-canvas)]/92 backdrop-blur-md border-b border-[var(--border-subtle)] pt-safe ${
          activeTab === 'mushaf' ? 'hidden lg:block' : ''
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 lg:h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Wordmark with New Andalusian Arch & Open Quran Logo */}
          <button
            onClick={() => handleNavigate('home')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none"
            aria-label="العودة إلى الرئيسية"
          >
            <MufrehLogoMark size={32} />
            <span className="font-serif-ar text-2xl font-bold text-[var(--primary)] leading-none">
              مُفرح
            </span>
          </button>

          {/* Zone 2: Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-7" aria-label="التنقل الرئيسي">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavigate(item.id, item.id === 'more' ? 'menu' : undefined)}
                  className={`relative py-2 text-sm font-semibold whitespace-nowrap shrink-0 transition cursor-pointer ${
                    active
                      ? 'text-[var(--primary)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--primary)]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="block absolute bottom-0 inset-x-0 h-0.5 rounded-full bg-[#C5A059]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Palette quick switch + Dark mode */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:block">
              <PWAInstallButton variant="compact" />
            </div>

            <button
              onClick={() => handleChangePalette(palette === 'blue' ? 'green' : 'blue')}
              className="w-10 h-10 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center hover:border-[#C5A059] transition cursor-pointer shrink-0"
              aria-label={palette === 'blue' ? 'التبديل إلى الأخضر الزمردي' : 'التبديل إلى الأزرق الإسلامي'}
              title={palette === 'blue' ? 'التبديل إلى الأخضر' : 'التبديل إلى الأزرق'}
            >
              <span
                className={`w-4 h-4 rounded-full border-2 border-[#C5A059] ${
                  palette === 'blue' ? 'bg-[#1B4332]' : 'bg-[#1B365D]'
                }`}
              />
            </button>

            <button
              onClick={() => setIsDark((d) => !d)}
              className="w-10 h-10 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--primary)] hover:border-[#C5A059] transition cursor-pointer shrink-0"
              aria-label={isDark ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي'}
              title={isDark ? 'الوضع النهاري' : 'الوضع الليلي'}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        className={`relative z-10 flex-1 w-full mx-auto ${
          activeTab === 'mushaf'
            ? 'max-w-6xl px-0 pt-0 pb-16 sm:px-4 sm:pt-4 lg:px-6 lg:pt-6 lg:pb-10'
            : 'max-w-6xl px-4 sm:px-6 pt-4 sm:pt-6 pb-24 lg:pb-10'
        }`}
      >
        {activeTab === 'home' && (
          <HomeView
            dedication={dedication}
            deceasedPhoto={deceasedPhoto}
            prayerSettings={prayerSettings}
            palette={palette}
            now={now}
            bookmarkPage={bookmarkPage}
            lastReadPage={lastReadPage}
            totalTasbihCount={totalTasbihCount}
            onNavigate={handleNavigate}
            onOpenMushafAtPage={handleOpenMushafAtPage}
            onNotify={showToast}
          />
        )}

        {activeTab === 'mushaf' && (
          <MushafView
            currentPage={lastReadPage}
            bookmarkPage={bookmarkPage}
            onPageChange={setLastReadPage}
            onToggleBookmark={handleToggleBookmark}
            onNotify={showToast}
          />
        )}

        {activeTab === 'prayer' && (
          <PrayerView
            settings={prayerSettings}
            now={now}
            onUpdateSettings={handleUpdatePrayerSettings}
            onNotify={showToast}
          />
        )}

        {activeTab === 'dua' && (
          <DuaView
            dedication={dedication}
            onChangePronoun={handleChangePronoun}
            onOpenSettings={() => handleNavigate('more', 'settings')}
            onNotify={showToast}
          />
        )}

        {activeTab === 'more' && (
          <MoreView
            section={moreSection}
            onChangeSection={setMoreSection}
            dedication={dedication}
            onUpdateDedication={setDedication}
            deceasedPhoto={deceasedPhoto}
            onUpdatePhoto={setDeceasedPhoto}
            isDark={isDark}
            onToggleDark={() => setIsDark((d) => !d)}
            palette={palette}
            onChangePalette={handleChangePalette}
            totalTasbihCount={totalTasbihCount}
            onIncrementTotal={() => setTotalTasbihCount((c) => c + 1)}
            onResetTotal={() => setTotalTasbihCount(0)}
            onNotify={showToast}
          />
        )}
      </main>

      {/* Desktop Quiet Footer */}
      <footer className="hidden lg:block border-t border-[var(--border-subtle)] py-5">
        <div className="max-w-6xl mx-auto px-6 flex items-center justify-between text-xs text-[var(--text-muted)]">
          <span>تطبيق مُفرح · صدقة جارية على روح {dedication.deceasedName}</span>
          <span>نسألكم صالح الدعاء</span>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Navigation Bar (5 Icons) */}
      <nav
        aria-label="التنقل السفلي"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--bg-surface)]/95 backdrop-blur-md border-t border-[var(--border-subtle)] pb-safe"
      >
        <div className="grid grid-cols-5 items-center h-16 max-w-lg mx-auto px-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavigate(item.id, item.id === 'more' ? 'menu' : undefined)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition cursor-pointer ${
                  active ? 'text-[var(--primary)]' : 'text-[var(--text-muted)]'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                <Icon className={`w-5 h-5 ${active ? 'stroke-[2.3]' : 'stroke-[1.8]'}`} />
                <span className={`text-[11px] leading-none whitespace-nowrap ${active ? 'font-bold' : 'font-medium'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Offline Banner */}
      {!isOnline && (
        <div className="fixed bottom-20 lg:bottom-5 left-4 z-50 flex items-center gap-2 rounded-xl bg-[var(--primary)] text-white dark:text-[var(--accent-ink)] px-3.5 py-2 text-xs font-semibold shadow-lg">
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>وضع عدم الاتصال — تعمل الأقسام المحفوظة محلياً</span>
        </div>
      )}

      {/* Quiet Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-[90vw] px-5 py-2.5 rounded-2xl bg-[var(--primary)] text-white dark:text-[var(--accent-ink)] text-xs sm:text-sm font-semibold shadow-lg animate-soft-in text-center"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
