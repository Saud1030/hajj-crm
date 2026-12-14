export type StageRow = {
  status: string; employmentType: string | null; vacancyId: string | null; personId: string | null;
  fullName: string; phone: string | null; nationalId: string | null; nationality: string | null; city: string | null;
};

/** A profile is complete once the data needed to create the employee file is present. */
export const profileComplete = (a: StageRow) => !!(a.fullName?.trim() && a.phone && a.nationalId && a.nationality);

export const STATUS_LABEL: Record<string, string> = {
  new: "جديد", selected: "مختار للمقابلة", interviewed: "تمت المقابلة", accepted: "مقبول", nominated: "تم ترشيحه كمرشد", rejected: "مرفوض",
  hired: "موظف", terminated: "تم إنهاء الخدمة", resigned: "مستقيل", ended: "انتهى العمل",
};
export const EMPLOYMENT_LABEL: Record<string, string> = { permanent: "دائم", temporary: "مؤقت", contract: "على أساس العقد" };

const IN_PIPELINE = ["new", "selected", "interviewed", "accepted", "nominated"];
const hired = (type: string) => (a: StageRow) => a.status === "hired" && a.employmentType === type;

/** Status wording; guides follow their own path (approval, interview, field tour, nomination). */
export const statusLabel = (status: string, kind?: string) =>
  kind === "guide" && status === "new" ? "بانتظار الموافقة" : kind === "guide" && status === "accepted" ? "بانتظار جولة ميدانية" : STATUS_LABEL[status] ?? status;

type FileRow = { fullName: string; phone: string | null; nationalId: string | null; nationality: string | null; profession?: string | null; birthDate?: string | null; idExpiry?: string | null; photoUrl?: string | null; idPhotoUrl?: string | null };
/** What the admin still needs before approving: the labels of the empty fields. */
export function missingFields(a: FileRow): string[] {
  const need: [string, unknown][] = [
    ["الاسم الثلاثي", a.fullName?.trim().split(/\s+/).length >= 3], ["رقم الهوية", a.nationalId], ["الجوال", a.phone], ["الجنسية", a.nationality], ["المهنة", a.profession],
    ["تاريخ الميلاد", a.birthDate], ["انتهاء الهوية", a.idExpiry], ["الصورة الشخصية", a.photoUrl], ["صورة الإقامة", a.idPhotoUrl],
  ];
  return need.filter(([, v]) => !v).map(([label]) => label);
}

/** Sidebar views: each is a filter over the same applicants table. */
export const VIEWS: Record<string, { label: string; match: (a: StageRow) => boolean }> = {
  "profile-complete": { label: "تم اكتمال الملف الشخصي", match: (a) => profileComplete(a) && !a.personId },
  "profile-incomplete": { label: "الملف الشخصي غير مكتمل", match: (a) => !profileComplete(a) && !a.personId },
  "profile-created": { label: "تم إنشاء الملف الشخصي", match: (a) => !!a.personId },
  applicants: { label: "المرشحون المتقدمون", match: (a) => !!a.vacancyId && IN_PIPELINE.includes(a.status) },
  selected: { label: "اختر للمقابلة", match: (a) => a.status === "selected" },
  interviewed: { label: "تم إجراء مقابلة", match: (a) => a.status === "interviewed" },
  "field-tour": { label: "بانتظار جولة ميدانية", match: (a) => a.status === "accepted" && !a.personId },
  nominated: { label: "المرشحون كمرشدين", match: (a) => a.status === "nominated" },
  permanent: { label: "موظف دائم", match: hired("permanent") },
  temporary: { label: "موظف مؤقت", match: hired("temporary") },
  contract: { label: "موظف على أساس العقد", match: hired("contract") },
  terminated: { label: "تم إنهاء الخدمة", match: (a) => a.status === "terminated" },
  resigned: { label: "مستقيل", match: (a) => a.status === "resigned" },
  ended: { label: "انتهى العمل", match: (a) => a.status === "ended" },
  rejected: { label: "تم رفض طلب الوظيفة", match: (a) => a.status === "rejected" },
};
