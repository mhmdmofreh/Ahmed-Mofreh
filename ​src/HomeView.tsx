import React, { useMemo } from 'react';
import {
  BookOpen,
  Clock,
  HeartHandshake,
  Sun,
  Moon,
  CircleDot,
  ChevronLeft,
  Pencil,
  Copy,
  Share2,
  Bookmark,
} from 'lucide-react';
import { AppTab, ColorPalette, DeceasedPhotoSettings, DedicationSettings, MoreSection, PrayerSettings } from '../types';
import {
  copyToClipboard,
  formatCountdown,
  formatGregorianDate,
  formatHijriDate,
  formatPrayerTime,
  getShortDedicationDua,
  getWhatsAppShareUrl,
  shareText,
  toArabicDigits,
} from '../lib/utils';
import { calculatePrayerSchedule } from '../lib/prayerCalc';
import { DECEASED_DUAS, formatDuaText } from '../data/duas';
import { getSurahNameByPage } from '../data/surahs';
import { GoldDivider } from './IslamicOrnament';

interface HomeViewProps {
  dedication: DedicationSettings;
  deceasedPhoto: DeceasedPhotoSettings;
  prayerSettings: PrayerSettings;
  palette: ColorPalette;
  now: Date;
  bookmarkPage: number | null;
  lastReadPage: number;
  totalTasbihCount: number;
  onNavigate: (tab: AppTab, moreSub?: MoreSection) => void;
  onOpenMushafAtPage: (page: number) => void;
  onNotify: (msg: string) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  dedication,
  deceasedPhoto,
  prayerSettings,
  palette,
  now,
  bookmarkPage,
  lastReadPage,
  totalTasbihCount,
  onNavigate,
  onOpenMushafAtPage,
  onNotify,
}) => {
  const schedule = useMemo(
    () => calculatePrayerSchedule(prayerSettings.lat, prayerSettings.lng, prayerSettings.method, now),
    [prayerSettings.lat, prayerSettings.lng, prayerSettings.method, now]
  );

  const hijriDate = useMemo(() => formatHijriDate(now), [now.toDateString()]);
  const gregorianDate = useMemo(() => formatGregorianDate(now), [now.toDateString()]);
  const isEvening = now.getHours() >= 15 || now.getHours() < 3;

  const shortDua =
    dedication.customShortDua.trim() || getShortDedicationDua(dedication.pronoun);

  const dailyDuaIndex = now.getDate() % Math.min(20, DECEASED_DUAS.length);
  const featuredDuaText = formatDuaText(
    DECEASED_DUAS[dailyDuaIndex],
    dedication.deceasedName,
    dedication.pronoun
  );

  const targetPage = bookmarkPage ?? lastReadPage ?? 1;
  const targetSurahName = getSurahNameByPage(targetPage);

  const hasBannerPhoto =
    Boolean(deceasedPhoto.dataUrl) &&
    (deceasedPhoto.mode === 'both' || deceasedPhoto.mode === 'banner');

  const heroImage = hasBannerPhoto
    ? deceasedPhoto.dataUrl!
    : palette === 'green'
    ? '/src/assets/images/hero_sadaqah_bg_1798402751727.jpg'
    : '/src/assets/images/hero_blue_sanctuary_1798403383179.jpg';

  const heroSurfaceClass = palette === 'green' ? 'bg-[#1B4332]' : 'bg-[#1B365D]';
  const prayerSurfaceClass = palette === 'green' ? 'bg-[#162B22]' : 'bg-[#162B47]';

  const appShareMessage = `تطبيق «مُفرح» صدقة جارية على روح ${dedication.deceasedName}\n${shortDua}\nيضم مصحف المدينة المنورة كاملاً، مواقيت الصلاة، أدعية للمتوفي، الأذكار، والمسبحة الإلكترونية.\n${typeof window !== 'undefined' ? window.location.origin : ''}`;

  const handleCopyFeatured = async () => {
    const ok = await copyToClipboard(featuredDuaText);
    onNotify(ok ? 'تم نسخ الدعاء بنجاح' : 'تعذّر النسخ');
  };

  const handleShareApp = async () => {
    const res = await shareText('تطبيق مُفرح — صدقة جارية', appShareMessage);
    if (res === 'copied') onNotify('تم نسخ رابط التطبيق للمشاركة');
  };

  return (
    <div className="animate-soft-in space-y-6 lg:space-y-8 pb-6">
      {/* Top 2-Column Hero Grid on Desktop, Stacked on Mobile */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-stretch">
        {/* Sadaqah Jariyah Dedication Banner */}
        <section
          aria-label="إهداء الصدقة الجارية"
          className={`lg:col-span-7 relative overflow-hidden rounded-3xl ${heroSurfaceClass} text-white min-h-[250px] sm:min-h-[270px] flex flex-col justify-between p-6 sm:p-8 shadow-sm transition-colors duration-300`}
        >
          <img
            key={heroImage}
            src={heroImage}
            alt="قوس معماري إسلامي هادئ"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-58"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = 'none';
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(to top, var(--hero-from), var(--hero-via), var(--hero-to))',
            }}
            aria-hidden="true"
          />

          <div className="relative z-10 flex items-center justify-between gap-3">
            <span className="text-xs sm:text-sm font-medium text-[#E5C98B]">
              صدقة جارية بإذن الله تعالى
            </span>
            <button
              onClick={() => onNavigate('more', 'settings')}
              className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-xl bg-white/12 hover:bg-white/20 text-xs font-medium text-white/95 transition cursor-pointer whitespace-nowrap shrink-0"
              aria-label="تعديل بيانات الإهداء"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>تعديل الإهداء</span>
            </button>
          </div>

          <div className="relative z-10 text-center my-4 sm:my-6 space-y-2.5">
            <p className="text-sm sm:text-base text-white/85 font-normal">
              صدقة جارية على روح
            </p>
            <h1 className="font-serif-ar text-3xl sm:text-4xl lg:text-[2.65rem] font-bold text-white leading-snug text-balance">
              {dedication.deceasedName || 'فقيدنا الغالي'}
            </h1>
            {dedication.deathDate.trim() && (
              <p className="text-xs sm:text-sm text-[#E5C98B] tabular-nums">
                تاريخ الوفاة: {dedication.deathDate}
              </p>
            )}
            <GoldDivider className="py-1 opacity-85" />
            <p className="font-serif-ar text-base sm:text-lg text-white/92 max-w-lg mx-auto leading-relaxed">
              {shortDua}
            </p>
          </div>

          <div className="relative z-10 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => onNavigate('dua')}
              className="min-h-[44px] px-6 rounded-xl bg-[#C5A059] hover:bg-[#b8924c] text-[#0D1521] text-sm font-bold transition active:scale-[0.98] cursor-pointer whitespace-nowrap"
            >
              اقرأ الدعاء للمتوفي
            </button>
            <button
              onClick={() => onOpenMushafAtPage(targetPage)}
              className="min-h-[44px] px-5 rounded-xl bg-white/12 hover:bg-white/22 text-white text-sm font-medium transition active:scale-[0.98] cursor-pointer whitespace-nowrap inline-flex items-center gap-2"
            >
              <BookOpen className="w-4 h-4 text-[#E5C98B]" />
              <span>{bookmarkPage ? `متابعة القراءة (ص ${toArabicDigits(bookmarkPage)})` : 'فتح المصحف'}</span>
            </button>
          </div>
        </section>

        {/* Next Prayer Countdown Card */}
        <section
          aria-label="الصلاة القادمة"
          className={`lg:col-span-5 relative overflow-hidden rounded-3xl ${prayerSurfaceClass} text-white p-6 sm:p-7 flex flex-col justify-between shadow-sm transition-colors duration-300`}
        >
          <img
            src="/src/assets/images/prayer_dawn_bg_1798402751571.jpg"
            alt="فناء مسجد هادئ وقت الفجر"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-48"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = 'none';
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(to bottom, var(--hero-to), var(--hero-via), var(--hero-from))',
            }}
            aria-hidden="true"
          />

          <div className="relative z-10 flex items-start justify-between gap-3">
            <div>
              <p className="text-xs text-[#E5C98B] font-medium">الصلاة القادمة</p>
              <p className="text-xs text-white/80 mt-1">{prayerSettings.locationLabel}</p>
            </div>
            <button
              onClick={() => onNavigate('prayer')}
              className="inline-flex items-center gap-1 min-h-[36px] text-xs font-medium text-white/90 hover:text-[#E5C98B] transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>كل المواقيت</span>
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          <div className="relative z-10 my-5 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl sm:text-4xl font-bold text-white leading-none">
                {schedule.nextPrayer.label}
              </h2>
              <p className="text-sm sm:text-base text-[#E5C98B] mt-2 tabular-nums font-medium">
                {formatPrayerTime(schedule.nextPrayer.time)}
              </p>
            </div>
            <div className="text-left">
              <p className="text-xs text-white/75 mb-1">متبقي</p>
              <p
                dir="ltr"
                className="text-2xl sm:text-3xl font-bold text-white tabular-nums tracking-wide"
              >
                {formatCountdown(schedule.nextPrayer.remainingMs)}
              </p>
            </div>
          </div>

          <div className="relative z-10 pt-3.5 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-xs text-white/80">
            <span>{hijriDate}</span>
            <span className="text-white/55 hidden sm:inline" aria-hidden="true">·</span>
            <span className="text-white/70">{gregorianDate}</span>
          </div>
        </section>
      </div>

      {/* Quick Access Section */}
      <section aria-label="الأقسام الرئيسية" className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-bold text-[var(--primary)]">
            الأقسام الرئيسية
          </h2>
          <span className="text-xs text-[var(--text-muted)]">
            يعمل معظمه بدون إنترنت
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          <button
            onClick={() => onOpenMushafAtPage(targetPage)}
            className="group col-span-2 sm:col-span-1 text-right p-4 sm:p-5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[#C5A059] transition flex sm:flex-col items-center sm:items-start justify-between sm:justify-start gap-3.5 cursor-pointer active:scale-[0.98]"
          >
            <div className="flex items-center gap-3.5 sm:flex-col sm:items-start sm:gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-[var(--primary-soft)] flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5 text-[var(--primary)]" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-[var(--text-main)]">
                  مصحف المدينة
                </h3>
                <p className="text-xs text-[var(--text-muted)] mt-0.5 flex items-center gap-1">
                  {bookmarkPage && <Bookmark className="w-3 h-3 text-[#C5A059] shrink-0" />}
                  <span className="truncate">
                    سورة {targetSurahName} · ص {toArabicDigits(targetPage)}
                  </span>
                </p>
              </div>
            </div>
            <ChevronLeft className="w-4 h-4 text-[var(--text-muted)] sm:hidden shrink-0" />
          </button>

          <button
            onClick={() => onNavigate('prayer')}
            className="group text-right p-4 sm:p-5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[#C5A059] transition flex flex-col items-start gap-3.5 cursor-pointer active:scale-[0.98]"
          >
            <div className="w-11 h-11 rounded-xl bg-[var(--primary-soft)] flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5 text-[var(--primary)]" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[var(--text-main)]">
                مواقيت الصلاة
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5 tabular-nums">
                {schedule.nextPrayer.label} · {formatPrayerTime(schedule.nextPrayer.time)}
              </p>
            </div>
          </button>

          <button
            onClick={() => onNavigate('dua')}
            className="group text-right p-4 sm:p-5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[#C5A059] transition flex flex-col items-start gap-3.5 cursor-pointer active:scale-[0.98]"
          >
            <div className="w-11 h-11 rounded-xl bg-[var(--primary-soft)] flex items-center justify-center shrink-0">
              <HeartHandshake className="w-5 h-5 text-[var(--primary)]" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[var(--text-main)]">
                الدعاء للمتوفي
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                {toArabicDigits(DECEASED_DUAS.length)} دعاءً مأثوراً
              </p>
            </div>
          </button>

          <button
            onClick={() => onNavigate('more', 'adhkar')}
            className="group text-right p-4 sm:p-5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[#C5A059] transition flex flex-col items-start gap-3.5 cursor-pointer active:scale-[0.98]"
          >
            <div className="w-11 h-11 rounded-xl bg-[var(--primary-soft)] flex items-center justify-center shrink-0">
              {isEvening ? (
                <Moon className="w-5 h-5 text-[var(--primary)]" />
              ) : (
                <Sun className="w-5 h-5 text-[var(--primary)]" />
              )}
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[var(--text-main)]">
                الأذكار
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                {isEvening ? 'أذكار المساء الآن' : 'أذكار الصباح الآن'}
              </p>
            </div>
          </button>

          <button
            onClick={() => onNavigate('more', 'tasbih')}
            className="group text-right p-4 sm:p-5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[#C5A059] transition flex flex-col items-start gap-3.5 cursor-pointer active:scale-[0.98]"
          >
            <div className="w-11 h-11 rounded-xl bg-[var(--primary-soft)] flex items-center justify-center shrink-0">
              <CircleDot className="w-5 h-5 text-[var(--primary)]" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[var(--text-main)]">
                المسبحة
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5 tabular-nums">
                الإجمالي: {toArabicDigits(totalTasbihCount)}
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* Bottom 2-column Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-stretch">
        <section
          aria-label="دعاء اليوم"
          className="lg:col-span-8 p-5 sm:p-6 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] islamic-border-card flex flex-col justify-between gap-4"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-semibold text-[#C5A059]">دعاء مختار من الأدعية</span>
            <div className="flex items-center gap-1">
              <button
                onClick={handleCopyFeatured}
                className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--bg-muted)] transition cursor-pointer"
                aria-label="نسخ الدعاء"
              >
                <Copy className="w-4 h-4" />
              </button>
              <a
                href={getWhatsAppShareUrl(`${featuredDuaText}\n\n— صدقة جارية على روح ${dedication.deceasedName}`)}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[36px] px-2.5 rounded-lg inline-flex items-center gap-1.5 text-xs font-medium text-[var(--primary)] hover:bg-[var(--bg-muted)] transition whitespace-nowrap"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>واتساب</span>
              </a>
            </div>
          </div>

          <p className="font-serif-ar text-lg sm:text-[1.35rem] leading-[2] text-[var(--text-main)]">
            {featuredDuaText}
          </p>

          <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between">
            <span className="text-xs text-[var(--text-muted)]">
              يُعرض الاسم والضمير تلقائياً حسب الإعدادات
            </span>
            <button
              onClick={() => onNavigate('dua')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--primary)] hover:underline cursor-pointer whitespace-nowrap"
            >
              <span>قراءة جميع الأدعية</span>
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>

        <section
          aria-label="مشاركة التطبيق كصدقة جارية"
          className="lg:col-span-4 p-5 sm:p-6 rounded-2xl bg-[var(--bg-muted)] border border-[var(--border-subtle)] flex flex-col justify-between gap-4"
        >
          <div className="space-y-2">
            <h3 className="text-base font-bold text-[var(--primary)]">
              شارك التطبيق كصدقة جارية
            </h3>
            <p className="text-sm text-[var(--text-muted)] leading-relaxed">
              الدال على الخير كفاعله. ساهم في نشر «مُفرح» ليصل الدعاء وقراءة القرآن لأكبر عدد من الأحبة.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5">
            <a
              href={getWhatsAppShareUrl(appShareMessage)}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] w-full rounded-xl bg-[var(--primary)] text-white dark:text-[var(--accent-ink)] text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-95 transition"
            >
              <Share2 className="w-4 h-4" />
              <span>مشاركة عبر واتساب</span>
            </a>
            <button
              onClick={handleShareApp}
              className="min-h-[44px] w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[var(--text-main)] text-sm font-medium hover:border-[#C5A059] transition cursor-pointer"
            >
              مشاركة أو نسخ الرابط
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
