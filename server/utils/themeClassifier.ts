export interface ThemeConfig {
  id: string;
  name: string;
  icon: string;
  color: string;
  contentTypeIds: number[];
  cat3Codes?: string[];
  keywords?: string[];
  areaCode?: number[];
}

export const THEMES: ThemeConfig[] = [
  {
    id: "healing",
    name: "자연·힐링",
    icon: "heart",
    color: "#805AD5",
    contentTypeIds: [12, 28],
    cat3Codes: ["A02010100", "A02010400", "A01010100", "A01010200"],
    keywords: ["휴양림", "온천", "스파", "힐링", "자연"],
  },
  {
    id: "hiking",
    name: "트레킹 / 하이킹",
    icon: "trending-up",
    color: "#38A169",
    contentTypeIds: [12],
    cat3Codes: ["A01010400", "A01010700", "A02010800"],
    keywords: ["둘레길", "트레킹", "등산", "산책로", "올레길"],
  },
  {
    id: "food",
      name: "맛집 탐방",
      icon: "coffee",
      color: "#E53E3E",
      contentTypeIds: [39],
      cat3Codes: ["A05020100", "A05020200", "A05020700"],
      keywords: ["맛집", "향토", "전통", "음식"],
  },
  {
    id: "festival",
    name: "지역 축제",
    icon: "star",
    color: "#F6AD55",
    contentTypeIds: [15],
  },
  {
    id: "daytrip",
    name: "당일치기 근교 여행",
    icon: "map-pin",
    color: "#4A90E2",
    contentTypeIds: [12, 14],
    areaCode: [1, 31, 2], // 서울, 경기, 인천
    cat3Codes: ["A01010100", "A02010100", "A02010200"],
  },
];

export function getThemeById(themeId: string): ThemeConfig | undefined {
  return THEMES.find((t) => t.id === themeId);
}

export function classifyByTheme(item: any): string | null {
  const { contenttypeid, cat3, title } = item;
  const contentType = parseInt(contenttypeid);

  for (const theme of THEMES) {
    if (!theme.contentTypeIds.includes(contentType)) continue;

    if (theme.cat3Codes && cat3) {
      if (theme.cat3Codes.includes(cat3)) {
        return theme.id;
      }
    }

    if (theme.keywords && title) {
      const titleLower = title.toLowerCase();
      if (theme.keywords.some((kw) => titleLower.includes(kw))) {
        return theme.id;
      }
    }

    if (!theme.cat3Codes && !theme.keywords) {
      return theme.id;
    }
  }

  return null;
}

export function truncateDescription(text: string, maxLength: number = 50): string {
  if (!text) return "";
  const cleaned = text.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
  if (cleaned.length <= maxLength) return cleaned;
  return cleaned.substring(0, maxLength).trim() + "...";
}

export function extractArea(addr: string): string {
  if (!addr) return "";
  const parts = addr.split(" ");
  if (parts.length >= 2) {
    return `${parts[0]} ${parts[1]}`;
  }
  return parts[0] || "";
}

export function formatDate(dateStr: string): string {
  if (!dateStr || dateStr.length !== 8) return dateStr;
  return `${dateStr.substring(0, 4)}-${dateStr.substring(4, 6)}-${dateStr.substring(6, 8)}`;
}
