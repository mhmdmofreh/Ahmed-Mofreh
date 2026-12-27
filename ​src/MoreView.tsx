import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Download,
  Loader2,
  Moon,
  Settings,
  Share2,
  Sun,
  CheckCircle2,
  Palette,
  ImagePlus,
  Trash2,
} from 'lucide-react';
import { ColorPalette, DeceasedPhotoSettings, DedicationSettings, MoreSection, PhotoDisplayMode, PronounMode } from '../types';
import { compressImageToDataUrl, getShortDedicationDua, getWhatsAppShareUrl, shareText, toArabicDigits } from '../lib/utils';
import {
  TOTAL_MUSHAF_PAGES,
  downloadFullQuranOffline,
  isFullQuranDownloaded,
} from '../lib/quranDb';
import { AdhkarView } from './AdhkarView';
import { TasbihView } from './TasbihView';
import { PWAInstallButton } from './PWAInstallButton';

interface MoreViewProps {
  section: MoreSection;
  onChangeSection: (section: MoreSection) => void;
  dedication: DedicationSettings;
  onUpdateDedication: (next: DedicationSettings) => void;
  deceasedPhoto: DeceasedPhotoSettings;
  onUpdatePhoto: (next: DeceasedPhotoSettings) => void;
  isDark: boolean;
  onToggleDark: () => void;
  palette: ColorPalette;
  onChangePalette: (palette: ColorPalette) => void;
  totalTasbihCount: number;
  onIncrementTotal: () => void;
  onResetTotal: () => void;
  onNotify: (msg: string) => void;
}

const PalettePicker: React.FC<{
  palette: ColorPalette;
  onChangePalette: (palette: ColorPalette) => void;
}> = ({ palette, onChangePalette }) => (
  <div className="grid grid-cols-2 gap-2.5">
    <button
      type="button"
      onClick={() => onChangePalette('blue')}
      className={`min-h-[54px] px-3.5 py-2.5 rounded-2xl border flex items-center gap-3 transition cursor-pointer ${
        palette === 'blue'
          ? 'border-[#C5A059] bg-[#1B365D]/8 dark:bg-[#C5A059]/12'
          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[#C5A059]/60'
      }`}
    >
      <span className="w-7 h-7 rounded-full bg-[#1B365D] border-2 border-[#C5A059] shrink-0" />
      <div className="text-right min-w-0">
        <p className="text-sm font-bold text-[var(--text-main)] leading-tight">أزرق إسلامي</p>
        <p className="text-[11px] text-[var(--text-muted)]">هادئ ومريح للعين</p>
      </div>
    </button>

    <button
      type="button"
      onClick={() => onChangePalette('green')}
      className={`min-h-[54px] px-3.5 py-2.5 rounded-2xl border flex items-center gap-3 transition cursor-pointer ${
        palette === 'green'
          ? 'border-[#C5A059] bg-[#1B4332]/8 dark:bg-[#C5A059]/12'
          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[#C5A059]/60'
      }`}
    >
      <span className="w-7 h-7 rounded-full bg-[#1B4332] border-2 border-[#C5A059] shrink-0" />
      <div className="text-right min-w-0">
        <p className="text-sm font-bold text-[var(--text-main)] leading-tight">أخضر زمردي</p>
        <p className="text-[11px] text-[var(--text-muted)]">طابع روحاني دافئ</p>
      </div>
    </button>
  </div>
);

export const MoreView: React.FC<MoreViewProps> = ({
  section,
  onChangeSection,
  dedication,
  onUpdateDedication,
  deceasedPhoto,
  onUpdatePhoto,
  isDark,
  onToggleDark,
  palette,
  onChangePalette,
  totalTasbihCount,
  onIncrementTotal,
  onResetTotal,
  onNotify,
}) => {
  const [nameInput, setNameInput] = useState(dedication.deceasedName);
  const [dateInput, setDateInput] = useState(dedication.deathDate);
  const [pronounInput, setPronounInput] = useState<PronounMode>(dedication.pronoun);
  const [shortDuaInput, setShortDuaInput] = useState(dedication.customShortDua);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [offlineReady, setOfflineReady] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadLabel, setDownloadLabel] = useState('');

  useEffect(() => {
    setNameInput(dedication.deceasedName);
    setDateInput(dedication.deathDate);
    setPronounInput(dedication.pronoun);
    setShortDuaInput(dedication.customShortDua);
  }, [dedication]);

  useEffect(() => {
    isFullQuranDownloaded().then(setOfflineReady).catch(() => {});
  }, []);

  if (section === 'adhkar') {
    return <AdhkarView onBack={() => onChangeSection('menu')} onNotify={onNotify} />;
  }

  if (section === 'tasbih') {
    return (
      <TasbihView
        totalCount={totalTasbihCount}
        onIncrementTotal={onIncrementTotal}
        onResetTotal={onResetTotal}
        onBack={() => onChangeSection('menu')}
        onNotify={onNotify}
      />
    );
  }

  if (section === 'settings') {
    const handleSave = (e: React.FormEvent) => {
      e.preventDefault();
      onUpdateDedication({
        deceasedName: nameInput.trim() || 'فقيدنا الغالي',
        deathDate: dateInput.trim(),
        pronoun: pronounInput,
        customShortDua: shortDuaInput.trim(),
      });
      onNotify('تم حفظ بيانات الإهداء بنجاح');
    };

    const handleDownloadQuran = async () => {
      if (downloading) return;
      setDownloading(true);
      const res = await downloadFullQuranOffline((_, lbl) => setDownloadLabel(lbl));
      setDownloading(false);
      if (res.success) {
        setOfflineReady(true);
        onNotify('تم حفظ المصحف كاملاً للقراءة بدون إنترنت');
      } else {
        onNotify(res.error || 'تعذّر تحميل المصحف');
      }
    };

    return (
      <div className="animate-soft-in space-y-5 pb-6 max-w-2xl mx-auto">
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => onChangeSection('menu')}
            className="w-10 h-10 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--primary)] cursor-pointer"
            aria-label="العودة"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[var(--primary)]">
              الإعدادات والألوان والإهداء
            </h1>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              تخصيص ألوان التطبيق وبيانات الصدقة الجارية والضمير المستخدم
            </p>
          </div>
        </div>

        {/* Deceased Photo as App Background */}
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[var(--text-main)] inline-flex items-center gap-2">
                <ImagePlus className="w-4 h-4 text-[#C5A059]" />
                <span>صورة المتوفي كخلفية للتطبيق</span>
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                تُحفظ الصورة محلياً على جهازك فقط وتظهر بشفافية هادئة ومريحة للقراءة
              </p>
            </div>
            {deceasedPhoto.dataUrl && (
              <button
                type="button"
                onClick={() => {
                  onUpdatePhoto({ ...deceasedPhoto, dataUrl: null });
                  onNotify('تمت إزالة صورة الخلفية');
                }}
                className="min-h-[36px] px-3 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold text-[#8C453E] dark:text-[#E09B93] inline-flex items-center gap-1 hover:border-[#8C453E]/50 cursor-pointer shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>إزالة</span>
              </button>
            )}
          </div>

          {deceasedPhoto.dataUrl && (
            <div className="space-y-4">
              <div className="relative h-40 w-full rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-muted)]">
                <img
                  src={deceasedPhoto.dataUrl}
                  alt="معاينة صورة المتوفي"
                  className="w-full h-full object-cover object-center"
                />
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-semibold text-[var(--text-muted)]">
                  مكان ظهور الصورة
                </span>
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[var(--bg-muted)]">
                  {(
                    [
                      { id: 'both', label: 'الخلفية والإهداء' },
                      { id: 'bg', label: 'خلفية التطبيق' },
                      { id: 'banner', label: 'بنر الإهداء' },
                    ] as { id: PhotoDisplayMode; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdatePhoto({ ...deceasedPhoto, mode: opt.id })}
                      className={`min-h-[36px] px-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                        deceasedPhoto.mode === opt.id
                          ? 'bg-[var(--primary)] text-white dark:text-[var(--accent-ink)]'
                          : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                  <span>درجة وضوح الصورة في الخلفية</span>
                  <span className="tabular-nums font-semibold">٪{toArabicDigits(deceasedPhoto.opacity)}</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={50}
                  step={5}
                  value={deceasedPhoto.opacity}
                  onChange={(e) =>
                    onUpdatePhoto({ ...deceasedPhoto, opacity: Number(e.target.value) })
                  }
                  className="mufreh-slider w-full"
                  aria-label="درجة وضوح الصورة في الخلفية"
                />
              </div>
            </div>
          )}

          <label className="w-full min-h-[48px] px-4 rounded-xl bg-[var(--primary)] text-white dark:text-[var(--accent-ink)] text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-95 transition cursor-pointer">
            {uploadingPhoto ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ImagePlus className="w-4 h-4" />
            )}
            <span>{deceasedPhoto.dataUrl ? 'تغيير صورة المتوفي' : 'اختيار صورة من الجهاز'}</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                setUploadingPhoto(true);
                try {
                  const dataUrl = await compressImageToDataUrl(file, 1280, 0.78);
                  onUpdatePhoto({ ...deceasedPhoto, dataUrl });
                  onNotify('تم حفظ صورة المتوفي وتعيينها خلفية بنجاح');
                } catch (err) {
                  onNotify((err as Error)?.message || 'تعذّر حفظ الصورة');
                } finally {
                  setUploadingPhoto(false);
                }
              }}
            />
          </label>
        </div>

        {/* Color Palette Selector */}
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-3xl p-5 sm:p-6 space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[var(--text-main)] inline-flex items-center gap-2">
              <Palette className="w-4 h-4 text-[#C5A059]" />
              <span>ألوان التطبيق</span>
            </h2>
            <button
              onClick={onToggleDark}
              className="min-h-[38px] px-3.5 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold inline-flex items-center gap-1.5 text-[var(--text-main)] cursor-pointer"
            >
              {isDark ? <Sun className="w-3.5 h-3.5 text-[#C5A059]" /> : <Moon className="w-3.5 h-3.5 text-[var(--primary)]" />}
              <span>{isDark ? 'الوضع النهاري' : 'الوضع الليلي'}</span>
            </button>
          </div>
          <PalettePicker palette={palette} onChangePalette={onChangePalette} />
        </div>

        <form
          onSubmit={handleSave}
          className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-3xl p-5 sm:p-6 space-y-4"
        >
          <div className="space-y-1.5">
            <label htmlFor="dec-name" className="block text-sm font-semibold text-[var(--text-main)]">
              اسم المتوفي / المتوفاة
            </label>
            <input
              id="dec-name"
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="مثال: الحاج محمد مُفرح"
              className="w-full h-12 px-4 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm text-[var(--text-main)] focus:outline-none focus:border-[#C5A059]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="dec-date" className="block text-sm font-semibold text-[var(--text-main)]">
              تاريخ الوفاة
            </label>
            <input
              id="dec-date"
              type="text"
              value={dateInput}
              onChange={(e) => setDateInput(e.target.value)}
              placeholder="مثال: ١٥ رمضان ١٤٤٦ هـ"
              className="w-full h-12 px-4 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm text-[var(--text-main)] focus:outline-none focus:border-[#C5A059]"
            />
          </div>

          <div className="space-y-2">
            <span className="block text-sm font-semibold text-[var(--text-main)]">
              الضمير المستخدم في الأدعية
            </span>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[var(--bg-muted)]">
              <button
                type="button"
                onClick={() => setPronounInput('male')}
                className={`min-h-[42px] rounded-lg text-sm font-semibold transition cursor-pointer ${
                  pronounInput === 'male'
                    ? 'bg-[var(--primary)] text-white dark:text-[var(--accent-ink)]'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                مذكر (رحمه الله)
              </button>
              <button
                type="button"
                onClick={() => setPronounInput('female')}
                className={`min-h-[42px] rounded-lg text-sm font-semibold transition cursor-pointer ${
                  pronounInput === 'female'
                    ? 'bg-[var(--primary)] text-white dark:text-[var(--accent-ink)]'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                مؤنث (رحمها الله)
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="dec-dua" className="block text-sm font-semibold text-[var(--text-main)]">
              دعاء قصير أسفل الاسم (اختياري)
            </label>
            <textarea
              id="dec-dua"
              rows={2}
              value={shortDuaInput}
              onChange={(e) => setShortDuaInput(e.target.value)}
              placeholder={getShortDedicationDua(pronounInput)}
              className="w-full p-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm text-[var(--text-main)] focus:outline-none focus:border-[#C5A059] resize-none"
            />
          </div>

          <button
            type="submit"
            className="w-full h-12 rounded-xl bg-[var(--primary)] text-white dark:text-[var(--accent-ink)] text-sm font-bold hover:opacity-95 transition cursor-pointer"
          >
            حفظ التعديلات
          </button>
        </form>

        {/* Offline Quran Text */}
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-3xl p-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[var(--text-main)]">
              المصحف بدون إنترنت (النسخة النصية)
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              {offlineReady
                ? `محفوظ كاملاً (${toArabicDigits(TOTAL_MUSHAF_PAGES)} صفحة)`
                : 'حمّل النص العثماني كاملاً للقراءة في أي وقت دون اتصال'}
            </p>
          </div>
          {offlineReady ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--primary)]">
              <CheckCircle2 className="w-4 h-4" />
              جاهز
            </span>
          ) : (
            <button
              onClick={handleDownloadQuran}
              disabled={downloading}
              className="min-h-[40px] px-4 rounded-xl bg-[var(--primary)] text-white dark:text-[var(--accent-ink)] text-xs font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-70"
            >
              {downloading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              <span>{downloading ? downloadLabel || 'جارٍ التحميل...' : 'تحميل الآن'}</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  // Default Menu Hub
  const shortDua =
    dedication.customShortDua.trim() || getShortDedicationDua(dedication.pronoun);
  const shareMessage = `تطبيق «مُفرح» صدقة جارية على روح ${dedication.deceasedName}\n${shortDua}\nيضم مصحف المدينة المنورة كاملاً، مواقيت الصلاة، أدعية للمتوفي، الأذكار، والمسبحة الإلكترونية.\n${typeof window !== 'undefined' ? window.location.origin : ''}`;

  const handleShare = async () => {
    const res = await shareText('تطبيق مُفرح — صدقة جارية', shareMessage);
    if (res === 'copied') onNotify('تم نسخ رابط التطبيق للمشاركة');
  };

  return (
    <div className="animate-soft-in space-y-5 pb-6 max-w-2xl mx-auto">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-[var(--primary)]">
          الأذكار والمسبحة والمزيد
        </h1>
        <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-0.5">
          أقسام تعمل بالكامل بدون إنترنت
        </p>
      </div>

      {/* Primary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <button
          onClick={() => onChangeSection('adhkar')}
          className="text-right p-5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[#C5A059] transition flex items-center justify-between gap-4 cursor-pointer active:scale-[0.98]"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[var(--primary-soft)] flex items-center justify-center shrink-0">
              <Sun className="w-5 h-5 text-[var(--primary)]" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--text-main)]">
                أذكار الصباح والمساء
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                عدّاد تكرار تفاعلي مع فضل كل ذكر
              </p>
            </div>
          </div>
          <ChevronLeft className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
        </button>

        <button
          onClick={() => onChangeSection('tasbih')}
          className="text-right p-5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[#C5A059] transition flex items-center justify-between gap-4 cursor-pointer active:scale-[0.98]"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[var(--primary-soft)] flex items-center justify-center shrink-0">
              <CircleDot className="w-5 h-5 text-[var(--primary)]" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--text-main)]">
                المسبحة الإلكترونية
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5 tabular-nums">
                الإجمالي: {toArabicDigits(totalTasbihCount)} تسبيحة
              </p>
            </div>
          </div>
          <ChevronLeft className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
        </button>
      </div>

      {/* Quick Color Theme Switcher right inside More */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-3xl p-4 sm:p-5 space-y-3">
        <p className="text-xs font-semibold text-[var(--text-muted)] inline-flex items-center gap-1.5">
          <Palette className="w-3.5 h-3.5 text-[#C5A059]" />
          <span>لون الواجهة</span>
        </p>
        <PalettePicker palette={palette} onChangePalette={onChangePalette} />
      </div>

      {/* Settings & Theme List */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-3xl overflow-hidden divide-y divide-[var(--border-subtle)]">
        <button
          onClick={() => onChangeSection('settings')}
          className="w-full min-h-[64px] px-5 py-3 flex items-center justify-between gap-4 hover:bg-[var(--bg-muted)]/60 transition text-right cursor-pointer"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[var(--bg-muted)] flex items-center justify-center shrink-0">
              <Settings className="w-4 h-4 text-[var(--primary)]" />
            </div>
            <div>
              <p className="text-sm font-bold text-[var(--text-main)]">
                تعديل بيانات الإهداء والإعدادات
              </p>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                {dedication.deceasedName} · {dedication.pronoun === 'female' ? 'مؤنث' : 'مذكر'}
              </p>
            </div>
          </div>
          <ChevronLeft className="w-4 h-4 text-[var(--text-muted)]" />
        </button>

        <button
          onClick={onToggleDark}
          className="w-full min-h-[64px] px-5 py-3 flex items-center justify-between gap-4 hover:bg-[var(--bg-muted)]/60 transition text-right cursor-pointer"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[var(--bg-muted)] flex items-center justify-center shrink-0">
              {isDark ? (
                <Sun className="w-4 h-4 text-[#C5A059]" />
              ) : (
                <Moon className="w-4 h-4 text-[var(--primary)]" />
              )}
            </div>
            <div>
              <p className="text-sm font-bold text-[var(--text-main)]">
                المظهر ({isDark ? 'ليلي' : 'نهاري'})
              </p>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                اضغط للتبديل بين الوضع النهاري والليلي
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold text-[var(--primary)]">تبديل</span>
        </button>

        <a
          href={getWhatsAppShareUrl(shareMessage)}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full min-h-[64px] px-5 py-3 flex items-center justify-between gap-4 hover:bg-[var(--bg-muted)]/60 transition text-right"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[var(--bg-muted)] flex items-center justify-center shrink-0">
              <Share2 className="w-4 h-4 text-[var(--primary)]" />
            </div>
            <div>
              <p className="text-sm font-bold text-[var(--text-main)]">
                مشاركة عبر واتساب
              </p>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                انشر التطبيق كصدقة جارية للأهل والأصدقاء
              </p>
            </div>
          </div>
          <ChevronLeft className="w-4 h-4 text-[var(--text-muted)]" />
        </a>

        <button
          onClick={handleShare}
          className="w-full min-h-[60px] px-5 py-3 flex items-center justify-between gap-4 hover:bg-[var(--bg-muted)]/60 transition text-right cursor-pointer"
        >
          <span className="text-sm font-medium text-[var(--primary)]">
            نسخ رابط التطبيق ومشاركته
          </span>
          <ChevronLeft className="w-4 h-4 text-[var(--text-muted)]" />
        </button>
      </div>

      <PWAInstallButton variant="card" />
    </div>
  );
};
