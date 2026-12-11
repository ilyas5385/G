import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Eye,
  EyeOff,
  Globe,
  ListChecks,
  LogOut,
  Monitor,
  Moon,
  Palette,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Settings,
  Sun,
  Trash2,
  User,
  Users,
} from 'lucide-react';
import {
  ACCENT_PRESETS,
  AccountProfile,
  AppState,
  BookingTask,
  DEFAULT_DEPOTS,
  MAIN_ACCOUNT_ID,
  SURFACE_TONES,
  SurfaceTone,
  ThemeChoice,
  accountDisplayName,
  applyCustomColors,
  createEmptySchedule,
  createPreviewState,
  loadState,
  nextDailyRunTimestamp,
  resolveEffectiveDepots,
  resolveEffectiveSchedule,
  saveState,
  statusBadgeMeta,
  syncTasksForAccount,
  taskHeaderTitle,
} from './store';
import { Language, dayName, formatWhen, mealName, t } from './l10n';
import {
  Modal,
  Panel,
  PrimaryButton,
  SecondaryButton,
  TextInput,
  ToggleSwitch,
} from './components/UiKit';

type Route = 'login' | 'dashboard' | 'settings' | 'debug' | 'account-schedule';
type TaskFilter = 'all' | 'pending' | 'booked' | 'problems';

function resolveTheme(choice: ThemeChoice): 'light' | 'dark' {
  if (choice === 'light' || choice === 'dark') return choice;
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

export function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [route, setRoute] = useState<Route>(() =>
    Object.keys(loadState().accounts).length > 0 ? 'dashboard' : 'login'
  );
  const [toast, setToast] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  // Mobile day selector & view toggle
  const [selectedMobileDay, setSelectedMobileDay] = useState<number>(() => new Date().getDay());
  const [showAllDaysMobile, setShowAllDaysMobile] = useState(false);

  // Debug filter
  const [taskFilter, setTaskFilter] = useState<TaskFilter>('all');

  // Login form state
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loginStatus, setLoginStatus] = useState<{ text: string; isError: boolean }>({
    text: 'جاهز للاتصال',
    isError: false,
  });
  const [loginSubmitting, setLoginSubmitting] = useState(false);

  // Refresh depots state
  const [refreshingDepots, setRefreshingDepots] = useState(false);

  // Independent account schedule tab
  const [editingAccountId, setEditingAccountId] = useState<string | null>(null);
  const [editingReturnRoute, setEditingReturnRoute] = useState<'dashboard' | 'settings'>('settings');

  // Modals
  const [timePickerOpen, setTimePickerOpen] = useState(false);
  const [tempHour, setTempHour] = useState(state.bookingHour);
  const [tempMinute, setTempMinute] = useState(state.bookingMinute);

  const [addAccountOpen, setAddAccountOpen] = useState(false);
  const [addUser, setAddUser] = useState('');
  const [addPass, setAddPass] = useState('');
  const [addLabel, setAddLabel] = useState('');
  const [addSubmitting, setAddSubmitting] = useState(false);

  const [renameTarget, setRenameTarget] = useState<{ id: string; label: string } | null>(null);
  const [removeAccountTarget, setRemoveAccountTarget] = useState<string | null>(null);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [retryTaskTarget, setRetryTaskTarget] = useState<BookingTask | null>(null);

  const lang: Language = state.language;
  const dir: 'rtl' | 'ltr' = lang === 'en' ? 'ltr' : 'rtl';
  const tr = (s: string) => t(lang, s);

  const showToast = (msg: string) => setToast(msg);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    saveState(state);
    const resolved = resolveTheme(state.theme);
    document.documentElement.setAttribute('data-theme', resolved);
    document.documentElement.setAttribute('dir', dir);
    document.documentElement.setAttribute('lang', lang);
    applyCustomColors(resolved, state.accentColor, state.surfaceTone);
  }, [state, dir, lang]);

  useEffect(() => {
    if (state.theme !== 'system' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => {
      const resolved = mq.matches ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', resolved);
      applyCustomColors(resolved, state.accentColor, state.surfaceTone);
    };
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [state.theme, state.accentColor, state.surfaceTone]);

  const accountIds = useMemo(() => Object.keys(state.accounts), [state.accounts]);
  const independentSecondaryIds = useMemo(
    () =>
      state.multiAccountsEnabled
        ? accountIds.filter(
            (id) => id !== MAIN_ACCOUNT_ID && Boolean(state.accounts[id]?.independent)
          )
        : [],
    [state.multiAccountsEnabled, accountIds, state.accounts]
  );
  const activeId = state.accounts[MAIN_ACCOUNT_ID]
    ? MAIN_ACCOUNT_ID
    : accountIds[0] ?? MAIN_ACCOUNT_ID;
  const activeAccount: AccountProfile | undefined = state.accounts[activeId];

  const timeText = useMemo(() => {
    return `${String(state.bookingHour).padStart(2, '0')}:${String(state.bookingMinute).padStart(2, '0')}`;
  }, [state.bookingHour, state.bookingMinute]);

  // ---- Handlers ------------------------------------------------------------

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const u = loginUser.trim();
    const p = loginPass;
    if (!u || !p) {
      setLoginStatus({ text: tr('أدخل بيانات الدخول'), isError: true });
      return;
    }
    setLoginSubmitting(true);
    setLoginStatus({ text: tr('جارٍ الاتصال وتحميل المطاعم...'), isError: false });

    window.setTimeout(() => {
      const depots = DEFAULT_DEPOTS;
      const mainProfile: AccountProfile = {
        id: MAIN_ACCOUNT_ID,
        username: u,
        independent: true,
        authFailed: false,
        lastRunAt: 0,
        lastLog: 'لا توجد عمليات',
        depots,
        schedule: state.accounts[MAIN_ACCOUNT_ID]?.schedule ?? createEmptySchedule(depots),
        tasks: state.accounts[MAIN_ACCOUNT_ID]?.tasks ?? [],
      };

      setState((prev) => {
        const next: AppState = {
          ...prev,
          activeAccountId: MAIN_ACCOUNT_ID,
          accounts: {
            ...prev.accounts,
            [MAIN_ACCOUNT_ID]: mainProfile,
          },
        };
        const nextRunAt = nextDailyRunTimestamp(next.bookingHour, next.bookingMinute);
        next.accounts[MAIN_ACCOUNT_ID].tasks = syncTasksForAccount(next, MAIN_ACCOUNT_ID, nextRunAt);
        return next;
      });

      setLoginSubmitting(false);
      setLoginPass('');
      setRoute('dashboard');
    }, 550);
  };

  const updateDayEnabled = (day: number, enabled: boolean, accountIdParam = activeId) => {
    setState((prev) => {
      const acc = prev.accounts[accountIdParam];
      if (!acc) return prev;
      const usesMain =
        accountIdParam !== MAIN_ACCOUNT_ID &&
        !acc.independent &&
        Boolean(prev.accounts[MAIN_ACCOUNT_ID]);
      const targetId = usesMain ? MAIN_ACCOUNT_ID : accountIdParam;
      const targetAcc = prev.accounts[targetId];
      if (!targetAcc) return prev;

      const nextSchedule = {
        ...targetAcc.schedule,
        days: {
          ...targetAcc.schedule.days,
          [day]: {
            ...targetAcc.schedule.days[day],
            enabled,
          },
        },
      };

      const nextState: AppState = {
        ...prev,
        accounts: {
          ...prev.accounts,
          [targetId]: { ...targetAcc, schedule: nextSchedule },
        },
      };
      const nextRunAt = nextDailyRunTimestamp(nextState.bookingHour, nextState.bookingMinute);
      for (const id of Object.keys(nextState.accounts)) {
        nextState.accounts[id] = {
          ...nextState.accounts[id],
          tasks: syncTasksForAccount(nextState, id, nextRunAt),
        };
      }
      return nextState;
    });
  };

  const updateMealChecked = (
    day: number,
    meal: number,
    checked: boolean,
    accountIdParam = activeId
  ) => {
    setState((prev) => {
      const acc = prev.accounts[accountIdParam];
      if (!acc) return prev;
      const usesMain =
        accountIdParam !== MAIN_ACCOUNT_ID &&
        !acc.independent &&
        Boolean(prev.accounts[MAIN_ACCOUNT_ID]);
      const targetId = usesMain ? MAIN_ACCOUNT_ID : accountIdParam;
      const targetAcc = prev.accounts[targetId];
      if (!targetAcc) return prev;

      const dayCfg = targetAcc.schedule.days[day];
      const nextSchedule = {
        ...targetAcc.schedule,
        days: {
          ...targetAcc.schedule.days,
          [day]: {
            ...dayCfg,
            enabled: checked ? true : dayCfg.enabled,
            meals: { ...dayCfg.meals, [meal]: checked },
          },
        },
      };

      const nextState: AppState = {
        ...prev,
        accounts: {
          ...prev.accounts,
          [targetId]: { ...targetAcc, schedule: nextSchedule },
        },
      };
      const nextRunAt = nextDailyRunTimestamp(nextState.bookingHour, nextState.bookingMinute);
      for (const id of Object.keys(nextState.accounts)) {
        nextState.accounts[id] = {
          ...nextState.accounts[id],
          tasks: syncTasksForAccount(nextState, id, nextRunAt),
        };
      }
      return nextState;
    });
  };

  const updateMealDepot = (
    day: number,
    meal: number,
    depotId: string,
    accountIdParam = activeId
  ) => {
    setState((prev) => {
      const acc = prev.accounts[accountIdParam];
      if (!acc) return prev;
      const usesMain =
        accountIdParam !== MAIN_ACCOUNT_ID &&
        !acc.independent &&
        Boolean(prev.accounts[MAIN_ACCOUNT_ID]);
      const targetId = usesMain ? MAIN_ACCOUNT_ID : accountIdParam;
      const targetAcc = prev.accounts[targetId];
      if (!targetAcc) return prev;

      const dayCfg = targetAcc.schedule.days[day];
      const nextSchedule = {
        ...targetAcc.schedule,
        days: {
          ...targetAcc.schedule.days,
          [day]: {
            ...dayCfg,
            depots: { ...dayCfg.depots, [meal]: depotId },
          },
        },
      };

      const nextState: AppState = {
        ...prev,
        accounts: {
          ...prev.accounts,
          [targetId]: { ...targetAcc, schedule: nextSchedule },
        },
      };
      const nextRunAt = nextDailyRunTimestamp(nextState.bookingHour, nextState.bookingMinute);
      for (const id of Object.keys(nextState.accounts)) {
        nextState.accounts[id] = {
          ...nextState.accounts[id],
          tasks: syncTasksForAccount(nextState, id, nextRunAt),
        };
      }
      return nextState;
    });
  };

  const handleToggleAuto = (on: boolean) => {
    if (on && state.accounts[MAIN_ACCOUNT_ID]?.authFailed) {
      showToast(tr('سجّل الدخول من جديد أولاً'));
      return;
    }
    setState((prev) => {
      const nextRunAt = nextDailyRunTimestamp(prev.bookingHour, prev.bookingMinute);
      const nextAccounts: Record<string, AccountProfile> = {};
      for (const id of Object.keys(prev.accounts)) {
        const acc = prev.accounts[id];
        const updatedTasks = on
          ? syncTasksForAccount(prev, id, nextRunAt)
          : acc.tasks.map((task) =>
              task.status === 'SCHEDULED' || task.status === 'RETRY_WAIT'
                ? { ...task, status: 'CANCELLED' as const, lastError: tr('أُوقف الحجز التلقائي') }
                : task
            );
        nextAccounts[id] = { ...acc, tasks: updatedTasks };
      }
      return { ...prev, autoBooking: on, accounts: nextAccounts };
    });
  };

  const handleBookNow = () => {
    if (isBusy || !activeAccount) return;
    setIsBusy(true);

    const targetIds = state.multiAccountsEnabled ? Object.keys(state.accounts) : [activeId];

    setState((prev) => {
      const nextRunAt = nextDailyRunTimestamp(prev.bookingHour, prev.bookingMinute);
      const nextAccounts = { ...prev.accounts };
      for (const id of targetIds) {
        const acc = nextAccounts[id];
        if (!acc) continue;
        const synced = syncTasksForAccount(prev, id, nextRunAt).map((task) =>
          task.status === 'SCHEDULED' || task.status === 'RETRY_WAIT'
            ? { ...task, status: 'RUNNING' as const }
            : task
        );
        nextAccounts[id] = { ...acc, tasks: synced };
      }
      return { ...prev, accounts: nextAccounts };
    });

    window.setTimeout(() => {
      const now = Date.now();
      setState((prev) => {
        const nextAccounts = { ...prev.accounts };
        let bookedTotal = 0;

        for (const id of targetIds) {
          const acc = nextAccounts[id];
          if (!acc) continue;
          let accBooked = 0;
          const updatedTasks = acc.tasks.map((task) => {
            if (
              task.status === 'RUNNING' ||
              task.status === 'SCHEDULED' ||
              task.status === 'RETRY_WAIT'
            ) {
              accBooked += 1;
              bookedTotal += 1;
              return {
                ...task,
                status: 'SUCCESS' as const,
                attempts: task.attempts + 1,
                lastAttemptAt: now,
                lastError: '',
              };
            }
            return task;
          });

          const summary =
            accBooked > 0
              ? lang === 'en'
                ? `Booked ${accBooked} meal(s)`
                : `تم حجز ${accBooked} وجبات`
              : tr('لا توجد وجبات مطلوبة للأيام الثلاثة القادمة');

          nextAccounts[id] = {
            ...acc,
            lastRunAt: now,
            lastLog: summary,
            tasks: updatedTasks,
          };
        }

        showToast(
          bookedTotal > 0
            ? lang === 'en'
              ? `Booked ${bookedTotal} meal(s) successfully`
              : `تم حجز ${bookedTotal} وجبات بنجاح`
            : tr('لا توجد وجبات للحجز: فعّل الأيام والوجبات المطلوبة أولاً')
        );

        return { ...prev, accounts: nextAccounts };
      });
      setIsBusy(false);
    }, 750);
  };

  const handleRefreshDepots = () => {
    if (refreshingDepots || !activeAccount) return;
    setRefreshingDepots(true);

    window.setTimeout(() => {
      setState((prev) => {
        const acc = prev.accounts[activeId];
        if (!acc) return prev;
        return {
          ...prev,
          accounts: {
            ...prev.accounts,
            [activeId]: { ...acc, depots: DEFAULT_DEPOTS },
          },
        };
      });
      setRefreshingDepots(false);
      showToast(tr(`تم تحديث قائمة المطاعم (${DEFAULT_DEPOTS.length})`));
    }, 550);
  };

  const handleSaveTime = () => {
    setState((prev) => {
      const nextRunAt = nextDailyRunTimestamp(tempHour, tempMinute);
      const nextAccounts: Record<string, AccountProfile> = {};
      for (const id of Object.keys(prev.accounts)) {
        const acc = prev.accounts[id];
        nextAccounts[id] = {
          ...acc,
          tasks: acc.tasks.map((task) =>
            task.status === 'SCHEDULED' ? { ...task, nextRunAt } : task
          ),
        };
      }
      return {
        ...prev,
        bookingHour: tempHour,
        bookingMinute: tempMinute,
        accounts: nextAccounts,
      };
    });
    setTimePickerOpen(false);
  };

  const handleAddAccount = (e: React.FormEvent) => {
    e.preventDefault();
    const u = addUser.trim();
    const p = addPass;
    if (!u || !p) {
      showToast(tr('أدخل بيانات الدخول'));
      return;
    }
    setAddSubmitting(true);
    const label = addLabel.trim();
    window.setTimeout(() => {
      const newId = `acc_${Date.now()}`;
      const newProfile: AccountProfile = {
        id: newId,
        username: u,
        label: label || undefined,
        independent: false,
        authFailed: false,
        lastRunAt: 0,
        lastLog: 'لا توجد عمليات',
        depots: DEFAULT_DEPOTS,
        schedule: createEmptySchedule(DEFAULT_DEPOTS),
        tasks: [],
      };
      setState((prev) => {
        const next: AppState = {
          ...prev,
          accounts: { ...prev.accounts, [newId]: newProfile },
        };
        const nextRunAt = nextDailyRunTimestamp(next.bookingHour, next.bookingMinute);
        next.accounts[newId].tasks = syncTasksForAccount(next, newId, nextRunAt);
        return next;
      });
      setAddSubmitting(false);
      setAddUser('');
      setAddPass('');
      setAddLabel('');
      setAddAccountOpen(false);
      showToast(tr('تم التحقق وإضافة الحساب'));
    }, 550);
  };

  const handleRemoveAccount = (id: string) => {
    setState((prev) => {
      const nextAccounts = { ...prev.accounts };
      delete nextAccounts[id];
      return {
        ...prev,
        activeAccountId: prev.activeAccountId === id ? MAIN_ACCOUNT_ID : prev.activeAccountId,
        accounts: nextAccounts,
      };
    });
    setRemoveAccountTarget(null);
  };

  const handleLogout = () => {
    setLogoutConfirmOpen(false);
    setState((prev) => ({
      ...prev,
      autoBooking: false,
      multiAccountsEnabled: false,
      activeAccountId: MAIN_ACCOUNT_ID,
      accounts: {},
    }));
    setLoginUser('');
    setLoginPass('');
    setLoginStatus({ text: 'جاهز للاتصال', isError: false });
    setRoute('login');
  };

  const handleRescheduleTask = (task: BookingTask) => {
    const nextRunAt = nextDailyRunTimestamp(state.bookingHour, state.bookingMinute);
    const targetAccId = task.accountId || activeId;
    setState((prev) => {
      const acc = prev.accounts[targetAccId];
      if (!acc) return prev;
      return {
        ...prev,
        accounts: {
          ...prev.accounts,
          [targetAccId]: {
            ...acc,
            tasks: acc.tasks.map((item) =>
              item.id === task.id
                ? { ...item, status: 'SCHEDULED' as const, nextRunAt, lastError: '' }
                : item
            ),
          },
        },
      };
    });
    setRetryTaskTarget(null);
  };

  // ---- Login Screen --------------------------------------------------------
  if (route === 'login' || !activeAccount) {
    return (
      <div dir={dir} className="min-h-screen flex flex-col">
        <header
          className="sticky top-0 z-30 h-14 px-4 sm:px-6 flex items-center justify-between gap-8 backdrop-blur-md"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--mb-surface) 88%, transparent)',
            borderBottom: '1px solid var(--mb-border)',
          }}
        >
          <span className="text-[19px] font-bold tracking-tight whitespace-nowrap shrink-0">
            MealBot
          </span>

          <div className="flex items-center gap-2 shrink-0">
            <SecondaryButton
              onClick={() =>
                setState((prev) => ({ ...prev, language: prev.language === 'ar' ? 'en' : 'ar' }))
              }
              className="min-h-[38px] px-3 text-[13px]"
            >
              <Globe className="w-4 h-4" />
              <span>{lang === 'ar' ? 'English' : 'العربية'}</span>
            </SecondaryButton>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center px-4 py-8 sm:px-6 lg:px-8">
          <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-4">
              <h1
                className="text-[28px] sm:text-[34px] font-bold leading-tight text-balance"
                style={{ color: 'var(--mb-text)' }}
              >
                {tr('نظام حجز الوجبات الجامعية تلقائياً')}
              </h1>
              <p className="text-[15px] leading-relaxed" style={{ color: 'var(--mb-muted)' }}>
                {tr(
                  'في كل تشغيل يُفحص اليوم +1 و+2 و+3. فعّل الأيام والوجبات المطلوبة ثم اختر المطعم لكل وجبة.'
                )}
              </p>

              <div
                className="pt-4 space-y-2.5 text-[14px]"
                style={{ borderTop: '1px solid var(--mb-border)', color: 'var(--mb-muted)' }}
              >
                <div className="flex items-center gap-2.5">
                  <Calendar className="w-4 h-4 shrink-0" style={{ color: 'var(--mb-accent)' }} />
                  <span>{tr('الجدول الأسبوعي والمهام')}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 shrink-0" style={{ color: 'var(--mb-accent)' }} />
                  <span>{tr('تفعيل الحجز التلقائي يومياً')}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Users className="w-4 h-4 shrink-0" style={{ color: 'var(--mb-accent)' }} />
                  <span>{tr('تفعيل الحجز لعدة حسابات')}</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <Panel>
                {state.accounts[MAIN_ACCOUNT_ID]?.authFailed ? (
                  <div
                    className="mb-4 pb-4 text-[14px]"
                    style={{
                      color: 'var(--mb-red)',
                      borderBottom: '1px solid var(--mb-border)',
                    }}
                  >
                    {lang === 'en'
                      ? 'Automatic booking stopped because the university rejected the credentials. Sign in again and re-enable automatic booking.'
                      : 'توقف الحجز التلقائي لأن الجامعة رفضت بيانات الدخول. سجّل الدخول من جديد ثم فعّل الحجز التلقائي.'}
                  </div>
                ) : null}

                <form onSubmit={handleLogin} className="space-y-4">
                  <h2 className="text-[18px] font-bold" style={{ color: 'var(--mb-text)' }}>
                    {tr('تسجيل الدخول بحساب Progress / WebEtu')}
                  </h2>

                  <TextInput
                    value={loginUser}
                    onChange={setLoginUser}
                    placeholder={tr('رقم التسجيل الجامعي')}
                    autoComplete="username"
                  />

                  <TextInput
                    value={loginPass}
                    onChange={setLoginPass}
                    placeholder={tr('كلمة المرور')}
                    type={showPass ? 'text' : 'password'}
                    autoComplete="current-password"
                    trailing={
                      <button
                        type="button"
                        onClick={() => setShowPass((v) => !v)}
                        aria-label={tr('إظهار كلمة المرور')}
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg cursor-pointer"
                        style={{ color: 'var(--mb-muted)' }}
                      >
                        {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    }
                  />

                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <PrimaryButton type="submit" disabled={loginSubmitting} className="flex-1">
                      {loginSubmitting ? tr('جارٍ الاتصال وتحميل المطاعم...') : tr('تسجيل الدخول')}
                    </PrimaryButton>
                    <SecondaryButton
                      onClick={() => {
                        const preview = createPreviewState();
                        setState((prev) => ({
                          ...preview,
                          theme: prev.theme,
                          language: prev.language,
                        }));
                        setRoute('dashboard');
                      }}
                    >
                      {lang === 'en' ? 'Preview UI' : 'معاينة الواجهة'}
                    </SecondaryButton>
                  </div>

                  <p
                    className="text-[13px]"
                    style={{ color: loginStatus.isError ? 'var(--mb-red)' : 'var(--mb-muted)' }}
                  >
                    {tr(loginStatus.text)}
                  </p>
                </form>
              </Panel>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // ---- Shared Top Bar & Mobile Bottom Nav for Authenticated Routes ---------
  const effectiveSchedule = resolveEffectiveSchedule(state, activeId);

  const orderedAccountIds = [
    ...(state.accounts[MAIN_ACCOUNT_ID] ? [MAIN_ACCOUNT_ID] : []),
    ...accountIds.filter((id) => id !== MAIN_ACCOUNT_ID),
  ];

  const logEntries = (state.multiAccountsEnabled ? orderedAccountIds : [activeId])
    .flatMap((id) => {
      const acc = state.accounts[id];
      if (!acc) return [];
      const displayName = accountDisplayName(acc);
      return acc.tasks.map((task) => ({
        accountId: id,
        username: displayName,
        isPrimary: id === MAIN_ACCOUNT_ID,
        task,
      }));
    })
    .sort((a, b) => {
      if (a.task.date !== b.task.date) return a.task.date.localeCompare(b.task.date);
      if (a.task.meal !== b.task.meal) return a.task.meal - b.task.meal;
      if (a.isPrimary !== b.isPrimary) return a.isPrimary ? -1 : 1;
      return a.username.localeCompare(b.username);
    });

  const pendingCount = logEntries.filter(
    ({ task: tk }) => tk.status === 'SCHEDULED' || tk.status === 'RETRY_WAIT'
  ).length;
  const bookedCount = logEntries.filter(({ task: tk }) => tk.status === 'SUCCESS').length;
  const problemCount = logEntries.filter(
    ({ task: tk }) => tk.status === 'FAILED' || tk.status === 'UNKNOWN_RESULT'
  ).length;

  const nextRunTs = nextDailyRunTimestamp(state.bookingHour, state.bookingMinute);
  const lastText =
    (activeAccount.lastRunAt > 0 ? `${formatWhen(lang, activeAccount.lastRunAt)} — ` : '') +
    tr(activeAccount.lastLog || 'لا توجد عمليات');

  const navItems: { id: Route; label: string; icon: React.ReactNode }[] = [
    {
      id: 'dashboard',
      label: lang === 'en' ? 'Schedule' : 'الجدول',
      icon: <Calendar className="w-5 h-5" />,
    },
    {
      id: 'debug',
      label: lang === 'en' ? 'Tasks & Log' : 'المهام والسجل',
      icon: <ListChecks className="w-5 h-5" />,
    },
  ];

  const openIndependentSchedule = (accountId: string, returnTo: 'dashboard' | 'settings') => {
    setEditingAccountId(accountId);
    setEditingReturnRoute(returnTo);
    setRoute('account-schedule');
  };

  const handleLoadMainScheduleToAccount = (targetId: string) => {
    const mainAcc = state.accounts[MAIN_ACCOUNT_ID];
    if (!mainAcc || !state.accounts[targetId]) return;

    const clonedDays: AppState['accounts'][string]['schedule']['days'] = {};
    for (let d = 0; d < 7; d++) {
      const srcDay = mainAcc.schedule.days[d];
      clonedDays[d] = {
        enabled: Boolean(srcDay?.enabled),
        meals: {
          1: Boolean(srcDay?.meals?.[1]),
          2: Boolean(srcDay?.meals?.[2]),
          3: Boolean(srcDay?.meals?.[3]),
        },
        depots: {
          1: srcDay?.depots?.[1] ?? '',
          2: srcDay?.depots?.[2] ?? '',
          3: srcDay?.depots?.[3] ?? '',
        },
      };
    }

    for (const tk of mainAcc.tasks) {
      if (tk.status === 'SUCCESS' || tk.status === 'SCHEDULED' || tk.status === 'RETRY_WAIT') {
        const dayCfg = clonedDays[tk.dayOfWeek];
        if (dayCfg) {
          dayCfg.enabled = true;
          dayCfg.meals[tk.meal] = true;
          if (tk.depotId) {
            dayCfg.depots[tk.meal] = tk.depotId;
          }
        }
      }
    }

    setState((prev) => {
      const targetAcc = prev.accounts[targetId];
      if (!targetAcc) return prev;
      const nextState: AppState = {
        ...prev,
        accounts: {
          ...prev.accounts,
          [targetId]: {
            ...targetAcc,
            schedule: { days: clonedDays },
          },
        },
      };
      const nextRunAt = nextDailyRunTimestamp(nextState.bookingHour, nextState.bookingMinute);
      nextState.accounts[targetId] = {
        ...nextState.accounts[targetId],
        tasks: syncTasksForAccount(nextState, targetId, nextRunAt),
      };
      return nextState;
    });

    if (!clonedDays[selectedMobileDay]?.enabled) {
      const firstEnabled = [0, 1, 2, 3, 4, 5, 6].find((d) => clonedDays[d]?.enabled);
      if (firstEnabled !== undefined) {
        setSelectedMobileDay(firstEnabled);
      }
    }

    showToast(
      lang === 'en'
        ? 'Main account bookings loaded — you can edit them now'
        : 'تم إظهار حجوزات الحساب الرئيسي — يمكنك تعديلها الآن'
    );
  };

  const renderDayEditor = (day: number, accountIdParam = activeId) => {
    const scheduleForAcc = resolveEffectiveSchedule(state, accountIdParam);
    const depotsForAcc = resolveEffectiveDepots(state, accountIdParam);
    const dayCfg = scheduleForAcc.days[day] ?? {
      enabled: false,
      meals: { 1: false, 2: false, 3: false },
      depots: { 1: '', 2: '', 3: '' },
    };

    return (
      <div
        key={day}
        className="py-4 first:pt-1 last:pb-1 transition-opacity"
        style={{ opacity: dayCfg.enabled ? 1 : 0.72 }}
      >
        <div className="flex items-center justify-between gap-3 mb-3">
          <ToggleSwitch
            checked={dayCfg.enabled}
            onChange={(checked) => updateDayEnabled(day, checked, accountIdParam)}
            label={dayName(lang, day)}
          />
          <span className="text-[12px] tabular-nums" style={{ color: 'var(--mb-subtle)' }}>
            {[1, 2, 3].filter((m) => dayCfg.meals[m]).length} / 3{' '}
            {lang === 'en' ? 'meals' : 'وجبات'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {[1, 2, 3].map((meal) => {
            const mealDepots = depotsForAcc.filter((d) => d.meals.includes(meal));
            const selectedDepotId = dayCfg.depots[meal] || mealDepots[0]?.id || '';
            const isChecked = Boolean(dayCfg.meals[meal]);

            return (
              <div
                key={meal}
                className="rounded-xl p-2.5 transition-colors"
                style={{
                  backgroundColor: isChecked ? 'var(--mb-accent-soft)' : 'var(--mb-surface-alt)',
                  border: `1px solid ${isChecked ? 'var(--mb-accent)' : 'var(--mb-border)'}`,
                }}
              >
                <button
                  type="button"
                  onClick={() => updateMealChecked(day, meal, !isChecked, accountIdParam)}
                  className="w-full min-h-[36px] flex items-center justify-between gap-2 text-start cursor-pointer mb-1.5"
                >
                  <span
                    className="text-[14px] font-semibold"
                    style={{ color: isChecked ? 'var(--mb-accent)' : 'var(--mb-text)' }}
                  >
                    {mealName(lang, meal)}
                  </span>
                  <span
                    className="w-5 h-5 rounded-md flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: isChecked ? 'var(--mb-accent)' : 'var(--mb-surface)',
                      border: `1px solid ${isChecked ? 'var(--mb-accent)' : 'var(--mb-input-border)'}`,
                    }}
                  >
                    {isChecked ? (
                      <Check
                        className="w-3.5 h-3.5"
                        style={{ color: 'var(--mb-accent-fg, #ffffff)' }}
                      />
                    ) : null}
                  </span>
                </button>

                <select
                  value={selectedDepotId}
                  disabled={mealDepots.length === 0}
                  onChange={(e) => updateMealDepot(day, meal, e.target.value, accountIdParam)}
                  className="w-full min-h-[38px] px-2 rounded-lg text-[13px] outline-none cursor-pointer disabled:opacity-60"
                  style={{
                    backgroundColor: 'var(--mb-surface)',
                    border: '1px solid var(--mb-border)',
                    color: 'var(--mb-text)',
                  }}
                >
                  {mealDepots.length === 0 ? (
                    <option value="">{tr('لا توجد مطاعم متاحة — حدّث القائمة')}</option>
                  ) : (
                    mealDepots.map((d) => (
                      <option key={d.id} value={d.id}>
                        {lang === 'en' ? d.nameEn : d.nameAr}
                      </option>
                    ))
                  )}
                </select>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const filteredLogEntries = logEntries.filter(({ task }) => {
    if (taskFilter === 'pending') return task.status === 'SCHEDULED' || task.status === 'RETRY_WAIT';
    if (taskFilter === 'booked') return task.status === 'SUCCESS';
    if (taskFilter === 'problems') return task.status === 'FAILED' || task.status === 'UNKNOWN_RESULT';
    return true;
  });

  return (
    <div dir={dir} className="min-h-screen flex flex-col pb-20 md:pb-8">
      {/* Top Bar: strict 3-zone contract */}
      <header
        className="sticky top-0 z-30 h-14 px-4 sm:px-6 backdrop-blur-md"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--mb-surface) 90%, transparent)',
          borderBottom: '1px solid var(--mb-border)',
        }}
      >
        <div className="max-w-6xl mx-auto h-full flex items-center justify-between gap-8">
          <a
            href="#schedule"
            onClick={(e) => {
              e.preventDefault();
              setRoute('dashboard');
            }}
            className="flex items-baseline gap-2 min-w-0 shrink-0"
            style={{ color: 'var(--mb-text)' }}
          >
            <span className="text-[19px] font-bold tracking-tight whitespace-nowrap">
              MealBot
            </span>
            <span aria-hidden="true" className="text-[13px]" style={{ color: 'var(--mb-subtle)' }}>
              ·
            </span>
            <span
              className="text-[13px] font-medium font-mono-tabular truncate max-w-[140px] sm:max-w-[200px]"
              style={{ color: 'var(--mb-muted)' }}
            >
              {accountDisplayName(activeAccount)}
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-6">
            {navItems.map((item) => {
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setRoute(item.id)}
                  className="min-h-[40px] px-1 text-[14px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:underline underline-offset-8"
                  style={{
                    color: active ? 'var(--mb-accent)' : 'var(--mb-muted)',
                    textDecoration: active ? 'underline' : undefined,
                  }}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <SecondaryButton
              tone={route === 'settings' ? 'accent' : 'default'}
              onClick={() => setRoute(route === 'settings' ? 'dashboard' : 'settings')}
              className="min-h-[38px] px-3.5 text-[13px]"
            >
              <Settings className="w-4 h-4" />
              <span>{route === 'settings' ? tr('رجوع') : tr('الإعدادات')}</span>
            </SecondaryButton>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-6">
        {route === 'dashboard' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Sidebar / Summary & Automation Controls */}
            <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-20">
              {activeAccount.authFailed ? (
                <Panel>
                  <p className="text-[14px] mb-3" style={{ color: 'var(--mb-red)' }}>
                    {lang === 'en'
                      ? `Booking stopped for this account: ${activeAccount.lastLog || 'Sign in again is required'}`
                      : `توقف الحجز لهذا الحساب: ${activeAccount.lastLog || 'يلزم تسجيل الدخول من جديد'}`}
                  </p>
                  <PrimaryButton danger onClick={() => setRoute('login')} className="w-full">
                    {tr('تسجيل الدخول من جديد')}
                  </PrimaryButton>
                </Panel>
              ) : null}

              <Panel>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-[18px] font-bold" style={{ color: 'var(--mb-text)' }}>
                      {isBusy
                        ? tr('جارٍ التنفيذ الآن…')
                        : state.autoBooking
                          ? tr('الحجز التلقائي مفعّل')
                          : tr('الحجز التلقائي متوقف')}
                    </h2>
                  </div>
                  <ToggleSwitch
                    checked={state.autoBooking}
                    onChange={handleToggleAuto}
                    ariaLabel={tr('تفعيل الحجز التلقائي يومياً')}
                  />
                </div>

                <p className="text-[13px] mt-2 leading-relaxed" style={{ color: 'var(--mb-muted)' }}>
                  {tr(
                    'في كل تشغيل يُفحص اليوم +1 و+2 و+3. فعّل الأيام والوجبات المطلوبة ثم اختر المطعم لكل وجبة.'
                  )}
                </p>

                {/* Unboxed KPI Strip with hairline dividers */}
                <div
                  className="grid grid-cols-3 divide-x rtl:divide-x-reverse mt-5 pt-4"
                  style={{
                    borderTop: '1px solid var(--mb-border)',
                    borderColor: 'var(--mb-border)',
                  }}
                >
                  <div className="px-2 text-center">
                    <div
                      className="text-[22px] font-bold font-mono-tabular"
                      style={{ color: 'var(--mb-accent)' }}
                    >
                      {pendingCount}
                    </div>
                    <div className="text-[12px] mt-0.5" style={{ color: 'var(--mb-muted)' }}>
                      {tr('بانتظار التنفيذ')}
                    </div>
                  </div>
                  <div className="px-2 text-center">
                    <div
                      className="text-[22px] font-bold font-mono-tabular"
                      style={{ color: 'var(--mb-green)' }}
                    >
                      {bookedCount}
                    </div>
                    <div className="text-[12px] mt-0.5" style={{ color: 'var(--mb-muted)' }}>
                      {tr('محجوزة')}
                    </div>
                  </div>
                  <div className="px-2 text-center">
                    <div
                      className="text-[22px] font-bold font-mono-tabular"
                      style={{ color: problemCount > 0 ? 'var(--mb-red)' : 'var(--mb-muted)' }}
                    >
                      {problemCount}
                    </div>
                    <div className="text-[12px] mt-0.5" style={{ color: 'var(--mb-muted)' }}>
                      {tr('تحتاج مراجعة')}
                    </div>
                  </div>
                </div>

                {/* Metadata & Actions */}
                <div
                  className="mt-5 pt-4 space-y-2 text-[13px]"
                  style={{ borderTop: '1px solid var(--mb-border)', color: 'var(--mb-muted)' }}
                >
                  {state.autoBooking ? (
                    <div>
                      {lang === 'en' ? 'Next run: ' : 'الجولة القادمة: '}
                      <span className="font-mono-tabular font-medium" style={{ color: 'var(--mb-text)' }}>
                        {formatWhen(lang, nextRunTs)}
                      </span>
                    </div>
                  ) : null}
                  {state.multiAccountsEnabled && orderedAccountIds.length > 1 ? (
                    <div className="space-y-1.5">
                      <div>{tr('آخر نتيجة: ')}</div>
                      {orderedAccountIds.map((id) => {
                        const acc = state.accounts[id];
                        if (!acc) return null;
                        return (
                          <div
                            key={id}
                            className="flex items-center justify-between gap-2 text-[12px]"
                          >
                            <span
                              className="font-mono-tabular font-semibold truncate"
                              style={{ color: 'var(--mb-text)' }}
                            >
                              {accountDisplayName(acc)}
                            </span>
                            <span className="truncate" style={{ color: 'var(--mb-muted)' }}>
                              {tr(acc.lastLog || 'لا توجد عمليات')}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div>
                      {tr('آخر نتيجة: ')}
                      <span style={{ color: 'var(--mb-text)' }}>{lastText}</span>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5 mt-4">
                  <SecondaryButton
                    onClick={() => {
                      setTempHour(state.bookingHour);
                      setTempMinute(state.bookingMinute);
                      setTimePickerOpen(true);
                    }}
                  >
                    <Clock className="w-4 h-4" />
                    <span className="font-mono-tabular">{timeText}</span>
                  </SecondaryButton>

                  <SecondaryButton disabled={refreshingDepots} onClick={handleRefreshDepots}>
                    <RefreshCw className={`w-4 h-4 ${refreshingDepots ? 'animate-spin' : ''}`} />
                    <span>{refreshingDepots ? tr('جارٍ التحديث…') : tr('تحديث المطاعم')}</span>
                  </SecondaryButton>
                </div>

                <div className="mt-3">
                  <PrimaryButton disabled={isBusy} onClick={handleBookNow} className="w-full">
                    <Play className="w-4 h-4" />
                    <span>
                      {isBusy ? tr('جارٍ تنفيذ الحجز…') : tr('الحجز الآن للأيام الثلاثة القادمة')}
                    </span>
                  </PrimaryButton>
                </div>

                {independentSecondaryIds.length > 0 ? (
                  <div
                    className="mt-4 pt-3.5 space-y-2"
                    style={{ borderTop: '1px solid var(--mb-border)' }}
                  >
                    {independentSecondaryIds.map((id) => {
                      const acc = state.accounts[id];
                      if (!acc) return null;
                      return (
                        <SecondaryButton
                          key={id}
                          tone="accent"
                          onClick={() => openIndependentSchedule(id, 'dashboard')}
                          className="w-full justify-between"
                        >
                          <span className="truncate">
                            {lang === 'en'
                              ? `Schedule: ${accountDisplayName(acc)}`
                              : `تعديل جدول: ${accountDisplayName(acc)}`}
                          </span>
                          <Calendar className="w-4 h-4 shrink-0" />
                        </SecondaryButton>
                      );
                    })}
                  </div>
                ) : null}
              </Panel>
            </div>

            {/* Main Weekly Schedule Planner */}
            <div className="lg:col-span-8">
              <Panel>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div>
                    <h1 className="text-[20px] font-bold" style={{ color: 'var(--mb-text)' }}>
                      {tr('الجدول الأسبوعي والمهام')}
                    </h1>
                    <p className="text-[13px] mt-0.5" style={{ color: 'var(--mb-muted)' }}>
                      {lang === 'en'
                        ? 'Toggle each day and assign restaurants for Breakfast, Lunch, and Dinner.'
                        : 'فعّل الأيام واختر المطعم لكل وجبة.'}
                    </p>
                  </div>

                  {/* Mobile view mode toggle */}
                  <button
                    type="button"
                    onClick={() => setShowAllDaysMobile((v) => !v)}
                    className="md:hidden min-h-[38px] px-3 rounded-lg text-[13px] font-medium cursor-pointer"
                    style={{
                      backgroundColor: 'var(--mb-surface-alt)',
                      color: 'var(--mb-text)',
                      border: '1px solid var(--mb-border)',
                    }}
                  >
                    {showAllDaysMobile
                      ? lang === 'en'
                        ? 'Single day'
                        : 'يوم واحد'
                      : lang === 'en'
                        ? 'All 7 days'
                        : 'كل الأيام'}
                  </button>
                </div>

                {/* Mobile Horizontal Day Selector */}
                {!showAllDaysMobile ? (
                  <div className="md:hidden mb-3">
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-2">
                      {[0, 1, 2, 3, 4, 5, 6].map((d) => {
                        const active = selectedMobileDay === d;
                        const enabled = effectiveSchedule.days[d]?.enabled;
                        return (
                          <button
                            key={d}
                            type="button"
                            onClick={() => setSelectedMobileDay(d)}
                            className="min-h-[44px] px-3.5 rounded-xl text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                            style={{
                              backgroundColor: active
                                ? 'var(--mb-accent)'
                                : 'var(--mb-surface-alt)',
                              color: active ? 'var(--mb-accent-fg, #ffffff)' : 'var(--mb-text)',
                              opacity: enabled || active ? 1 : 0.65,
                            }}
                          >
                            {dayName(lang, d)}
                          </button>
                        );
                      })}
                    </div>
                    <div>{renderDayEditor(selectedMobileDay)}</div>
                  </div>
                ) : null}

                {/* Desktop Full 7-Day Matrix (and Mobile All-Days View) */}
                <div
                  className={`${showAllDaysMobile ? 'block' : 'hidden md:block'} divide-y`}
                  style={{ borderColor: 'var(--mb-border)' }}
                >
                  {[0, 1, 2, 3, 4, 5, 6].map((day) => renderDayEditor(day))}
                </div>
              </Panel>
            </div>
          </div>
        ) : null}

        {route === 'debug' ? (
          <div className="max-w-4xl mx-auto space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-[22px] font-bold" style={{ color: 'var(--mb-text)' }}>
                  {tr('المهام المحفوظة')}
                </h1>
                <p className="text-[13px] mt-0.5" style={{ color: 'var(--mb-muted)' }}>
                  {tr('سجل عمليات الحجز وإعادة الجدولة')}
                </p>
              </div>

              <SecondaryButton
                onClick={() => {
                  setState((prev) => {
                    const nextRunAt = nextDailyRunTimestamp(prev.bookingHour, prev.bookingMinute);
                    const idsToSync = prev.multiAccountsEnabled
                      ? Object.keys(prev.accounts)
                      : [activeId];
                    const nextAccounts = { ...prev.accounts };
                    for (const id of idsToSync) {
                      const acc = nextAccounts[id];
                      if (!acc) continue;
                      nextAccounts[id] = {
                        ...acc,
                        tasks: syncTasksForAccount(prev, id, nextRunAt),
                      };
                    }
                    return { ...prev, accounts: nextAccounts };
                  });
                }}
              >
                <RefreshCw className="w-4 h-4" />
                <span>{tr('تحديث')}</span>
              </SecondaryButton>
            </div>

            {/* Per-account booking log summary when multi-account mode is enabled */}
            {state.multiAccountsEnabled && orderedAccountIds.length > 0 ? (
              <Panel>
                <div className="flex items-center gap-2 mb-3">
                  <Users className="w-4 h-4" style={{ color: 'var(--mb-accent)' }} />
                  <h2 className="text-[15px] font-bold" style={{ color: 'var(--mb-text)' }}>
                    {lang === 'en' ? 'Accounts activity log' : 'سجل الحجز حسب الحساب'}
                  </h2>
                </div>
                <div className="divide-y" style={{ borderColor: 'var(--mb-border)' }}>
                  {orderedAccountIds.map((id) => {
                    const acc = state.accounts[id];
                    if (!acc) return null;
                    const accBooked = acc.tasks.filter((tk) => tk.status === 'SUCCESS').length;
                    const accFailed = acc.tasks.filter(
                      (tk) => tk.status === 'FAILED' || tk.status === 'UNKNOWN_RESULT'
                    ).length;
                    const accPending = acc.tasks.filter(
                      (tk) => tk.status === 'SCHEDULED' || tk.status === 'RETRY_WAIT'
                    ).length;

                    const accStatusText = acc.authFailed
                      ? lang === 'en'
                        ? 'Auth failed'
                        : 'فشل الدخول'
                      : accFailed > 0
                        ? lang === 'en'
                          ? `${accFailed} failed`
                          : `${accFailed} تحتاج مراجعة`
                        : accBooked > 0
                          ? lang === 'en'
                            ? `${accBooked} booked`
                            : `تم حجز ${accBooked}`
                          : accPending > 0
                            ? lang === 'en'
                              ? `${accPending} scheduled`
                              : `${accPending} مجدولة`
                            : lang === 'en'
                              ? 'Idle'
                              : 'جاهز';

                    const accStatusColor =
                      acc.authFailed || accFailed > 0
                        ? 'var(--mb-red)'
                        : accBooked > 0
                          ? 'var(--mb-green)'
                          : accPending > 0
                            ? 'var(--mb-accent)'
                            : 'var(--mb-muted)';

                    return (
                      <div
                        key={id}
                        className="py-2.5 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-1 h-4 rounded-full shrink-0"
                            style={{ backgroundColor: accStatusColor }}
                          />
                          <span
                            className="text-[14px] font-bold font-mono-tabular truncate"
                            style={{ color: 'var(--mb-text)' }}
                          >
                            {accountDisplayName(acc)}
                          </span>
                          {id === MAIN_ACCOUNT_ID ? (
                            <span className="text-[12px]" style={{ color: 'var(--mb-muted)' }}>
                              {lang === 'en' ? '· Primary' : '· الرئيسي'}
                            </span>
                          ) : null}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-[13px]">
                          <span className="font-semibold" style={{ color: accStatusColor }}>
                            {accStatusText}
                          </span>
                          <span aria-hidden="true" style={{ color: 'var(--mb-subtle)' }}>
                            ·
                          </span>
                          <span style={{ color: 'var(--mb-muted)' }}>
                            {tr(acc.lastLog || 'لا توجد عمليات')}
                          </span>
                          {acc.lastRunAt > 0 ? (
                            <>
                              <span aria-hidden="true" style={{ color: 'var(--mb-subtle)' }}>
                                ·
                              </span>
                              <span
                                className="font-mono-tabular text-[12px]"
                                style={{ color: 'var(--mb-subtle)' }}
                              >
                                {formatWhen(lang, acc.lastRunAt)}
                              </span>
                            </>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Panel>
            ) : null}

            {/* Interactive Segmented Filter */}
            <div
              className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl"
              style={{
                backgroundColor: 'var(--mb-surface)',
                border: '1px solid var(--mb-border)',
              }}
            >
              {(
                [
                  { id: 'all', label: lang === 'en' ? 'All' : 'الكل', count: logEntries.length },
                  { id: 'pending', label: tr('بانتظار التنفيذ'), count: pendingCount },
                  { id: 'booked', label: tr('محجوزة'), count: bookedCount },
                  { id: 'problems', label: tr('تحتاج مراجعة'), count: problemCount },
                ] as const
              ).map((tab) => {
                const active = taskFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setTaskFilter(tab.id)}
                    className="min-h-[38px] px-3.5 rounded-lg text-[13px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                    style={{
                      backgroundColor: active ? 'var(--mb-accent)' : 'transparent',
                      color: active ? 'var(--mb-accent-fg, #ffffff)' : 'var(--mb-muted)',
                    }}
                  >
                    {tab.label} ({tab.count})
                  </button>
                );
              })}
            </div>

            <Panel>
              {filteredLogEntries.length === 0 ? (
                <div className="py-8 text-center space-y-3">
                  <p className="text-[15px]" style={{ color: 'var(--mb-muted)' }}>
                    {tr('لا توجد مهام محفوظة')}
                  </p>
                  <SecondaryButton onClick={() => setRoute('dashboard')}>
                    {tr('الجدول الأسبوعي والمهام')}
                  </SecondaryButton>
                </div>
              ) : (
                <div className="divide-y" style={{ borderColor: 'var(--mb-border)' }}>
                  {filteredLogEntries.map((entry) => {
                    const { task } = entry;
                    const meta = statusBadgeMeta(lang, task.status);
                    const isBad = task.status === 'FAILED' || task.status === 'UNKNOWN_RESULT';
                    const statusColor =
                      meta.tone === 'green'
                        ? 'var(--mb-green)'
                        : meta.tone === 'red'
                          ? 'var(--mb-red)'
                          : meta.tone === 'amber'
                            ? 'var(--mb-amber)'
                            : meta.tone === 'blue'
                              ? 'var(--mb-accent)'
                              : 'var(--mb-muted)';

                    return (
                      <div
                        key={task.id}
                        className="py-4 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            {state.multiAccountsEnabled ? (
                              <>
                                <span
                                  className="text-[13px] font-bold font-mono-tabular"
                                  style={{ color: 'var(--mb-accent)' }}
                                >
                                  {entry.username}
                                </span>
                                <span aria-hidden="true" style={{ color: 'var(--mb-subtle)' }}>
                                  ·
                                </span>
                              </>
                            ) : null}
                            <span className="text-[15px] font-bold" style={{ color: 'var(--mb-text)' }}>
                              {taskHeaderTitle(lang, task)}
                            </span>
                            <span aria-hidden="true" style={{ color: 'var(--mb-subtle)' }}>
                              ·
                            </span>
                            <span
                              className="inline-flex items-center gap-1 text-[13px] font-semibold"
                              style={{ color: statusColor }}
                            >
                              {meta.tone === 'green' ? (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              ) : meta.tone === 'red' ? (
                                <AlertCircle className="w-3.5 h-3.5" />
                              ) : null}
                              <span>{meta.label}</span>
                            </span>
                          </div>

                          <div
                            className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px]"
                            style={{ color: 'var(--mb-muted)' }}
                          >
                            <span>{task.depotName || task.depotId || '—'}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-tabular">
                              {lang === 'en'
                                ? `Attempts: ${task.attempts}`
                                : `المحاولات: ${task.attempts}`}
                            </span>
                            {task.lastAttemptAt > 0 ? (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono-tabular">
                                  {lang === 'en' ? 'Last attempt: ' : 'آخر محاولة: '}
                                  {formatWhen(lang, task.lastAttemptAt)}
                                </span>
                              </>
                            ) : null}
                            {task.status === 'SCHEDULED' || task.status === 'RETRY_WAIT' ? (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono-tabular">
                                  {lang === 'en' ? 'Next run: ' : 'التنفيذ القادم: '}
                                  {formatWhen(lang, task.nextRunAt)}
                                </span>
                              </>
                            ) : null}
                          </div>

                          {task.lastError ? (
                            <p
                              className="text-[13px]"
                              style={{ color: isBad ? 'var(--mb-red)' : 'var(--mb-muted)' }}
                            >
                              {task.lastError}
                            </p>
                          ) : null}
                        </div>

                        {isBad ? (
                          <SecondaryButton
                            tone="accent"
                            onClick={() => setRetryTaskTarget(task)}
                            className="shrink-0"
                          >
                            {tr('إعادة المحاولة')}
                          </SecondaryButton>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              )}
            </Panel>
          </div>
        ) : null}

        {route === 'settings' ? (
          <div className="max-w-3xl mx-auto space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-[22px] font-bold" style={{ color: 'var(--mb-text)' }}>
                  {tr('الإعدادات')}
                </h1>
                <p className="text-[13px] mt-0.5" style={{ color: 'var(--mb-muted)' }}>
                  {tr('المظهر واللغة والحساب')}
                </p>
              </div>
            </div>

            <Panel>
              <div className="space-y-6">
                {/* Appearance */}
                <div>
                  <h2 className="text-[16px] font-bold mb-3" style={{ color: 'var(--mb-text)' }}>
                    {tr('المظهر')}
                  </h2>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { value: 'system', label: tr('النظام'), icon: <Monitor className="w-4 h-4" /> },
                        { value: 'light', label: tr('فاتح'), icon: <Sun className="w-4 h-4" /> },
                        { value: 'dark', label: tr('داكن'), icon: <Moon className="w-4 h-4" /> },
                      ] as const
                    ).map((opt) => {
                      const active = state.theme === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setState((prev) => ({ ...prev, theme: opt.value }))}
                          className="min-h-[44px] px-3 rounded-xl flex items-center justify-center gap-2 text-[14px] font-medium cursor-pointer transition-colors"
                          style={{
                            backgroundColor: active
                              ? 'var(--mb-accent-soft)'
                              : 'var(--mb-surface-alt)',
                            color: active ? 'var(--mb-accent)' : 'var(--mb-text)',
                            border: `1px solid ${active ? 'var(--mb-accent)' : 'var(--mb-border)'}`,
                          }}
                        >
                          {opt.icon}
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* UI Colors Customization */}
                <div className="pt-5 space-y-5" style={{ borderTop: '1px solid var(--mb-border)' }}>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Palette className="w-4 h-4" style={{ color: 'var(--mb-accent)' }} />
                      <h2 className="text-[16px] font-bold" style={{ color: 'var(--mb-text)' }}>
                        {lang === 'en' ? 'Interface colors' : 'ألوان الواجهة'}
                      </h2>
                    </div>

                    {state.accentColor !== 'cobalt' || state.surfaceTone !== 'slate' ? (
                      <button
                        type="button"
                        onClick={() =>
                          setState((prev) => ({
                            ...prev,
                            accentColor: 'cobalt',
                            surfaceTone: 'slate',
                          }))
                        }
                        className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 rounded-lg text-[12px] font-medium cursor-pointer transition-colors hover:opacity-80"
                        style={{
                          backgroundColor: 'var(--mb-surface-alt)',
                          color: 'var(--mb-muted)',
                        }}
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{lang === 'en' ? 'Reset' : 'إعادة التعيين'}</span>
                      </button>
                    ) : null}
                  </div>

                  {/* Accent Color Circular Swatches */}
                  {(() => {
                    const resolved = resolveTheme(state.theme);
                    const activePreset = ACCENT_PRESETS.find((p) => p.id === state.accentColor);
                    const activeHex = activePreset
                      ? resolved === 'dark'
                        ? activePreset.dark
                        : activePreset.light
                      : state.accentColor.startsWith('#')
                        ? state.accentColor
                        : ACCENT_PRESETS[0].light;
                    const activeName = activePreset
                      ? lang === 'en'
                        ? activePreset.labelEn
                        : activePreset.labelAr
                      : lang === 'en'
                        ? 'Custom'
                        : 'مخصص';

                    return (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-medium" style={{ color: 'var(--mb-muted)' }}>
                            {lang === 'en' ? 'Accent color' : 'لون التمييز'}
                          </span>
                          <span className="text-[12px] flex items-center gap-1.5" style={{ color: 'var(--mb-subtle)' }}>
                            <span>{activeName}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-tabular uppercase">{activeHex}</span>
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-3.5 py-1">
                          {ACCENT_PRESETS.map((preset) => {
                            const hex = resolved === 'dark' ? preset.dark : preset.light;
                            const active = state.accentColor === preset.id;
                            return (
                              <button
                                key={preset.id}
                                type="button"
                                onClick={() =>
                                  setState((prev) => ({ ...prev, accentColor: preset.id }))
                                }
                                title={lang === 'en' ? preset.labelEn : preset.labelAr}
                                aria-label={lang === 'en' ? preset.labelEn : preset.labelAr}
                                className="relative w-11 h-11 rounded-full flex items-center justify-center cursor-pointer transition-transform duration-150 hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mb-accent)]"
                                style={{
                                  backgroundColor: hex,
                                  boxShadow: active
                                    ? `0 0 0 2px var(--mb-surface), 0 0 0 4px ${hex}`
                                    : 'inset 0 0 0 1px rgba(0,0,0,0.08)',
                                }}
                              >
                                {active ? (
                                  <Check
                                    className="w-4 h-4 stroke-[2.75]"
                                    style={{ color: 'var(--mb-accent-fg, #ffffff)' }}
                                  />
                                ) : null}
                              </button>
                            );
                          })}

                          {/* Spectrum Custom Color Picker */}
                          <label
                            title={lang === 'en' ? 'Custom color' : 'لون مخصص'}
                            aria-label={lang === 'en' ? 'Custom color' : 'لون مخصص'}
                            className="relative w-11 h-11 rounded-full flex items-center justify-center cursor-pointer transition-transform duration-150 hover:scale-105 active:scale-95"
                            style={{
                              background: state.accentColor.startsWith('#')
                                ? state.accentColor
                                : 'conic-gradient(from 90deg, #ef4444, #f59e0b, #10b981, #3b82f6, #8b5cf6, #ec4899, #ef4444)',
                              boxShadow: state.accentColor.startsWith('#')
                                ? `0 0 0 2px var(--mb-surface), 0 0 0 4px ${state.accentColor}`
                                : 'inset 0 0 0 1px rgba(0,0,0,0.1)',
                            }}
                          >
                            <input
                              type="color"
                              value={
                                state.accentColor.startsWith('#') ? state.accentColor : activeHex
                              }
                              onChange={(e) =>
                                setState((prev) => ({ ...prev, accentColor: e.target.value }))
                              }
                              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            />
                            {state.accentColor.startsWith('#') ? (
                              <Check
                                className="w-4 h-4 stroke-[2.75] pointer-events-none"
                                style={{ color: 'var(--mb-accent-fg, #ffffff)' }}
                              />
                            ) : (
                              <Plus className="w-4 h-4 text-white drop-shadow-xs pointer-events-none" />
                            )}
                          </label>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Visual Surface Tone Wireframe Cards */}
                  <div className="space-y-2.5">
                    <div className="text-[13px] font-medium" style={{ color: 'var(--mb-muted)' }}>
                      {lang === 'en' ? 'Surface palette' : 'نمط الخلفية والأسطح'}
                    </div>
                    <div className="grid grid-cols-3 gap-2.5">
                      {(Object.keys(SURFACE_TONES) as SurfaceTone[]).map((toneKey) => {
                        const tone = SURFACE_TONES[toneKey];
                        const active = state.surfaceTone === toneKey;
                        const resolved = resolveTheme(state.theme);
                        const pal = resolved === 'dark' ? tone.dark : tone.light;
                        return (
                          <button
                            key={toneKey}
                            type="button"
                            onClick={() =>
                              setState((prev) => ({ ...prev, surfaceTone: toneKey }))
                            }
                            className="group rounded-xl p-2 text-start cursor-pointer transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mb-accent)]"
                            style={{
                              backgroundColor: active
                                ? 'var(--mb-accent-soft)'
                                : 'var(--mb-surface-alt)',
                              border: `1.5px solid ${active ? 'var(--mb-accent)' : 'var(--mb-border)'}`,
                            }}
                          >
                            {/* Mini UI Wireframe Preview */}
                            <div
                              className="w-full h-14 rounded-lg p-2 flex flex-col justify-between mb-2"
                              style={{
                                backgroundColor: pal.bg,
                                border: `1px solid ${pal.border}`,
                              }}
                            >
                              <div className="flex items-center justify-between gap-1.5">
                                <span
                                  className="h-1.5 w-8 rounded-full"
                                  style={{ backgroundColor: pal.inputBorder }}
                                />
                                <span
                                  className="h-2.5 w-2.5 rounded-full"
                                  style={{ backgroundColor: 'var(--mb-accent)' }}
                                />
                              </div>
                              <div
                                className="rounded-md p-1.5 flex items-center justify-between gap-1"
                                style={{
                                  backgroundColor: pal.surface,
                                  border: `1px solid ${pal.border}`,
                                }}
                              >
                                <span
                                  className="h-1.5 w-10 rounded-full"
                                  style={{ backgroundColor: pal.inputBorder }}
                                />
                                <span
                                  className="h-2 w-4 rounded-xs"
                                  style={{ backgroundColor: 'var(--mb-accent)' }}
                                />
                              </div>
                            </div>

                            <div className="flex items-center justify-between gap-1 px-0.5">
                              <span
                                className="text-[12px] font-semibold truncate"
                                style={{ color: active ? 'var(--mb-accent)' : 'var(--mb-text)' }}
                              >
                                {lang === 'en' ? tone.labelEn : tone.labelAr}
                              </span>
                              {active ? (
                                <Check
                                  className="w-3.5 h-3.5 shrink-0"
                                  style={{ color: 'var(--mb-accent)' }}
                                />
                              ) : null}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Language */}
                <div className="pt-5" style={{ borderTop: '1px solid var(--mb-border)' }}>
                  <h2 className="text-[16px] font-bold mb-3" style={{ color: 'var(--mb-text)' }}>
                    {tr('اللغة')}
                  </h2>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { value: 'ar', label: 'العربية' },
                        { value: 'en', label: 'English' },
                      ] as const
                    ).map((opt) => {
                      const active = state.language === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setState((prev) => ({ ...prev, language: opt.value }))}
                          className="min-h-[44px] px-3 rounded-xl flex items-center justify-center gap-2 text-[14px] font-medium cursor-pointer transition-colors"
                          style={{
                            backgroundColor: active
                              ? 'var(--mb-accent-soft)'
                              : 'var(--mb-surface-alt)',
                            color: active ? 'var(--mb-accent)' : 'var(--mb-text)',
                            border: `1px solid ${active ? 'var(--mb-accent)' : 'var(--mb-border)'}`,
                          }}
                        >
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

              </div>
            </Panel>

            {/* Single Unified Accounts Panel — accounts appear inside as a clean vertical list */}
            <Panel>
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4" style={{ color: 'var(--mb-accent)' }} />
                    <h2 className="text-[16px] font-bold" style={{ color: 'var(--mb-text)' }}>
                      {tr('الحساب')}
                    </h2>
                  </div>
                  {state.multiAccountsEnabled ? (
                    <SecondaryButton tone="accent" onClick={() => setAddAccountOpen(true)}>
                      <Plus className="w-4 h-4" />
                      <span>{lang === 'en' ? 'Add account' : 'إضافة حساب'}</span>
                    </SecondaryButton>
                  ) : null}
                </div>

                {/* Primary Account Row */}
                {(() => {
                  const mainAcc = state.accounts[MAIN_ACCOUNT_ID] ?? activeAccount;
                  const mainName = accountDisplayName(mainAcc);
                  return (
                    <div
                      className="pt-3 flex flex-wrap items-center justify-between gap-3"
                      style={{ borderTop: '1px solid var(--mb-border)' }}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-8 h-8 rounded-xl shrink-0 flex items-center justify-center"
                          style={{
                            backgroundColor: 'var(--mb-accent-soft)',
                            color: 'var(--mb-accent)',
                          }}
                        >
                          <User className="w-4 h-4" />
                        </span>
                        <div className="min-w-0 flex flex-wrap items-center gap-1.5">
                          <span
                            className="text-[15px] font-bold font-mono-tabular truncate"
                            style={{ color: 'var(--mb-text)' }}
                          >
                            {mainName}
                          </span>
                          <span className="text-[13px]" style={{ color: 'var(--mb-muted)' }}>
                            {lang === 'en' ? '· Primary' : '· الرئيسي'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setRenameTarget({
                              id: mainAcc.id,
                              label: mainAcc.label ?? '',
                            })
                          }
                          aria-label={lang === 'en' ? 'Rename account' : 'تسمية الحساب'}
                          title={lang === 'en' ? 'Rename account' : 'تسمية الحساب'}
                          className="inline-flex items-center justify-center w-9 h-9 rounded-lg cursor-pointer transition-opacity hover:opacity-80"
                          style={{ color: 'var(--mb-muted)' }}
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setLogoutConfirmOpen(true)}
                          className="inline-flex items-center gap-1.5 min-h-[38px] px-2.5 rounded-lg text-[13px] font-medium cursor-pointer transition-opacity hover:opacity-80"
                          style={{ color: 'var(--mb-red)' }}
                        >
                          <LogOut className="w-4 h-4" />
                          <span>{lang === 'en' ? 'Sign out' : 'تسجيل الخروج'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })()}

                {/* Multi-Account Toggle */}
                <div className="pt-3" style={{ borderTop: '1px solid var(--mb-border)' }}>
                  <ToggleSwitch
                    checked={state.multiAccountsEnabled}
                    onChange={(enabled) =>
                      setState((prev) => {
                        const next: AppState = { ...prev, multiAccountsEnabled: enabled };
                        if (enabled) {
                          const nextRunAt = nextDailyRunTimestamp(prev.bookingHour, prev.bookingMinute);
                          const syncedAccounts = { ...prev.accounts };
                          for (const id of Object.keys(syncedAccounts)) {
                            syncedAccounts[id] = {
                              ...syncedAccounts[id],
                              tasks: syncTasksForAccount(next, id, nextRunAt),
                            };
                          }
                          next.accounts = syncedAccounts;
                        }
                        return next;
                      })
                    }
                    label={tr('تفعيل الحجز لعدة حسابات')}
                  />
                </div>

                {/* Secondary Accounts List — one clean row per account inside the Account panel */}
                {state.multiAccountsEnabled
                  ? (() => {
                      const secondaryIds = accountIds.filter((id) => id !== MAIN_ACCOUNT_ID);
                      if (secondaryIds.length === 0) {
                        return (
                          <p
                            className="text-[13px] pt-3"
                            style={{
                              color: 'var(--mb-muted)',
                              borderTop: '1px solid var(--mb-border)',
                            }}
                          >
                            {lang === 'en'
                              ? 'No additional accounts yet. Tap "Add account" above to add one.'
                              : 'لا توجد حسابات إضافية بعد. اضغط على «إضافة حساب» لإضافة حساب جديد.'}
                          </p>
                        );
                      }

                      return (
                        <div
                          className="pt-2 divide-y"
                          style={{ borderTop: '1px solid var(--mb-border)', borderColor: 'var(--mb-border)' }}
                        >
                          {secondaryIds.map((id) => {
                            const acc = state.accounts[id];
                            if (!acc) return null;
                            return (
                              <div
                                key={id}
                                className="py-3 first:pt-2 last:pb-0 flex flex-wrap items-center justify-between gap-2.5"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span
                                    className="w-1 h-5 rounded-full shrink-0 transition-colors"
                                    style={{
                                      backgroundColor: acc.independent
                                        ? 'var(--mb-accent)'
                                        : 'var(--mb-input-border)',
                                    }}
                                  />
                                  <span
                                    className="text-[14px] font-bold font-mono-tabular truncate"
                                    style={{ color: 'var(--mb-text)' }}
                                  >
                                    {accountDisplayName(acc)}
                                  </span>
                                  <span
                                    className="text-[12px] whitespace-nowrap"
                                    style={{
                                      color: acc.independent ? 'var(--mb-accent)' : 'var(--mb-muted)',
                                    }}
                                  >
                                    {acc.independent
                                      ? lang === 'en'
                                        ? '· Independent'
                                        : '· مستقل'
                                      : lang === 'en'
                                        ? '· Shared'
                                        : '· مشترك'}
                                  </span>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                  <ToggleSwitch
                                    checked={acc.independent}
                                    onChange={(checked) =>
                                      setState((prev) => {
                                        const nextState: AppState = {
                                          ...prev,
                                          activeAccountId:
                                            !checked && prev.activeAccountId === id
                                              ? MAIN_ACCOUNT_ID
                                              : prev.activeAccountId,
                                          accounts: {
                                            ...prev.accounts,
                                            [id]: { ...prev.accounts[id], independent: checked },
                                          },
                                        };
                                        const nextRunAt = nextDailyRunTimestamp(
                                          nextState.bookingHour,
                                          nextState.bookingMinute
                                        );
                                        nextState.accounts[id] = {
                                          ...nextState.accounts[id],
                                          tasks: syncTasksForAccount(nextState, id, nextRunAt),
                                        };
                                        return nextState;
                                      })
                                    }
                                    label={lang === 'en' ? 'Independent' : 'جدول مستقل'}
                                  />

                                  {acc.independent ? (
                                    <SecondaryButton
                                      tone="accent"
                                      onClick={() => openIndependentSchedule(id, 'settings')}
                                      className="min-h-[38px] px-3 text-[13px]"
                                    >
                                      <Calendar className="w-3.5 h-3.5" />
                                      <span>{lang === 'en' ? 'Schedule' : 'تعديل الجدول'}</span>
                                    </SecondaryButton>
                                  ) : null}

                                  <button
                                    type="button"
                                    onClick={() =>
                                      setRenameTarget({
                                        id,
                                        label: acc.label ?? '',
                                      })
                                    }
                                    aria-label={lang === 'en' ? 'Rename account' : 'تسمية الحساب'}
                                    title={lang === 'en' ? 'Rename account' : 'تسمية الحساب'}
                                    className="inline-flex items-center justify-center w-9 h-9 rounded-lg cursor-pointer transition-opacity hover:opacity-80"
                                    style={{ color: 'var(--mb-muted)' }}
                                  >
                                    <Pencil className="w-4 h-4" />
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => setRemoveAccountTarget(id)}
                                    aria-label={tr('حذف')}
                                    title={tr('حذف')}
                                    className="inline-flex items-center justify-center w-9 h-9 rounded-lg cursor-pointer transition-opacity hover:opacity-80"
                                    style={{ color: 'var(--mb-red)' }}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()
                  : null}
              </div>
            </Panel>
          </div>
        ) : null}

        {route === 'account-schedule' && editingAccountId && state.accounts[editingAccountId] ? (
          <div className="max-w-4xl mx-auto space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-[22px] font-bold" style={{ color: 'var(--mb-text)' }}>
                  {lang === 'en'
                    ? `Schedule · ${accountDisplayName(state.accounts[editingAccountId])}`
                    : `جدول الحجز · ${accountDisplayName(state.accounts[editingAccountId])}`}
                </h1>
                <p className="text-[13px] mt-0.5" style={{ color: 'var(--mb-muted)' }}>
                  {tr('جدول مستقل عن الحساب الرئيسي')}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {state.accounts[MAIN_ACCOUNT_ID] ? (
                  <SecondaryButton
                    tone="accent"
                    onClick={() => handleLoadMainScheduleToAccount(editingAccountId)}
                  >
                    <Copy className="w-4 h-4" />
                    <span>
                      {lang === 'en'
                        ? 'Load main account bookings'
                        : 'إظهار حجوزات الحساب الرئيسي'}
                    </span>
                  </SecondaryButton>
                ) : null}
                <SecondaryButton onClick={() => setRoute(editingReturnRoute)}>
                  <span>{tr('رجوع')}</span>
                </SecondaryButton>
              </div>
            </div>

            <Panel>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <p className="text-[13px]" style={{ color: 'var(--mb-muted)' }}>
                  {lang === 'en'
                    ? 'Toggle each day and assign restaurants for this account.'
                    : 'فعّل الأيام واختر المطعم لكل وجبة لهذا الحساب.'}
                </p>
                <button
                  type="button"
                  onClick={() => setShowAllDaysMobile((v) => !v)}
                  className="md:hidden min-h-[38px] px-3 rounded-lg text-[13px] font-medium cursor-pointer"
                  style={{
                    backgroundColor: 'var(--mb-surface-alt)',
                    color: 'var(--mb-text)',
                    border: '1px solid var(--mb-border)',
                  }}
                >
                  {showAllDaysMobile
                    ? lang === 'en'
                      ? 'Single day'
                      : 'يوم واحد'
                    : lang === 'en'
                      ? 'All 7 days'
                      : 'كل الأيام'}
                </button>
              </div>

              {!showAllDaysMobile ? (
                <div className="md:hidden mb-3">
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-2">
                    {[0, 1, 2, 3, 4, 5, 6].map((d) => {
                      const active = selectedMobileDay === d;
                      const enabled = state.accounts[editingAccountId]?.schedule.days[d]?.enabled;
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setSelectedMobileDay(d)}
                          className="min-h-[44px] px-3.5 rounded-xl text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                          style={{
                            backgroundColor: active ? 'var(--mb-accent)' : 'var(--mb-surface-alt)',
                            color: active ? 'var(--mb-accent-fg, #ffffff)' : 'var(--mb-text)',
                            opacity: enabled || active ? 1 : 0.65,
                          }}
                        >
                          {dayName(lang, d)}
                        </button>
                      );
                    })}
                  </div>
                  <div>{renderDayEditor(selectedMobileDay, editingAccountId)}</div>
                </div>
              ) : null}

              <div
                className={`${showAllDaysMobile ? 'block' : 'hidden md:block'} divide-y`}
                style={{ borderColor: 'var(--mb-border)' }}
              >
                {[0, 1, 2, 3, 4, 5, 6].map((day) => renderDayEditor(day, editingAccountId))}
              </div>
            </Panel>
          </div>
        ) : null}
      </main>

      {/* Mobile Fixed Bottom Tab Bar */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-16 grid grid-cols-2 backdrop-blur-md"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--mb-surface) 92%, transparent)',
          borderTop: '1px solid var(--mb-border)',
        }}
      >
        {navItems.map((item) => {
          const active = route === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setRoute(item.id)}
              className="flex flex-col items-center justify-center gap-1 min-h-[44px] cursor-pointer"
              style={{ color: active ? 'var(--mb-accent)' : 'var(--mb-muted)' }}
            >
              {item.icon}
              <span className="text-[11px] font-medium whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Modals */}
      <Modal
        open={timePickerOpen}
        title={tr('وقت الحجز التلقائي')}
        onClose={() => setTimePickerOpen(false)}
      >
        {(() => {
          const hh = String(tempHour).padStart(2, '0');
          const mm = String(tempMinute).padStart(2, '0');
          const periodLabel =
            tempHour < 12
              ? lang === 'en'
                ? 'Morning (AM)'
                : 'صباحاً'
              : lang === 'en'
                ? 'Evening (PM)'
                : 'مساءً';
          const previewNext = formatWhen(
            lang,
            nextDailyRunTimestamp(tempHour, tempMinute)
          );
          const presets = [
            { h: 7, m: 0 },
            { h: 8, m: 30 },
            { h: 10, m: 0 },
            { h: 12, m: 0 },
            { h: 16, m: 0 },
            { h: 20, m: 0 },
          ];

          return (
            <div className="space-y-4 mt-2">
              {/* Live Next Run + Native Clock Trigger */}
              <div className="flex items-center justify-between gap-2 text-[13px]">
                <span style={{ color: 'var(--mb-muted)' }}>
                  {lang === 'en' ? 'Next run: ' : 'الجولة القادمة: '}
                  <strong className="font-mono-tabular" style={{ color: 'var(--mb-text)' }}>
                    {previewNext}
                  </strong>
                </span>
                <label
                  className="relative inline-flex items-center gap-1.5 min-h-[34px] px-2.5 rounded-lg text-[12px] font-medium cursor-pointer"
                  style={{
                    backgroundColor: 'var(--mb-surface-alt)',
                    color: 'var(--mb-accent)',
                  }}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>{lang === 'en' ? 'Clock' : 'ساعة الجهاز'}</span>
                  <input
                    type="time"
                    value={`${hh}:${mm}`}
                    onChange={(e) => {
                      const [hStr, mStr] = e.target.value.split(':');
                      const h = Number(hStr);
                      const m = Number(mStr);
                      if (!Number.isNaN(h) && !Number.isNaN(m)) {
                        setTempHour(h);
                        setTempMinute(m);
                      }
                    }}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                </label>
              </div>

              {/* Tactile Stepper Columns */}
              <div
                dir="ltr"
                className="rounded-2xl p-4 flex items-center justify-center gap-4"
                style={{
                  backgroundColor: 'var(--mb-surface-alt)',
                  border: '1px solid var(--mb-border)',
                }}
              >
                {/* Hours Column */}
                <div className="flex flex-col items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={lang === 'en' ? 'Increase hour' : 'زيادة الساعة'}
                    onClick={() => setTempHour((h) => (h + 1) % 24)}
                    className="w-16 h-11 rounded-xl flex items-center justify-center cursor-pointer transition-colors hover:opacity-80 active:scale-95"
                    style={{
                      backgroundColor: 'var(--mb-surface)',
                      border: '1px solid var(--mb-border)',
                      color: 'var(--mb-text)',
                    }}
                  >
                    <ChevronUp className="w-5 h-5" />
                  </button>
                  <div
                    className="w-16 h-14 rounded-xl flex items-center justify-center text-[28px] font-bold font-mono-tabular"
                    style={{
                      backgroundColor: 'var(--mb-surface)',
                      border: '1.5px solid var(--mb-accent)',
                      color: 'var(--mb-text)',
                    }}
                  >
                    {hh}
                  </div>
                  <button
                    type="button"
                    aria-label={lang === 'en' ? 'Decrease hour' : 'إنقاص الساعة'}
                    onClick={() => setTempHour((h) => (h + 23) % 24)}
                    className="w-16 h-11 rounded-xl flex items-center justify-center cursor-pointer transition-colors hover:opacity-80 active:scale-95"
                    style={{
                      backgroundColor: 'var(--mb-surface)',
                      border: '1px solid var(--mb-border)',
                      color: 'var(--mb-text)',
                    }}
                  >
                    <ChevronDown className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex flex-col items-center gap-1">
                  <span className="text-[28px] font-bold leading-none" style={{ color: 'var(--mb-muted)' }}>
                    :
                  </span>
                  <span className="text-[11px] font-medium" style={{ color: 'var(--mb-subtle)' }}>
                    {periodLabel}
                  </span>
                </div>

                {/* Minutes Column */}
                <div className="flex flex-col items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={lang === 'en' ? 'Increase minute' : 'زيادة الدقيقة'}
                    onClick={() => setTempMinute((m) => (m + 1) % 60)}
                    className="w-16 h-11 rounded-xl flex items-center justify-center cursor-pointer transition-colors hover:opacity-80 active:scale-95"
                    style={{
                      backgroundColor: 'var(--mb-surface)',
                      border: '1px solid var(--mb-border)',
                      color: 'var(--mb-text)',
                    }}
                  >
                    <ChevronUp className="w-5 h-5" />
                  </button>
                  <div
                    className="w-16 h-14 rounded-xl flex items-center justify-center text-[28px] font-bold font-mono-tabular"
                    style={{
                      backgroundColor: 'var(--mb-surface)',
                      border: '1.5px solid var(--mb-accent)',
                      color: 'var(--mb-text)',
                    }}
                  >
                    {mm}
                  </div>
                  <button
                    type="button"
                    aria-label={lang === 'en' ? 'Decrease minute' : 'إنقاص الدقيقة'}
                    onClick={() => setTempMinute((m) => (m + 59) % 60)}
                    className="w-16 h-11 rounded-xl flex items-center justify-center cursor-pointer transition-colors hover:opacity-80 active:scale-95"
                    style={{
                      backgroundColor: 'var(--mb-surface)',
                      border: '1px solid var(--mb-border)',
                      color: 'var(--mb-text)',
                    }}
                  >
                    <ChevronDown className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Quick Minute Snap Bar */}
              <div dir="ltr" className="grid grid-cols-4 gap-2">
                {[0, 15, 30, 45].map((mVal) => {
                  const active = tempMinute === mVal;
                  return (
                    <button
                      key={mVal}
                      type="button"
                      onClick={() => setTempMinute(mVal)}
                      className="min-h-[38px] rounded-xl text-[13px] font-semibold font-mono-tabular cursor-pointer transition-colors"
                      style={{
                        backgroundColor: active ? 'var(--mb-accent-soft)' : 'var(--mb-surface-alt)',
                        color: active ? 'var(--mb-accent)' : 'var(--mb-muted)',
                        border: `1px solid ${active ? 'var(--mb-accent)' : 'var(--mb-border)'}`,
                      }}
                    >
                      :{String(mVal).padStart(2, '0')}
                    </button>
                  );
                })}
              </div>

              {/* Quick Time Presets */}
              <div className="space-y-1.5">
                <div className="text-[12px] font-medium" style={{ color: 'var(--mb-subtle)' }}>
                  {lang === 'en' ? 'Quick times' : 'أوقات سريعة'}
                </div>
                <div dir="ltr" className="grid grid-cols-3 gap-2">
                  {presets.map((p) => {
                    const active = tempHour === p.h && tempMinute === p.m;
                    const label = `${String(p.h).padStart(2, '0')}:${String(p.m).padStart(2, '0')}`;
                    return (
                      <button
                        key={label}
                        type="button"
                        onClick={() => {
                          setTempHour(p.h);
                          setTempMinute(p.m);
                        }}
                        className="min-h-[40px] rounded-xl text-[13px] font-semibold font-mono-tabular cursor-pointer transition-colors"
                        style={{
                          backgroundColor: active ? 'var(--mb-accent)' : 'var(--mb-surface-alt)',
                          color: active ? 'var(--mb-accent-fg, #ffffff)' : 'var(--mb-text)',
                          border: `1px solid ${active ? 'var(--mb-accent)' : 'var(--mb-border)'}`,
                        }}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <SecondaryButton onClick={() => setTimePickerOpen(false)}>
                  {tr('إلغاء')}
                </SecondaryButton>
                <PrimaryButton onClick={handleSaveTime}>{tr('حفظ')}</PrimaryButton>
              </div>
            </div>
          );
        })()}
      </Modal>



      <Modal
        open={addAccountOpen}
        title={tr('إضافة حساب جامعي')}
        onClose={() => !addSubmitting && setAddAccountOpen(false)}
      >
        <p className="text-[13px] mb-3" style={{ color: 'var(--mb-muted)' }}>
          {tr('سيتم التحقق من بيانات الحساب وتحميل المطاعم قبل حفظه على هذا الجهاز.')}
        </p>
        <form onSubmit={handleAddAccount} className="space-y-3">
          <TextInput
            value={addLabel}
            onChange={setAddLabel}
            placeholder={
              lang === 'en'
                ? 'Account name (optional — defaults to ID)'
                : 'اسم الحساب (اختياري — الافتراضي رقم الحساب)'
            }
          />
          <TextInput
            value={addUser}
            onChange={setAddUser}
            placeholder={tr('رقم التسجيل الجامعي')}
          />
          <TextInput
            value={addPass}
            onChange={setAddPass}
            placeholder={tr('كلمة المرور')}
            type="password"
          />
          <div className="flex items-center justify-end gap-2 pt-1">
            <SecondaryButton disabled={addSubmitting} onClick={() => setAddAccountOpen(false)}>
              {tr('إلغاء')}
            </SecondaryButton>
            <PrimaryButton type="submit" disabled={addSubmitting}>
              {tr('التحقق والإضافة')}
            </PrimaryButton>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(renameTarget)}
        title={lang === 'en' ? 'Account name' : 'تسمية الحساب'}
        onClose={() => setRenameTarget(null)}
      >
        {renameTarget && state.accounts[renameTarget.id] ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const clean = renameTarget.label.trim();
              setState((prev) => {
                const acc = prev.accounts[renameTarget.id];
                if (!acc) return prev;
                return {
                  ...prev,
                  accounts: {
                    ...prev.accounts,
                    [renameTarget.id]: {
                      ...acc,
                      label: clean || undefined,
                    },
                  },
                };
              });
              setRenameTarget(null);
            }}
            className="space-y-3 mt-1"
          >
            <p className="text-[13px]" style={{ color: 'var(--mb-muted)' }}>
              {lang === 'en'
                ? `Leave empty to display the default ID (${state.accounts[renameTarget.id].username}).`
                : `اتركه فارغاً ليظهر رقم الحساب افتراضياً (${state.accounts[renameTarget.id].username}).`}
            </p>
            <TextInput
              value={renameTarget.label}
              onChange={(val) =>
                setRenameTarget((prev) => (prev ? { ...prev, label: val } : null))
              }
              placeholder={state.accounts[renameTarget.id].username}
            />
            <div className="flex items-center justify-end gap-2 pt-1">
              <SecondaryButton onClick={() => setRenameTarget(null)}>
                {tr('إلغاء')}
              </SecondaryButton>
              <PrimaryButton type="submit">{tr('حفظ')}</PrimaryButton>
            </div>
          </form>
        ) : null}
      </Modal>

      <Modal
        open={Boolean(removeAccountTarget)}
        title={tr('حذف الحساب')}
        onClose={() => setRemoveAccountTarget(null)}
      >
        <p className="text-[14px] mb-4" style={{ color: 'var(--mb-muted)' }}>
          {tr('سيتم حذف بيانات الدخول ومهام هذا الحساب فقط. لن تتأثر الحسابات الأخرى.')}
        </p>
        <div className="flex items-center justify-end gap-2">
          <SecondaryButton onClick={() => setRemoveAccountTarget(null)}>
            {tr('إلغاء')}
          </SecondaryButton>
          <PrimaryButton
            danger
            onClick={() => removeAccountTarget && handleRemoveAccount(removeAccountTarget)}
          >
            {tr('حذف')}
          </PrimaryButton>
        </div>
      </Modal>

      <Modal
        open={logoutConfirmOpen}
        title={tr('تسجيل الخروج')}
        onClose={() => setLogoutConfirmOpen(false)}
      >
        <p className="text-[14px] mb-4" style={{ color: 'var(--mb-muted)' }}>
          {tr('سيتم حذف بيانات الحساب وكل المهام المجدولة وإيقاف أي عملية جارية. هل تريد المتابعة؟')}
        </p>
        <div className="flex items-center justify-end gap-2">
          <SecondaryButton onClick={() => setLogoutConfirmOpen(false)}>
            {tr('إلغاء')}
          </SecondaryButton>
          <PrimaryButton danger onClick={handleLogout}>
            {tr('تسجيل الخروج')}
          </PrimaryButton>
        </div>
      </Modal>

      <Modal
        open={Boolean(retryTaskTarget)}
        title={tr('إعادة جدولة المهمة')}
        onClose={() => setRetryTaskTarget(null)}
      >
        <p className="text-[14px] leading-relaxed mb-4" style={{ color: 'var(--mb-muted)' }}>
          {retryTaskTarget?.status === 'UNKNOWN_RESULT'
            ? `${tr('نتيجة هذه المهمة غير مؤكدة وقد يكون الحجز تم فعلاً؛ تحقق من موقع الخدمات الجامعية أولاً.')}\n\n`
            : ''}
          {tr('ستُنفَّذ عند الضغط على «الحجز الآن» أو في الجولة التلقائية القادمة.')}
        </p>
        <div className="flex items-center justify-end gap-2">
          <SecondaryButton onClick={() => setRetryTaskTarget(null)}>{tr('إلغاء')}</SecondaryButton>
          <PrimaryButton onClick={() => retryTaskTarget && handleRescheduleTask(retryTaskTarget)}>
            {tr('إعادة الجدولة')}
          </PrimaryButton>
        </div>
      </Modal>

      {toast ? (
        <div
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl text-[13px] font-medium text-white shadow-lg"
          style={{ backgroundColor: '#0F172A' }}
        >
          {toast}
        </div>
      ) : null}
    </div>
  );
}

export default App;
