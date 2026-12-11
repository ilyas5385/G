export type Language = 'ar' | 'en';

const EN: Record<string, string> = {
  'النظام': 'System',
  'فاتح': 'Light',
  'داكن': 'Dark',
  'الإعدادات': 'Settings',
  'رجوع': 'Back',
  'المظهر': 'Appearance',
  'اللغة': 'Language',
  'الحساب': 'Account',
  'المظهر واللغة والحساب': 'Appearance, language, and account',
  'العربية': 'العربية',
  'الإنجليزية': 'English',
  'تسجيل الخروج وحذف بيانات الحساب': 'Sign out and remove account data',
  'سيتم حذف بيانات الحساب وكل المهام المجدولة وإيقاف أي عملية جارية. هل تريد المتابعة؟':
    'Account data and all scheduled tasks will be deleted, and any active work will stop. Continue?',
  'الجدول الأسبوعي والمهام': 'Weekly schedule and tasks',
  'الحجز الآن للأيام الثلاثة القادمة': 'Book now for the next 3 days',
  'الحجز التلقائي متوقف': 'Automatic booking is off',
  'الحجز التلقائي مفعّل': 'Automatic booking is on',
  'السماح بالمنبّهات الدقيقة': 'Allow exact alarms',
  'بانتظار التنفيذ': 'Pending',
  'تحتاج مراجعة': 'Needs review',
  'تحديث المطاعم': 'Refresh restaurants',
  'تسجيل الخروج': 'Sign out',
  'تسجيل الدخول': 'Sign in',
  'تسجيل الدخول بحساب Progress / WebEtu': 'Sign in with Progress / WebEtu',
  'تسجيل الدخول من جديد': 'Sign in again',
  'تفعيل الحجز التلقائي يومياً': 'Enable daily automatic booking',
  'جارٍ الاتصال وتحميل المطاعم...': 'Connecting and loading restaurants…',
  'جارٍ التحديث…': 'Refreshing…',
  'جارٍ التنفيذ الآن…': 'Working now…',
  'جارٍ تنفيذ الحجز…': 'Booking in progress…',
  'جاهز للاتصال': 'Ready to connect',
  'رقم التسجيل الجامعي': 'University registration number',
  'كلمة المرور': 'Password',
  'إظهار كلمة المرور': 'Show password',
  'إلغاء': 'Cancel',
  'محجوزة': 'Booked',
  'لا توجد عمليات': 'No operations yet',
  'لا توجد مطاعم متاحة — حدّث القائمة': 'No restaurants for this meal — refresh the list',
  'لم تصل أي مطاعم لهذا الحساب': 'No restaurants were returned for this account',
  'وصلت قائمة مطاعم فارغة': 'The restaurant list is empty',
  'وقت الحجز التلقائي': 'Automatic booking time',
  'في كل تشغيل يُفحص اليوم +1 و+2 و+3. فعّل الأيام والوجبات المطلوبة ثم اختر المطعم لكل وجبة.':
    'Each run checks the next 1–3 days. Enable the days and meals you want, then choose a restaurant for each meal.',
  'الإفطار': 'Breakfast',
  'الغداء': 'Lunch',
  'العشاء': 'Dinner',
  'الأحد': 'Sunday',
  'الاثنين': 'Monday',
  'الثلاثاء': 'Tuesday',
  'الأربعاء': 'Wednesday',
  'الخميس': 'Thursday',
  'الجمعة': 'Friday',
  'السبت': 'Saturday',
  'نظام حجز الوجبات الجامعية تلقائياً': 'Automatic university meal booking',
  'شاشة المهام والسجل (Debug)': 'Tasks and history (Debug)',
  'المهام المحفوظة': 'Saved tasks',
  'سجل عمليات الحجز وإعادة الجدولة': 'Booking and rescheduling history',
  'تحديث': 'Refresh',
  'إعادة الجدولة': 'Reschedule',
  'إعادة المحاولة': 'Retry',
  'لا توجد مهام محفوظة': 'No saved tasks',
  'ستُنفَّذ عند الضغط على «الحجز الآن» أو في الجولة التلقائية القادمة.':
    'Runs when you tap Book now or at the next automatic run.',
  'تفعيل الحجز لعدة حسابات': 'Enable booking for multiple accounts',
  'الحسابات الإضافية تشارك الجدول والمطاعم مع الرئيسي افتراضياً. يمكنك فصل جدول كل حساب عند الحاجة؛ وقت التنفيذ يبقى مشتركاً.':
    'Additional accounts share the main schedule and restaurants by default. You can separate each account schedule if needed; booking time remains shared.',
  '＋  إضافة حساب': '+ Add account',
  'جدول مستقل عن الحساب الرئيسي': 'Independent schedule from main account',
  'حذف': 'Remove',
  'إضافة حساب جامعي': 'Add university account',
  'سيتم التحقق من بيانات الحساب وتحميل المطاعم قبل حفظه على هذا الجهاز.':
    'Account credentials will be verified and restaurants loaded before saving on this device.',
  'التحقق والإضافة': 'Verify and add',
  'تم التحقق وإضافة الحساب': 'Account verified and added',
  'حذف الحساب': 'Remove account',
  'سيتم حذف بيانات الدخول ومهام هذا الحساب فقط. لن تتأثر الحسابات الأخرى.':
    'Only this account credentials and tasks will be removed. Other accounts will not be affected.',
  'اختيار الحساب': 'Choose account',
  'إعادة جدولة المهمة': 'Reschedule task',
  'لا توجد وجبات مطلوبة للأيام الثلاثة القادمة': 'No meals are scheduled for the next three days',
  'لا توجد وجبات للحجز: فعّل الأيام والوجبات المطلوبة أولاً':
    'No meals to book: enable the days and meals you want first',
  'تعذّر الوصول إلى الخادم؛ تحقق من الإنترنت': 'Could not reach the server; check your internet connection',
  'سجّل الدخول من جديد أولاً': 'Sign in again first',
  'أدخل بيانات الدخول': 'Enter your sign-in details',
  'أُوقف الحجز التلقائي': 'Automatic booking stopped',
  'يلزم تسجيل الدخول من جديد': 'Sign in again is required',
  'فشل': 'Failed',
  'قيد التنفيذ': 'Running',
  'مجدولة': 'Scheduled',
  'ملغاة': 'Cancelled',
  'نتيجة غير مؤكدة': 'Uncertain result',
  'تم الحجز': 'Booked',
  'بانتظار إعادة المحاولة': 'Waiting to retry',
  'حفظ': 'Save',
  'إغلاق': 'Close',
  'نتيجة هذه المهمة غير مؤكدة وقد يكون الحجز تم فعلاً؛ تحقق من موقع الخدمات الجامعية أولاً.':
    'This task result is uncertain and the booking may have already succeeded; check the university portal first.',
};

export function t(lang: Language, value: string): string {
  if (lang !== 'en') return value;
  const exact = EN[value];
  if (exact) return exact;
  if (value.startsWith('الحساب: ')) return 'Account: ' + value.substring('الحساب: '.length);
  if (value.startsWith('  •  الجولة القادمة: ')) {
    return '  •  Next run: ' + value.substring('  •  الجولة القادمة: '.length);
  }
  if (value.startsWith('الوقت: ')) return 'Time: ' + value.substring('الوقت: '.length);
  if (value.startsWith('آخر نتيجة: ')) return 'Last result: ' + value.substring('آخر نتيجة: '.length);
  if (value.startsWith('المطعم: ')) return 'Restaurant: ' + value.substring('المطعم: '.length);
  if (value.startsWith('تم تحديث قائمة المطاعم (')) {
    return 'Restaurant list updated (' + value.substring('تم تحديث قائمة المطاعم ('.length);
  }
  if (value.startsWith('فشل التحديث: ')) return 'Refresh failed: ' + value.substring('فشل التحديث: '.length);
  if (value.startsWith('فشل الاتصال: ')) return 'Connection failed: ' + value.substring('فشل الاتصال: '.length);
  if (value.startsWith('الرئيسي · ')) return 'Main · ' + value.substring('الرئيسي · '.length);
  return value;
}

const DAYS_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const DAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function dayName(lang: Language, day: number): string {
  if (day < 0 || day > 6) return '';
  return lang === 'en' ? DAYS_EN[day] : DAYS_AR[day];
}

const MEALS_AR = ['الإفطار', 'الغداء', 'العشاء'];
const MEALS_EN = ['Breakfast', 'Lunch', 'Dinner'];

export function mealName(lang: Language, meal: number): string {
  if (meal < 1 || meal > 3) return lang === 'en' ? 'Meal' : 'وجبة';
  return lang === 'en' ? MEALS_EN[meal - 1] : MEALS_AR[meal - 1];
}

function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function formatWhen(lang: Language, ts: number): string {
  if (!ts || ts <= 0) return '—';
  const d = new Date(ts);
  const now = new Date();
  const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  if (sameDay(d, now)) return (lang === 'en' ? 'Today ' : 'اليوم ') + hm;
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  if (sameDay(d, tomorrow)) return (lang === 'en' ? 'Tomorrow ' : 'غداً ') + hm;
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (sameDay(d, yesterday)) return (lang === 'en' ? 'Yesterday ' : 'أمس ') + hm;
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hm}`;
}
