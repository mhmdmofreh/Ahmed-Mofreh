import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
  Download,
  List,
  Moon,
  Search,
  Sun,
  X,
  CheckCircle2,
  Loader2,
  Lock,
  Unlock,
  SlidersHorizontal,
  ZoomIn,
  ZoomOut,
  FileImage,
  FileText,
} from 'lucide-react';
import { MushafPageData, QuranAyah } from '../types';
import { JUZ_LIST, SURAHS, getJuzByPage, getSurahNameByPage } from '../data/surahs';
import {
  TOTAL_MUSHAF_PAGES,
  downloadFullQuranOffline,
  fetchMushafPage,
  getCachedPageCount,
  isFullQuranDownloaded,
  prefetchAdjacentPages,
} from '../lib/quranDb';
import { normalizeArabic, stripLeadingBasmala, toArabicDigits, triggerHaptic } from '../lib/utils';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { SurahBannerFrame } from './IslamicOrnament';

interface MushafViewProps {
  currentPage: number;
  bookmarkPage: number | null;
  onPageChange: (page: number) => void;
  onToggleBookmark: (page: number) => void;
  onNotify: (msg: string) => void;
}

type ReadingTheme = 'parchment' | 'ivory' | 'night';
type ViewMode = 'scan' | 'text';

const QUICK_SURAHS = [
  { name: 'الفاتحة', page: 1 },
  { name: 'الكهف', page: 293 },
  { name: 'يس', page: 440 },
  { name: 'الرحمن', page: 531 },
  { name: 'الواقعة', page: 534 },
  { name: 'الملك', page: 562 },
];

function getMadinahPrimaryImageUrl(page: number): string {
  const padded = String(page).padStart(3, '0');
  return `https://files.quran.app/hafs/madani/width_1260/page${padded}.png`;
}

function getMadinahBackupImageUrl(page: number): string {
  return `https://quran.ksu.edu.sa/png_big/${page}.png`;
}

export const MushafView: React.FC<MushafViewProps> = ({
  currentPage,
  bookmarkPage,
  onPageChange,
  onToggleBookmark,
  onNotify,
}) => {
  const [viewMode, setViewMode] = useLocalStorage<ViewMode>('mufreh_mushaf_mode', 'scan');
  const [imageStage, setImageStage] = useState<'primary' | 'backup' | 'failed'>('primary');
  const [imageLoaded, setImageLoaded] = useState(false);
  const [zoom, setZoom] = useState<number>(1);
  const [hudVisible, setHudVisible] = useState<boolean>(true);

  const [pageData, setPageData] = useState<MushafPageData | null>(null);
  const [textLoading, setTextLoading] = useState(false);
  const [textError, setTextError] = useState<string | null>(null);

  const [indexOpen, setIndexOpen] = useState(false);
  const [indexTab, setIndexTab] = useState<'surahs' | 'juz' | 'page'>('surahs');
  const [searchQuery, setSearchQuery] = useState('');
  const [jumpInput, setJumpInput] = useState(String(currentPage));

  const [controlsOpen, setControlsOpen] = useState(false);
  const [fontScale, setFontScale] = useLocalStorage<number>('mufreh_mushaf_font', 24);
  const [brightness, setBrightness] = useLocalStorage<number>('mufreh_mushaf_brightness', 100);
  const [readingTheme, setReadingTheme] = useLocalStorage<ReadingTheme>('mufreh_mushaf_theme', 'parchment');
  const [wakeLockEnabled, setWakeLockEnabled] = useLocalStorage<boolean>('mufreh_wakelock', false);
  const [wakeLockActive, setWakeLockActive] = useState(false);

  const [offlineReady, setOfflineReady] = useState(false);
  const [cachedCount, setCachedCount] = useState(0);
  const [downloading, setDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [downloadLabel, setDownloadLabel] = useState('');

  const touchStartX = useRef<number | null>(null);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);

  const isBookmarked = bookmarkPage === currentPage;
  const currentSurahName = getSurahNameByPage(currentPage);
  const currentJuz = pageData?.juz || getJuzByPage(currentPage);

  // Reset scan state and preload adjacent page scans whenever page changes
  useEffect(() => {
    setImageStage('primary');
    setImageLoaded(false);
    setZoom(1);
    setJumpInput(String(currentPage));

    if (viewMode === 'scan') {
      const preloadTargets = [currentPage + 1, currentPage - 1, currentPage + 2].filter(
        (p) => p >= 1 && p <= TOTAL_MUSHAF_PAGES
      );
      preloadTargets.forEach((p) => {
        const img = new Image();
        img.referrerPolicy = 'no-referrer';
        img.src = getMadinahPrimaryImageUrl(p);
      });
    }
  }, [currentPage, viewMode]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [full, count] = await Promise.all([isFullQuranDownloaded(), getCachedPageCount()]);
      if (!cancelled) {
        setOfflineReady(full || count >= TOTAL_MUSHAF_PAGES);
        setCachedCount(count);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [currentPage]);

  const loadTextPage = useCallback(async (page: number) => {
    setTextLoading(true);
    setTextError(null);
    try {
      const data = await fetchMushafPage(page);
      setPageData(data);
      prefetchAdjacentPages(page);
    } catch (err) {
      setTextError((err as Error)?.message || 'تعذّر تحميل الصفحة');
    } finally {
      setTextLoading(false);
    }
  }, []);

  useEffect(() => {
    if (viewMode === 'text' || imageStage === 'failed') {
      loadTextPage(currentPage);
    }
  }, [currentPage, viewMode, imageStage, loadTextPage]);

  useEffect(() => {
    let active = true;
    const requestLock = async () => {
      if (!wakeLockEnabled) {
        if (wakeLockRef.current) {
          await wakeLockRef.current.release().catch(() => {});
          wakeLockRef.current = null;
        }
        if (active) setWakeLockActive(false);
        return;
      }
      try {
        const nav = navigator as Navigator & {
          wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
        };
        if (nav.wakeLock) {
          const sentinel = await nav.wakeLock.request('screen');
          wakeLockRef.current = sentinel;
          if (active) setWakeLockActive(true);
        }
      } catch {
        if (active) setWakeLockActive(false);
      }
    };

    requestLock();

    const handleVis = () => {
      if (document.visibilityState === 'visible' && wakeLockEnabled) {
        requestLock();
      }
    };
    document.addEventListener('visibilitychange', handleVis);

    return () => {
      active = false;
      document.removeEventListener('visibilitychange', handleVis);
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
    };
  }, [wakeLockEnabled]);

  const goToPage = useCallback(
    (p: number) => {
      const clamped = Math.max(1, Math.min(TOTAL_MUSHAF_PAGES, p));
      if (clamped !== currentPage) {
        onPageChange(clamped);
        triggerHaptic(8);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [currentPage, onPageChange]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (indexOpen || (e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.key === 'ArrowLeft') {
        goToPage(currentPage + 1);
      } else if (e.key === 'ArrowRight') {
        goToPage(currentPage - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentPage, goToPage, indexOpen]);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (zoom > 1) return;
    touchStartX.current = e.touches[0].clientX;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (zoom > 1 || touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) > 55) {
      if (dx > 0) {
        goToPage(currentPage + 1);
      } else {
        goToPage(currentPage - 1);
      }
    }
  };

  const surahGroups = useMemo(() => {
    if (!pageData) return [];
    const groups: { surahNumber: number; surahName: string; ayahs: QuranAyah[] }[] = [];
    for (const a of pageData.ayahs) {
      const last = groups[groups.length - 1];
      if (last && last.surahNumber === a.surahNumber) {
        last.ayahs.push(a);
      } else {
        groups.push({
          surahNumber: a.surahNumber,
          surahName: a.surahName,
          ayahs: [a],
        });
      }
    }
    return groups;
  }, [pageData]);

  const filteredSurahs = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) return SURAHS;
    const asNum = Number(q.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))));
    const normQ = normalizeArabic(q);
    return SURAHS.filter(
      (s) =>
        normalizeArabic(s.name).includes(normQ) ||
        (!Number.isNaN(asNum) && asNum > 0 && (s.number === asNum || s.startPage === asNum))
    );
  }, [searchQuery]);

  const handleDownloadOffline = async () => {
    if (downloading) return;
    setDownloading(true);
    setDownloadProgress(5);
    setDownloadLabel('جارٍ التحضير...');
    const res = await downloadFullQuranOffline((pct, lbl) => {
      setDownloadProgress(pct);
      setDownloadLabel(lbl);
    });
    setDownloading(false);
    if (res.success) {
      setOfflineReady(true);
      setCachedCount(TOTAL_MUSHAF_PAGES);
      onNotify('تم حفظ النسخة النصية للمصحف كاملاً بدون إنترنت');
    } else {
      onNotify(res.error || 'تعذّر تحميل المصحف');
    }
  };

  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = jumpInput.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
    const p = Number(cleaned);
    if (!Number.isNaN(p) && p >= 1 && p <= TOTAL_MUSHAF_PAGES) {
      goToPage(p);
      setIndexOpen(false);
    } else {
      onNotify('يرجى إدخال رقم صفحة بين ١ و ٦٠٤');
    }
  };

  const handleWakeLockToggle = () => {
    const next = !wakeLockEnabled;
    setWakeLockEnabled(next);
    onNotify(next ? 'تم تفعيل إبقاء الشاشة مضاءة أثناء التلاوة' : 'تم إلغاء إبقاء الشاشة مضاءة');
  };

  const scanFilterClass =
    readingTheme === 'night'
      ? 'mushaf-scan-night'
      : readingTheme === 'ivory'
      ? 'mushaf-scan-ivory'
      : 'mushaf-scan-parchment';

  const paperSurfaceClass =
    readingTheme === 'night'
      ? 'bg-[#0C121A] text-[#EAEFF6] border-[#243850]'
      : readingTheme === 'ivory'
      ? 'bg-[#FFFFFF] text-[#182230] border-[#D8DFE8]'
      : 'bg-[#FCF8EE] text-[#1C211D] border-[#DECFA9]';

  const barSurfaceClass =
    readingTheme === 'night'
      ? 'bg-[#0F1824]/92 text-[#E7D4A6] border-[#243850]'
      : readingTheme === 'ivory'
      ? 'bg-white/92 text-[#1B365D] border-[#E4E9F0]'
      : 'bg-[#F8F1E1]/92 text-[#1B365D] border-[#DFD2B0]';

  const activeImgSrc =
    imageStage === 'primary'
      ? getMadinahPrimaryImageUrl(currentPage)
      : getMadinahBackupImageUrl(currentPage);

  const showScanView = viewMode === 'scan' && imageStage !== 'failed';

  return (
    <div
      className={`animate-soft-in relative w-full sm:max-w-[780px] mx-auto transition-colors min-h-[calc(100dvh-64px)] sm:min-h-0 flex flex-col ${paperSurfaceClass} sm:rounded-3xl sm:border sm:shadow-sm overflow-x-clip`}
    >
      {/* Screen Dimmer overlay */}
      {brightness < 100 && (
        <div
          className="fixed inset-0 bg-black pointer-events-none z-50 transition-opacity duration-150"
          style={{ opacity: Math.min(0.65, ((100 - brightness) / 100) * 0.72) }}
          aria-hidden="true"
        />
      )}

      {/* Slim Top Mushaf Header Bar (toggled by tapping center of page on mobile for full-screen immersion) */}
      <div
        className={`sticky top-0 lg:static z-20 transition-opacity duration-200 ${
          hudVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none h-0 overflow-hidden'
        }`}
      >
        <div
          className={`flex items-center justify-between gap-2 px-2.5 sm:px-4 h-11 sm:h-12 border-b backdrop-blur-md pt-safe ${barSurfaceClass}`}
        >
          {/* Right: Index button with Surah & Juz */}
          <button
            onClick={() => setIndexOpen(true)}
            className="min-h-[36px] px-2.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold cursor-pointer min-w-0 truncate"
            aria-label="فتح الفهرس"
          >
            <List className="w-4 h-4 shrink-0 text-[#C5A059]" />
            <span className="truncate">سورة {currentSurahName}</span>
            <span className="opacity-55 font-normal hidden sm:inline">·</span>
            <span className="text-[11px] sm:text-xs font-medium opacity-80 tabular-nums shrink-0">
              ج {toArabicDigits(currentJuz)} · ص {toArabicDigits(currentPage)}
            </span>
          </button>

          {/* Left: Quick Actions */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => {
                onToggleBookmark(currentPage);
                triggerHaptic(18);
              }}
              className={`w-9 h-9 rounded-lg flex items-center justify-center transition cursor-pointer ${
                isBookmarked ? 'text-[#C5A059]' : 'opacity-75 hover:opacity-100'
              }`}
              aria-label={isBookmarked ? 'إزالة العلامة المرجعية' : 'حفظ علامة مرجعية'}
            >
              {isBookmarked ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
            </button>

            {bookmarkPage && bookmarkPage !== currentPage && (
              <button
                onClick={() => goToPage(bookmarkPage)}
                className="px-2 h-8 rounded-lg text-[11px] font-semibold bg-[#C5A059]/18 text-[#9E782B] dark:text-[#E7D4A6] cursor-pointer whitespace-nowrap"
                title="العودة للعلامة المرجعية"
              >
                ص {toArabicDigits(bookmarkPage)}
              </button>
            )}

            <button
              onClick={() => {
                const nextMode = viewMode === 'scan' ? 'text' : 'scan';
                setViewMode(nextMode);
                if (nextMode === 'scan') setImageStage('primary');
              }}
              className="w-9 h-9 rounded-lg flex items-center justify-center opacity-80 hover:opacity-100 transition cursor-pointer"
              title={viewMode === 'scan' ? 'التبديل للنص العثماني' : 'التبديل لصفحة المصحف المصوّرة'}
              aria-label="تبديل وضع العرض"
            >
              {viewMode === 'scan' ? <FileText className="w-4 h-4" /> : <FileImage className="w-4 h-4" />}
            </button>

            <button
              onClick={() => setControlsOpen((v) => !v)}
              className={`w-9 h-9 rounded-lg flex items-center justify-center transition cursor-pointer ${
                controlsOpen ? 'text-[#C5A059] bg-[#C5A059]/15' : 'opacity-80 hover:opacity-100'
              }`}
              aria-label="إعدادات القراءة"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Expandable Controls Drawer */}
        {controlsOpen && (
          <div className="bg-[var(--bg-surface)] text-[var(--text-main)] border-b border-[var(--border-subtle)] p-4 grid grid-cols-1 sm:grid-cols-3 gap-4 animate-soft-in shadow-sm">
            {viewMode === 'scan' ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                  <span>تكبير الصفحة</span>
                  <span className="tabular-nums font-semibold">٪{toArabicDigits(Math.round(zoom * 100))}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setZoom((z) => Math.max(1, Number((z - 0.15).toFixed(2))))}
                    className="w-9 h-9 rounded-lg border border-[var(--border-subtle)] flex items-center justify-center cursor-pointer"
                    aria-label="تصغير"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>
                  <input
                    type="range"
                    min={1}
                    max={1.75}
                    step={0.05}
                    value={zoom}
                    onChange={(e) => setZoom(Number(e.target.value))}
                    className="mufreh-slider flex-1"
                  />
                  <button
                    onClick={() => setZoom((z) => Math.min(1.75, Number((z + 0.15).toFixed(2))))}
                    className="w-9 h-9 rounded-lg border border-[var(--border-subtle)] flex items-center justify-center cursor-pointer"
                    aria-label="تكبير"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                  <span>حجم الخط</span>
                  <span className="tabular-nums font-semibold">{toArabicDigits(fontScale)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setFontScale((s) => Math.max(18, s - 2))}
                    className="w-9 h-9 rounded-lg border border-[var(--border-subtle)] text-sm font-bold cursor-pointer"
                  >
                    -
                  </button>
                  <input
                    type="range"
                    min={18}
                    max={38}
                    step={2}
                    value={fontScale}
                    onChange={(e) => setFontScale(Number(e.target.value))}
                    className="mufreh-slider flex-1"
                  />
                  <button
                    onClick={() => setFontScale((s) => Math.min(38, s + 2))}
                    className="w-9 h-9 rounded-lg border border-[var(--border-subtle)] text-sm font-bold cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <span className="block text-xs text-[var(--text-muted)]">لون الصفحة</span>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[var(--bg-muted)]">
                <button
                  onClick={() => setReadingTheme('parchment')}
                  className={`min-h-[34px] rounded-lg text-xs font-semibold cursor-pointer ${
                    readingTheme === 'parchment'
                      ? 'bg-[#FCF8EE] text-[#1B365D] shadow-xs border border-[#DECFA9]'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  دافئ
                </button>
                <button
                  onClick={() => setReadingTheme('ivory')}
                  className={`min-h-[34px] rounded-lg text-xs font-semibold cursor-pointer ${
                    readingTheme === 'ivory'
                      ? 'bg-white text-[#1B365D] shadow-xs'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  أبيض
                </button>
                <button
                  onClick={() => setReadingTheme('night')}
                  className={`min-h-[34px] rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer ${
                    readingTheme === 'night'
                      ? 'bg-[#142133] text-[#E7D4A6] shadow-xs'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  <Moon className="w-3 h-3" />
                  <span>ليلي</span>
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1">
                  <Sun className="w-3.5 h-3.5" />
                  الإضاءة
                </span>
                <span className="tabular-nums">٪{toArabicDigits(brightness)}</span>
              </div>
              <input
                type="range"
                min={30}
                max={100}
                step={5}
                value={brightness}
                onChange={(e) => setBrightness(Number(e.target.value))}
                className="mufreh-slider w-full mt-2"
              />
            </div>

            <div className="sm:col-span-3 pt-2.5 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2.5">
              <button
                onClick={handleWakeLockToggle}
                className={`min-h-[36px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                  wakeLockEnabled
                    ? 'border-[#C5A059] bg-[#C5A059]/14 text-[#8C6A24] dark:text-[#E7D4A6]'
                    : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
                }`}
              >
                {wakeLockEnabled ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                <span>{wakeLockActive ? 'الشاشة مضاءة' : 'إبقاء الشاشة مضاءة'}</span>
              </button>

              {offlineReady ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--primary)]">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>النص محفوظ بدون إنترنت ({toArabicDigits(TOTAL_MUSHAF_PAGES)} ص)</span>
                </span>
              ) : (
                <button
                  onClick={handleDownloadOffline}
                  disabled={downloading}
                  className="min-h-[36px] px-3.5 rounded-xl bg-[var(--primary)] text-white dark:text-[var(--accent-ink)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-70"
                >
                  {downloading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>{downloadLabel || `٪${toArabicDigits(downloadProgress)}`}</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-3.5 h-3.5" />
                      <span>حفظ النص كاملاً ({toArabicDigits(cachedCount)}/{toArabicDigits(TOTAL_MUSHAF_PAGES)})</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* FULL-SCREEN EDGE-TO-EDGE MUSHAF PAGE */}
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative flex-1 flex flex-col justify-center w-full"
      >
        {showScanView ? (
          <div
            className={`relative w-full ${
              zoom > 1 ? 'overflow-auto max-h-[84dvh]' : 'overflow-hidden'
            } flex-1 flex items-center justify-center py-0.5 sm:py-2`}
          >
            {!imageLoaded && (
              <div className="min-h-[75dvh] sm:min-h-[780px] flex flex-col items-center justify-center gap-3 text-[var(--text-muted)]">
                <Loader2 className="w-7 h-7 animate-spin text-[#C5A059]" />
                <p className="text-sm">جارٍ عرض الصفحة {toArabicDigits(currentPage)}...</p>
              </div>
            )}

            {/* Display full unclipped Madinah Mushaf page cleanly at 100% width */}
            <img
              key={`${currentPage}-${imageStage}`}
              src={activeImgSrc}
              alt={`صفحة ${currentPage} من مصحف المدينة المنورة - سورة ${currentSurahName}`}
              referrerPolicy="no-referrer"
              onLoad={() => setImageLoaded(true)}
              onError={() => {
                if (imageStage === 'primary') {
                  setImageStage('backup');
                } else {
                  setImageStage('failed');
                  onNotify('تم التبديل للنسخة النصية لعدم توفر الصورة حالياً');
                }
              }}
              className={`block mx-auto h-auto object-contain select-none transition-opacity duration-200 ${scanFilterClass} ${
                imageLoaded ? 'opacity-100' : 'opacity-0 absolute inset-0'
              }`}
              style={{
                width: zoom > 1 ? `${zoom * 100}%` : '100%',
                maxWidth: zoom > 1 ? 'none' : '100%',
              }}
              draggable={false}
            />

            {/* Tap Zones: Right = Prev, Center = Toggle HUD for Full Screen, Left = Next */}
            {imageLoaded && zoom === 1 && (
              <>
                <button
                  onClick={() => goToPage(currentPage + 1)}
                  className="absolute inset-y-0 left-0 w-[22%] cursor-pointer bg-transparent focus:outline-none"
                  aria-label="الصفحة التالية"
                />
                <button
                  onClick={() => setHudVisible((v) => !v)}
                  className="absolute inset-y-0 left-[22%] right-[22%] cursor-pointer bg-transparent focus:outline-none"
                  aria-label="إظهار أو إخفاء الشريط"
                />
                <button
                  onClick={() => goToPage(currentPage - 1)}
                  className="absolute inset-y-0 right-0 w-[22%] cursor-pointer bg-transparent focus:outline-none"
                  aria-label="الصفحة السابقة"
                />
              </>
            )}
          </div>
        ) : (
          <div className="p-4 sm:p-8 min-h-[75dvh] flex flex-col justify-center">
            {textLoading ? (
              <div className="py-20 flex flex-col items-center justify-center gap-3 text-[var(--text-muted)]">
                <Loader2 className="w-7 h-7 animate-spin text-[#C5A059]" />
                <p className="text-sm">جارٍ عرض الصفحة {toArabicDigits(currentPage)}...</p>
              </div>
            ) : textError ? (
              <div className="py-16 text-center space-y-4">
                <p className="text-sm text-[var(--text-muted)] max-w-md mx-auto leading-relaxed">
                  {textError}
                </p>
                <button
                  onClick={() => {
                    setViewMode('scan');
                    setImageStage('primary');
                  }}
                  className="min-h-[42px] px-5 rounded-xl bg-[var(--primary)] text-white dark:text-[var(--accent-ink)] text-sm font-semibold cursor-pointer"
                >
                  إعادة تحميل صفحة المصحف المصوّرة
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {surahGroups.map((group, gIdx) => {
                  const startsAtFirst = group.ayahs[0]?.numberInSurah === 1;
                  const showBasmala =
                    startsAtFirst && group.surahNumber !== 1 && group.surahNumber !== 9;
                  return (
                    <div key={`${group.surahNumber}-${gIdx}`}>
                      {startsAtFirst && <SurahBannerFrame title={group.surahName} />}
                      {showBasmala && (
                        <p
                          className={`font-quran text-center my-3 ${
                            readingTheme === 'night' ? 'text-[#E7D4A6]' : 'text-[var(--primary)]'
                          }`}
                          style={{ fontSize: `${Math.max(20, fontScale - 2)}px` }}
                        >
                          بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
                        </p>
                      )}
                      <div
                        className={`font-quran ${currentPage <= 2 ? 'text-center' : 'text-justify'}`}
                        style={{
                          fontSize: `${fontScale}px`,
                          lineHeight: currentPage <= 2 ? 2.6 : 2.35,
                          textAlignLast: 'center',
                        }}
                      >
                        {group.ayahs.map((ayah) => {
                          const text = stripLeadingBasmala(
                            ayah.text,
                            ayah.surahNumber,
                            ayah.numberInSurah
                          );
                          return (
                            <span key={ayah.number}>
                              {text}{' '}
                              <span
                                className="inline-block text-[#B8903D] dark:text-[#D6B97A] mx-0.5 select-none whitespace-nowrap"
                                style={{ fontSize: `${Math.max(16, fontScale * 0.78)}px` }}
                              >
                                ﴿{toArabicDigits(ayah.numberInSurah)}﴾
                              </span>{' '}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Slim Compact Bottom Page Pager Bar */}
      <div
        className={`flex items-center justify-between gap-2 px-3 py-2 border-t transition-opacity duration-200 ${barSurfaceClass} ${
          hudVisible ? 'opacity-100' : 'opacity-70'
        }`}
      >
        <button
          onClick={() => goToPage(currentPage - 1)}
          disabled={currentPage <= 1}
          className="min-h-[38px] px-3 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 text-xs sm:text-sm font-semibold inline-flex items-center gap-1 disabled:opacity-35 cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
          <span>السابقة</span>
        </button>

        <button
          onClick={() => {
            setIndexTab('page');
            setIndexOpen(true);
          }}
          className="min-h-[36px] px-3 rounded-xl text-xs font-bold tabular-nums hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
        >
          {toArabicDigits(currentPage)} / {toArabicDigits(TOTAL_MUSHAF_PAGES)}
        </button>

        <button
          onClick={() => goToPage(currentPage + 1)}
          disabled={currentPage >= TOTAL_MUSHAF_PAGES}
          className="min-h-[38px] px-3 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 text-xs sm:text-sm font-semibold inline-flex items-center gap-1 disabled:opacity-35 cursor-pointer"
        >
          <span>التالية</span>
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>

      {/* Index Bottom Sheet / Modal */}
      {indexOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setIndexOpen(false)}
        >
          <div
            className="w-full sm:max-w-lg max-h-[85vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[var(--bg-canvas)] text-[var(--text-main)] border border-[var(--border-subtle)] shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-slate-400/50 mx-auto mt-3 sm:hidden" />

            <div className="p-4 sm:p-5 border-b border-[var(--border-subtle)] space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="text-base sm:text-lg font-bold text-[var(--primary)]">
                  فهرس مصحف المدينة المنورة
                </h2>
                <button
                  onClick={() => setIndexOpen(false)}
                  className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--text-muted)] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                  aria-label="إغلاق الفهرس"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[var(--bg-muted)]">
                <button
                  onClick={() => setIndexTab('surahs')}
                  className={`min-h-[38px] rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer ${
                    indexTab === 'surahs'
                      ? 'bg-[var(--bg-surface)] text-[var(--primary)] shadow-xs'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  السور ({toArabicDigits(114)})
                </button>
                <button
                  onClick={() => setIndexTab('juz')}
                  className={`min-h-[38px] rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer ${
                    indexTab === 'juz'
                      ? 'bg-[var(--bg-surface)] text-[var(--primary)] shadow-xs'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  الأجزاء ({toArabicDigits(30)})
                </button>
                <button
                  onClick={() => setIndexTab('page')}
                  className={`min-h-[38px] rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer ${
                    indexTab === 'page'
                      ? 'bg-[var(--bg-surface)] text-[var(--primary)] shadow-xs'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  رقم الصفحة
                </button>
              </div>

              {indexTab === 'surahs' && (
                <div className="space-y-2.5">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[var(--text-muted)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="ابحث باسم السورة أو رقم الصفحة..."
                      className="w-full h-11 pr-10 pl-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[#C5A059]"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_SURAHS.map((qs) => (
                      <button
                        key={qs.page}
                        onClick={() => {
                          goToPage(qs.page);
                          setIndexOpen(false);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--primary)] hover:border-[#C5A059] transition cursor-pointer"
                      >
                        {qs.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-3 sm:p-4">
              {indexTab === 'surahs' && (
                <div className="divide-y divide-[var(--border-subtle)]">
                  {filteredSurahs.map((s) => (
                    <button
                      key={s.number}
                      onClick={() => {
                        goToPage(s.startPage);
                        setIndexOpen(false);
                      }}
                      className="w-full min-h-[58px] px-3 py-2.5 flex items-center justify-between gap-3 hover:bg-[var(--bg-surface)] rounded-xl transition text-right cursor-pointer"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-[var(--primary-soft)] text-[var(--primary)] text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                          {toArabicDigits(s.number)}
                        </span>
                        <div className="min-w-0">
                          <p className="font-serif-ar text-lg font-bold text-[var(--text-main)] leading-tight">
                            سورة {s.name}
                          </p>
                          <p className="text-xs text-[var(--text-muted)] mt-0.5">
                            {s.revelationType} · {toArabicDigits(s.ayahCount)} آية
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-[#A27F35] dark:text-[#D6B97A] tabular-nums shrink-0">
                        ص {toArabicDigits(s.startPage)}
                      </span>
                    </button>
                  ))}
                  {filteredSurahs.length === 0 && (
                    <p className="py-10 text-center text-sm text-[var(--text-muted)]">
                      لم يتم العثور على سورة مطابقة للبحث.
                    </p>
                  )}
                </div>
              )}

              {indexTab === 'juz' && (
                <div className="divide-y divide-[var(--border-subtle)]">
                  {JUZ_LIST.map((j) => (
                    <button
                      key={j.number}
                      onClick={() => {
                        goToPage(j.startPage);
                        setIndexOpen(false);
                      }}
                      className="w-full min-h-[56px] px-3 py-2.5 flex items-center justify-between gap-3 hover:bg-[var(--bg-surface)] rounded-xl transition text-right cursor-pointer"
                    >
                      <div className="flex items-center gap-3.5">
                        <span className="w-9 h-9 rounded-xl bg-[var(--primary-soft)] text-[var(--primary)] text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                          {toArabicDigits(j.number)}
                        </span>
                        <div>
                          <p className="text-sm font-bold text-[var(--text-main)]">{j.name}</p>
                          <p className="text-xs text-[var(--text-muted)]">يبدأ من سورة {j.startSurah}</p>
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-[#A27F35] dark:text-[#D6B97A] tabular-nums shrink-0">
                        ص {toArabicDigits(j.startPage)}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {indexTab === 'page' && (
                <form onSubmit={handleJumpSubmit} className="p-3 space-y-4">
                  <div className="space-y-2">
                    <label
                      htmlFor="jump-page-input"
                      className="block text-sm font-semibold text-[var(--text-main)]"
                    >
                      أدخل رقم الصفحة (١ – ٦٠٤)
                    </label>
                    <input
                      id="jump-page-input"
                      type="number"
                      min={1}
                      max={TOTAL_MUSHAF_PAGES}
                      value={jumpInput}
                      onChange={(e) => setJumpInput(e.target.value)}
                      className="w-full h-12 px-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-center text-lg font-bold tabular-nums text-[var(--text-main)] focus:outline-none focus:border-[#C5A059]"
                      autoFocus
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full h-12 rounded-xl bg-[var(--primary)] text-white dark:text-[var(--accent-ink)] text-sm font-bold cursor-pointer"
                  >
                    الانتقال إلى الصفحة
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
