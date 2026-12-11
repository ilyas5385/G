import { Language, dayName, mealName, formatWhen } from './l10n';

export type ThemeChoice = 'system' | 'light' | 'dark';
export type SurfaceTone = 'slate' | 'warm' | 'cool';

export interface AccentPreset {
  id: string;
  labelAr: string;
  labelEn: string;
  light: string;
  dark: string;
}

export const ACCENT_PRESETS: AccentPreset[] = [
  { id: 'cobalt', labelAr: 'أزرق ملكي', labelEn: 'Cobalt', light: '#1d4ed8', dark: '#3b82f6' },
  { id: 'emerald', labelAr: 'زمردي', labelEn: 'Emerald', light: '#047857', dark: '#10b981' },
  { id: 'indigo', labelAr: 'نيلي', labelEn: 'Indigo', light: '#4338ca', dark: '#818cf8' },
  { id: 'amber', labelAr: 'كهرماني', labelEn: 'Amber', light: '#b45309', dark: '#f59e0b' },
  { id: 'rose', labelAr: 'قرمزي', labelEn: 'Rose', light: '#be123c', dark: '#fb7185' },
  { id: 'slate', labelAr: 'رمادي داكن', labelEn: 'Graphite', light: '#334155', dark: '#94a3b8' },
];

export const SURFACE_TONES: Record<
  SurfaceTone,
  {
    labelAr: string;
    labelEn: string;
    light: { bg: string; surface: string; surfaceAlt: string; border: string; inputBorder: string };
    dark: { bg: string; surface: string; surfaceAlt: string; border: string; inputBorder: string };
  }
> = {
  slate: {
    labelAr: 'رمادي محايد',
    labelEn: 'Neutral Slate',
    light: {
      bg: '#f8fafc',
      surface: '#ffffff',
      surfaceAlt: '#f1f5f9',
      border: '#e2e8f0',
      inputBorder: '#cbd5e1',
    },
    dark: {
      bg: '#0b1120',
      surface: '#111827',
      surfaceAlt: '#1e293b',
      border: '#1e293b',
      inputBorder: '#334155',
    },
  },
  warm: {
    labelAr: 'دافئ',
    labelEn: 'Warm Stone',
    light: {
      bg: '#faf9f6',
      surface: '#ffffff',
      surfaceAlt: '#f3f1ec',
      border: '#e6e2d8',
      inputBorder: '#d1cbc0',
    },
    dark: {
      bg: '#141311',
      surface: '#1c1a17',
      surfaceAlt: '#26231f',
      border: '#2d2a25',
      inputBorder: '#3f3b34',
    },
  },
  cool: {
    labelAr: 'أزرق هادئ',
    labelEn: 'Cool Mist',
    light: {
      bg: '#f4f8fc',
      surface: '#ffffff',
      surfaceAlt: '#eaf1f8',
      border: '#d9e4f0',
      inputBorder: '#c2d2e3',
    },
    dark: {
      bg: '#09131c',
      surface: '#0f1c29',
      surfaceAlt: '#172738',
      border: '#1e3247',
      inputBorder: '#2c445e',
    },
  },
};

function hexLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return 0.2;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLin = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
}

export function applyCustomColors(
  resolvedTheme: 'light' | 'dark',
  accentColor: string,
  surfaceTone: SurfaceTone
): void {
  const root = document.documentElement;
  const tone = SURFACE_TONES[surfaceTone] ?? SURFACE_TONES.slate;
  const pal = resolvedTheme === 'dark' ? tone.dark : tone.light;
  root.style.setProperty('--mb-bg', pal.bg);
  root.style.setProperty('--mb-surface', pal.surface);
  root.style.setProperty('--mb-surface-alt', pal.surfaceAlt);
  root.style.setProperty('--mb-border', pal.border);
  root.style.setProperty('--mb-input-border', pal.inputBorder);

  const preset = ACCENT_PRESETS.find((p) => p.id === accentColor);
  const resolvedAccent = preset
    ? resolvedTheme === 'dark'
      ? preset.dark
      : preset.light
    : /^#[0-9a-fA-F]{6}$/.test(accentColor)
      ? accentColor
      : resolvedTheme === 'dark'
        ? ACCENT_PRESETS[0].dark
        : ACCENT_PRESETS[0].light;

  root.style.setProperty('--mb-accent', resolvedAccent);
  root.style.setProperty(
    '--mb-accent-soft',
    `color-mix(in srgb, ${resolvedAccent} ${resolvedTheme === 'dark' ? '18%' : '11%'}, transparent)`
  );
  root.style.setProperty('--mb-accent-fg', hexLuminance(resolvedAccent) > 0.45 ? '#0f172a' : '#ffffff');
}

export type TaskStatus =
  | 'SCHEDULED'
  | 'RUNNING'
  | 'RETRY_WAIT'
  | 'SUCCESS'
  | 'FAILED'
  | 'UNKNOWN_RESULT'
  | 'CANCELLED';

export interface Depot {
  id: string;
  nameAr: string;
  nameEn: string;
  meals: number[]; // 1=Breakfast, 2=Lunch, 3=Dinner
}

export interface DayConfig {
  enabled: boolean;
  meals: Record<number, boolean>; // meal 1..3 -> checked
  depots: Record<number, string>; // meal 1..3 -> depotId
}

export interface ScheduleConfig {
  days: Record<number, DayConfig>; // 0..6 (Sunday..Saturday)
}

export interface BookingTask {
  id: string;
  accountId: string;
  date: string; // YYYY-MM-DD
  dayOfWeek: number; // 0..6
  meal: number; // 1..3
  depotId: string;
  depotName: string;
  status: TaskStatus;
  attempts: number;
  lastAttemptAt: number;
  nextRunAt: number;
  lastError: string;
}

export interface AccountProfile {
  id: string;
  username: string;
  label?: string;
  independent: boolean;
  authFailed: boolean;
  lastRunAt: number;
  lastLog: string;
  depots: Depot[];
  schedule: ScheduleConfig;
  tasks: BookingTask[];
}

export function accountDisplayName(account: Pick<AccountProfile, 'username' | 'label'>): string {
  const custom = account.label?.trim();
  return custom ? custom : account.username;
}

export interface AppState {
  theme: ThemeChoice;
  language: Language;
  accentColor: string;
  surfaceTone: SurfaceTone;
  autoBooking: boolean;
  bookingHour: number;
  bookingMinute: number;
  multiAccountsEnabled: boolean;
  activeAccountId: string;
  accounts: Record<string, AccountProfile>;
}

const STORAGE_KEY = 'mealbot_state_v1_22';
export const MAIN_ACCOUNT_ID = 'main';

export const DEFAULT_DEPOTS: Depot[] = [
  { id: 'R101', nameAr: 'المطعم المركزي - القطب الجامعي', nameEn: 'Central Restaurant - Main Campus', meals: [1, 2, 3] },
  { id: 'R102', nameAr: 'مطعم الإقامة الجامعية أ', nameEn: 'Residence A Dining Hall', meals: [1, 2, 3] },
  { id: 'R103', nameAr: 'مطعم الإقامة الجامعية ب', nameEn: 'Residence B Dining Hall', meals: [1, 2, 3] },
  { id: 'R104', nameAr: 'مطعم كلية العلوم والتكنولوجيا', nameEn: 'Faculty of Science & Tech Refectory', meals: [2, 3] },
  { id: 'R105', nameAr: 'مقصف الصباح السريع', nameEn: 'Morning Express Canteen', meals: [1] },
];

export function createEmptySchedule(depots: Depot[] = DEFAULT_DEPOTS): ScheduleConfig {
  const days: Record<number, DayConfig> = {};
  for (let d = 0; d < 7; d++) {
    const defaultDepots: Record<number, string> = {};
    for (let m = 1; m <= 3; m++) {
      const first = depots.find((dep) => dep.meals.includes(m));
      defaultDepots[m] = first ? first.id : '';
    }
    days[d] = {
      enabled: d >= 0 && d <= 4, // Sun..Thu enabled by default for quick clarity
      meals: { 1: false, 2: false, 3: false },
      depots: defaultDepots,
    };
  }
  return { days };
}

export function createDefaultState(): AppState {
  return {
    theme: 'system',
    language: 'ar',
    accentColor: 'cobalt',
    surfaceTone: 'slate',
    autoBooking: false,
    bookingHour: 10,
    bookingMinute: 0,
    multiAccountsEnabled: false,
    activeAccountId: MAIN_ACCOUNT_ID,
    accounts: {},
  };
}

export function createPreviewState(): AppState {
  const schedule = createEmptySchedule(DEFAULT_DEPOTS);
  for (let d = 0; d <= 4; d++) {
    schedule.days[d] = {
      ...schedule.days[d],
      enabled: true,
      meals: { 1: d % 2 === 0, 2: true, 3: d !== 4 },
    };
  }

  const now = Date.now();
  const nextRun = nextDailyRunTimestamp(10, 0);
  const fmtDate = (offset: number) => {
    const dt = new Date();
    dt.setDate(dt.getDate() + offset);
    const yyyy = dt.getFullYear();
    const mm = String(dt.getMonth() + 1).padStart(2, '0');
    const dd = String(dt.getDate()).padStart(2, '0');
    return { date: `${yyyy}-${mm}-${dd}`, dow: dt.getDay() };
  };

  const d0 = fmtDate(0);
  const d1 = fmtDate(1);
  const d2 = fmtDate(2);

  const sampleTasks: BookingTask[] = [
    {
      id: `${MAIN_ACCOUNT_ID}_${d0.date}_m2`,
      accountId: MAIN_ACCOUNT_ID,
      date: d0.date,
      dayOfWeek: d0.dow,
      meal: 2,
      depotId: 'R101',
      depotName: 'المطعم المركزي - القطب الجامعي',
      status: 'SUCCESS',
      attempts: 1,
      lastAttemptAt: now - 3600 * 1000 * 3,
      nextRunAt: 0,
      lastError: '',
    },
    {
      id: `${MAIN_ACCOUNT_ID}_${d1.date}_m2`,
      accountId: MAIN_ACCOUNT_ID,
      date: d1.date,
      dayOfWeek: d1.dow,
      meal: 2,
      depotId: 'R101',
      depotName: 'المطعم المركزي - القطب الجامعي',
      status: 'SCHEDULED',
      attempts: 0,
      lastAttemptAt: 0,
      nextRunAt: nextRun,
      lastError: '',
    },
    {
      id: `${MAIN_ACCOUNT_ID}_${d1.date}_m3`,
      accountId: MAIN_ACCOUNT_ID,
      date: d1.date,
      dayOfWeek: d1.dow,
      meal: 3,
      depotId: 'R102',
      depotName: 'مطعم الإقامة الجامعية أ',
      status: 'SCHEDULED',
      attempts: 0,
      lastAttemptAt: 0,
      nextRunAt: nextRun,
      lastError: '',
    },
    {
      id: `${MAIN_ACCOUNT_ID}_${d2.date}_m2`,
      accountId: MAIN_ACCOUNT_ID,
      date: d2.date,
      dayOfWeek: d2.dow,
      meal: 2,
      depotId: 'R104',
      depotName: 'مطعم كلية العلوم والتكنولوجيا',
      status: 'FAILED',
      attempts: 2,
      lastAttemptAt: now - 1800 * 1000,
      nextRunAt: 0,
      lastError: 'انتهت مهلة الاتصال بخادم WebEtu؛ يرجى إعادة الجدولة',
    },
  ];

  return {
    theme: 'system',
    language: 'ar',
    accentColor: 'cobalt',
    surfaceTone: 'slate',
    autoBooking: true,
    bookingHour: 10,
    bookingMinute: 0,
    multiAccountsEnabled: false,
    activeAccountId: MAIN_ACCOUNT_ID,
    accounts: {
      [MAIN_ACCOUNT_ID]: {
        id: MAIN_ACCOUNT_ID,
        username: '202331048291',
        independent: true,
        authFailed: false,
        lastRunAt: now - 3600 * 1000 * 3,
        lastLog: 'تم حجز 1 وجبات',
        depots: DEFAULT_DEPOTS,
        schedule,
        tasks: sampleTasks,
      },
    },
  };
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createPreviewState();
    const parsed = JSON.parse(raw) as AppState;
    if (!parsed || typeof parsed !== 'object') return createPreviewState();
    return {
      ...createDefaultState(),
      ...parsed,
      accounts: parsed.accounts ?? {},
    };
  } catch {
    return createPreviewState();
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function resolveEffectiveSchedule(state: AppState, accountId: string): ScheduleConfig {
  const account = state.accounts[accountId];
  const main = state.accounts[MAIN_ACCOUNT_ID];
  if (!account) return createEmptySchedule();
  if (accountId === MAIN_ACCOUNT_ID || account.independent || !main) {
    return account.schedule;
  }
  return main.schedule;
}

export function resolveEffectiveDepots(state: AppState, accountId: string): Depot[] {
  const account = state.accounts[accountId];
  const main = state.accounts[MAIN_ACCOUNT_ID];
  if (!account) return DEFAULT_DEPOTS;
  if (accountId === MAIN_ACCOUNT_ID || account.independent || !main) {
    return account.depots.length > 0 ? account.depots : DEFAULT_DEPOTS;
  }
  return main.depots.length > 0 ? main.depots : DEFAULT_DEPOTS;
}

export function nextDailyRunTimestamp(hour: number, minute: number): number {
  const now = new Date();
  const next = new Date(now);
  next.setHours(hour, minute, 0, 0);
  if (next.getTime() <= now.getTime()) {
    next.setDate(next.getDate() + 1);
  }
  return next.getTime();
}

export function syncTasksForAccount(
  state: AppState,
  accountId: string,
  nextRunAt: number
): BookingTask[] {
  const account = state.accounts[accountId];
  if (!account) return [];
  const schedule = resolveEffectiveSchedule(state, accountId);
  const depots = resolveEffectiveDepots(state, accountId);

  const existingById = new Map<string, BookingTask>();
  for (const t of account.tasks) {
    existingById.set(t.id, t);
  }

  const nextTasks: BookingTask[] = [];
  const preservedNonWindow = account.tasks.filter((t) => t.status === 'SUCCESS' || t.status === 'FAILED' || t.status === 'UNKNOWN_RESULT');
  const seenIds = new Set<string>();

  const today = new Date();
  for (let offset = 1; offset <= 3; offset++) {
    const target = new Date(today);
    target.setDate(today.getDate() + offset);
    const yyyy = target.getFullYear();
    const mm = String(target.getMonth() + 1).padStart(2, '0');
    const dd = String(target.getDate()).padStart(2, '0');
    const dateStr = `${yyyy}-${mm}-${dd}`;
    const dow = target.getDay();
    const dayCfg = schedule.days[dow];
    if (!dayCfg || !dayCfg.enabled) continue;

    for (let meal = 1; meal <= 3; meal++) {
      if (!dayCfg.meals[meal]) continue;
      const depotId = dayCfg.depots[meal] || '';
      const depotObj = depots.find((d) => d.id === depotId);
      const depotName = depotObj
        ? state.language === 'en'
          ? depotObj.nameEn
          : depotObj.nameAr
        : depotId || '—';

      const id = `${accountId}_${dateStr}_m${meal}`;
      seenIds.add(id);
      const prev = existingById.get(id);
      if (prev && (prev.status === 'SUCCESS' || prev.status === 'FAILED' || prev.status === 'UNKNOWN_RESULT')) {
        nextTasks.push({ ...prev, depotId, depotName });
      } else {
        nextTasks.push({
          id,
          accountId,
          date: dateStr,
          dayOfWeek: dow,
          meal,
          depotId,
          depotName,
          status: 'SCHEDULED',
          attempts: prev?.attempts ?? 0,
          lastAttemptAt: prev?.lastAttemptAt ?? 0,
          nextRunAt,
          lastError: prev?.lastError ?? '',
        });
      }
    }
  }

  for (const old of preservedNonWindow) {
    if (!seenIds.has(old.id)) {
      nextTasks.push(old);
    }
  }

  nextTasks.sort((a, b) => (a.date === b.date ? a.meal - b.meal : a.date.localeCompare(b.date)));
  return nextTasks;
}

export function statusBadgeMeta(lang: Language, status: TaskStatus): {
  label: string;
  code: string;
  tone: 'green' | 'red' | 'blue' | 'amber' | 'neutral';
} {
  switch (status) {
    case 'SUCCESS':
      return { label: lang === 'en' ? 'Booked' : 'تم الحجز', code: 'SUCCESS', tone: 'green' };
    case 'FAILED':
      return { label: lang === 'en' ? 'Failed' : 'فشل', code: 'FAILED', tone: 'red' };
    case 'UNKNOWN_RESULT':
      return {
        label: lang === 'en' ? 'Uncertain result' : 'نتيجة غير مؤكدة',
        code: 'UNKNOWN_RESULT',
        tone: 'red',
      };
    case 'RETRY_WAIT':
      return {
        label: lang === 'en' ? 'Waiting to retry' : 'بانتظار إعادة المحاولة',
        code: 'RETRY_WAIT',
        tone: 'amber',
      };
    case 'RUNNING':
      return { label: lang === 'en' ? 'Running' : 'قيد التنفيذ', code: 'RUNNING', tone: 'blue' };
    case 'CANCELLED':
      return { label: lang === 'en' ? 'Cancelled' : 'ملغاة', code: 'CANCELLED', tone: 'neutral' };
    case 'SCHEDULED':
    default:
      return { label: lang === 'en' ? 'Scheduled' : 'مجدولة', code: 'SCHEDULED', tone: 'blue' };
  }
}

export function taskSummaryLine(lang: Language, task: BookingTask): string {
  const parts: string[] = [];
  const depotLabel = task.depotName || task.depotId || '—';
  parts.push(
    lang === 'en'
      ? `Restaurant: ${depotLabel} • Attempts: ${task.attempts}`
      : `المطعم: ${depotLabel} • المحاولات: ${task.attempts}`
  );
  if (task.lastAttemptAt > 0) {
    parts.push(
      (lang === 'en' ? 'Last attempt: ' : 'آخر محاولة: ') + formatWhen(lang, task.lastAttemptAt)
    );
  }
  if (task.status === 'SCHEDULED' || task.status === 'RETRY_WAIT') {
    parts.push(
      (lang === 'en' ? 'Next run: ' : 'التنفيذ القادم: ') + formatWhen(lang, task.nextRunAt)
    );
  }
  if (task.lastError) {
    parts.push((lang === 'en' ? 'Details: ' : 'التفاصيل: ') + task.lastError);
  }
  return parts.join('\n');
}

export function taskHeaderTitle(lang: Language, task: BookingTask): string {
  return `${task.date} (${dayName(lang, task.dayOfWeek)}) — ${mealName(lang, task.meal)}`;
}
