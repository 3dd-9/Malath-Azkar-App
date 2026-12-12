export type CategoryGroup = "daily" | "worship" | "life";

export type CategoryMeta = {
  key: string;
  label: string;
  description: string;
  group: CategoryGroup;
  /** اسم أيقونة lucide المستخدمة في البطاقة (انظر CategoryIcon). */
  icon: string;
};

export const GROUPS: { key: CategoryGroup; label: string }[] = [
  { key: "daily", label: "أذكار اليوم والليلة" },
  { key: "worship", label: "العبادة والطاعة" },
  { key: "life", label: "في شؤون الحياة" },
];

/** ترتيب العرض في صفحة الأذكار. أي تصنيف جديد في قاعدة البيانات يظهر تلقائيًا في «أخرى». */
export const CATEGORIES: CategoryMeta[] = [
  { key: "morning", label: "أذكار الصباح", description: "تُقال بعد صلاة الفجر وحتى الضحى", group: "daily", icon: "sunrise" },
  { key: "evening", label: "أذكار المساء", description: "تُقال بعد صلاة العصر وحتى المغرب", group: "daily", icon: "sunset" },
  { key: "sleep", label: "أذكار النوم", description: "قبل أن تضع جنبك على الفراش", group: "daily", icon: "bed" },
  { key: "wakeup", label: "الاستيقاظ", description: "أول ما تفتح عينيك", group: "daily", icon: "alarm" },
  { key: "prayer", label: "بعد الصلاة", description: "أذكار ما بعد السلام من الفريضة", group: "worship", icon: "prayer" },
  { key: "inprayer", label: "أذكار الصلاة", description: "الاستفتاح والركوع والسجود والتشهد", group: "worship", icon: "prayer" },
  { key: "adhan", label: "الأذان", description: "ما يُقال عند سماع المؤذن وبعده", group: "worship", icon: "mosque" },
  { key: "mosque", label: "المسجد", description: "دخول المسجد والخروج منه", group: "worship", icon: "mosque" },
  { key: "wudu", label: "الوضوء", description: "قبل الوضوء وبعده", group: "worship", icon: "drops" },
  { key: "istikhara", label: "الاستخارة", description: "دعاء الاستخارة عند الحاجة", group: "worship", icon: "compass" },
  { key: "quran", label: "أدعية من القرآن", description: "أدعية الأنبياء والصالحين في القرآن", group: "worship", icon: "book" },
  { key: "general", label: "أذكار متنوعة", description: "أذكار وأدعية جامعة", group: "worship", icon: "sparkles" },
  { key: "home", label: "المنزل", description: "دخول البيت والخروج منه", group: "life", icon: "home" },
  { key: "clothing", label: "اللباس", description: "لبس الثوب الجديد وخلعه", group: "life", icon: "shirt" },
  { key: "toilet", label: "الخلاء", description: "دخول الخلاء والخروج منه", group: "life", icon: "door" },
  { key: "food", label: "الطعام والصيام", description: "قبل الأكل وبعده، وعند الإفطار", group: "life", icon: "food" },
  { key: "travel", label: "السفر والحج", description: "الركوب والسفر والتلبية", group: "life", icon: "plane" },
  { key: "social", label: "السلام والمجالس", description: "إفشاء السلام وكفارة المجلس", group: "life", icon: "users" },
  { key: "distress", label: "الهم والكرب", description: "أدعية الفرج وإزالة الهم", group: "life", icon: "heart" },
  { key: "illness", label: "المرض والرقية", description: "الرقية وزيارة المريض", group: "life", icon: "health" },
  { key: "weather", label: "الريح والمطر", description: "عند الريح والرعد والمطر", group: "life", icon: "rain" },
  { key: "funeral", label: "الجنائز والعزاء", description: "عند الميت والتعزية", group: "life", icon: "flower" },
];

const BY_KEY = new Map(CATEGORIES.map(c => [c.key, c]));

export function categoryMeta(key: string, fallbackLabel?: string): CategoryMeta {
  return (
    BY_KEY.get(key) ?? {
      key,
      label: fallbackLabel || key,
      description: "",
      group: "life",
      icon: "sparkles",
    }
  );
}

/** تصنيف الوقت من اليوم الذي يُقترح الآن. */
export function suggestedCategory(date = new Date()): string {
  const hour = date.getHours();
  if (hour >= 4 && hour < 12) return "morning";
  if (hour >= 12 && hour < 21) return "evening";
  return "sleep";
}
