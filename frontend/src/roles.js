// أدوار الفريق والصلاحيات
export const ROLES = {
  admin: { label: 'مدير', badge: 'badge-accent' },
  content_creator: { label: 'كونتنت كريتور', badge: 'badge-gold' },
  media_buyer: { label: 'ميديا باير', badge: 'badge-amber' },
  moderator: { label: 'مودريتور', badge: 'badge-gray' },
};

export const roleLabel = (role) => ROLES[role]?.label || 'عضو';
export const roleBadge = (role) => ROLES[role]?.badge || 'badge-gray';

// صلاحيات كل دور
export const can = {
  // يشوف العملاء والتاسكات
  seeClients: (role) => ['admin', 'content_creator'].includes(role),
  // يشوف الإعلانات
  seeAds: (role) => ['admin', 'content_creator', 'media_buyer'].includes(role),
  // يضيف/يعدل إعلانات
  editAds: (role) => ['admin', 'content_creator', 'media_buyer'].includes(role),
  // يشوف الباكيدجات
  seePackages: (role) => role === 'admin',
  // يشوف صافي الربح
  seeProfit: (role) => role === 'admin',
  // يشوف الفريق ويديره
  seeTeam: (role) => role === 'admin',
  // يشوف سجل دخول/خروج المودريتور
  seeModeratorTime: (role) => role === 'admin',
  // يشوف الرئيسية (داشبورد)
  seeDashboard: (role) => ['admin', 'content_creator', 'media_buyer'].includes(role),
  // يشوف الطلبات
  seeRequests: (role) => ['admin', 'content_creator', 'media_buyer'].includes(role),
  // مودريتور: بس تسجيل دخول/خروج
  isModerator: (role) => role === 'moderator',
};
