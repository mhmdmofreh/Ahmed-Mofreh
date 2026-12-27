export type AppTab = 'home' | 'mushaf' | 'prayer' | 'dua' | 'more';

export type MoreSection = 'menu' | 'adhkar' | 'tasbih' | 'settings';

export type ColorPalette = 'blue' | 'green';

export type PronounMode = 'male' | 'female';

export type CalcMethodKey =
  | 'Egyptian'
  | 'UmmAlQura'
  | 'MuslimWorldLeague'
  | 'Karachi'
  | 'NorthAmerica'
  | 'Dubai'
  | 'Kuwait'
  | 'Qatar';

export type PrayerKey = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export type PhotoDisplayMode = 'both' | 'banner' | 'bg';

export interface DeceasedPhotoSettings {
  dataUrl: string | null;
  mode: PhotoDisplayMode;
  opacity: number; // 10 to 50 for full app background subtlety
}

export interface DedicationSettings {
  deceasedName: string;
  deathDate: string;
  pronoun: PronounMode;
  customShortDua: string;
}

export interface PrayerSettings {
  mode: 'city' | 'gps';
  cityId: string;
  lat: number;
  lng: number;
  locationLabel: string;
  method: CalcMethodKey;
  notifications: Record<Exclude<PrayerKey, 'sunrise'>, boolean>;
  soundEnabled: boolean;
}

export interface CityInfo {
  id: string;
  name: string;
  country: string;
  lat: number;
  lng: number;
  defaultMethod: CalcMethodKey;
}

export interface SurahInfo {
  number: number;
  name: string;
  revelationType: 'مكية' | 'مدنية';
  ayahCount: number;
  startPage: number;
}

export interface JuzInfo {
  number: number;
  name: string;
  startPage: number;
  startSurah: string;
}

export interface QuranAyah {
  number: number;
  numberInSurah: number;
  text: string;
  surahNumber: number;
  surahName: string;
  juz: number;
  hizbQuarter: number;
  page: number;
  sajda?: boolean;
}

export interface MushafPageData {
  page: number;
  ayahs: QuranAyah[];
  juz: number;
  surahNames: string[];
}

export interface DuaItem {
  id: number;
  male: string;
  female: string;
  isClosing?: boolean;
  isGeneral?: boolean;
}

export interface DhikrItem {
  id: string;
  text: string;
  virtue: string;
  count: number;
  note?: string;
}

export interface TasbihPhrase {
  id: string;
  text: string;
  isCustom?: boolean;
}
