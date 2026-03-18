import {
  THEMES,
  ThemeConfig,
  getThemeById,
  truncateDescription,
  extractArea,
  formatDate,
} from "../utils/themeClassifier";
import { SAMPLE_DESTINATIONS, SAMPLE_DESTINATION_DETAILS } from "../data/sampleDestinations";
import { db } from "../db";
import { cachedDestinations, cachedThemes, cachedCourseDetails } from "@shared/schema";
import { eq, and, gt, asc } from "drizzle-orm";

const BASE_URL = "https://apis.data.go.kr/B551011/KorService2";
const DEFAULT_IMAGE = "https://via.placeholder.com/400x300?text=No+Image";

const CACHE_TTL = {
  THEMES_LIST: 6 * 60 * 60 * 1000,
  THEME_DETAIL: 3 * 60 * 60 * 1000,
  DESTINATION: 24 * 60 * 60 * 1000,
};

let usesFallback = false;

interface TourApiResponse {
  response: {
    header: {
      resultCode: string;
      resultMsg: string;
    };
    body: {
      items: {
        item: any[];
      };
      numOfRows: number;
      pageNo: number;
      totalCount: number;
    };
  };
}

interface DestinationItem {
  contentId: string;
  title: string;
  thumbnail: string;
  description: string;
  area: string;
  startDate?: string;
  endDate?: string;
}

interface ThemeData {
  id: string;
  name: string;
  icon: string;
  color: string;
  destinations: DestinationItem[];
  totalCount: number;
}

async function fetchFromTourApi(
  endpoint: string,
  params: Record<string, string | number>
): Promise<any> {
  const apiKey = process.env.TOUR_API_KEY;
  if (!apiKey) {
    throw new Error("TOUR_API_KEY 환경변수가 설정되지 않았습니다.");
  }

  const queryParams = new URLSearchParams({
    MobileOS: "ETC",
    MobileApp: "SopoongBus",
    _type: "json",
    ...Object.fromEntries(
      Object.entries(params).map(([k, v]) => [k, String(v)])
    ),
  });

  const url = `${BASE_URL}/${endpoint}?serviceKey=${apiKey}&${queryParams}`;

  try {
    console.log(`TourAPI 요청 URL: ${url.substring(0, 150)}...`);
    const response = await fetch(url);
    const responseText = await response.text();

    if (!response.ok) {
      console.error(`TourAPI 응답 오류 (${response.status}):`, responseText.substring(0, 500));
      throw new Error(`TourAPI 응답 오류: ${response.status}`);
    }

    let data: TourApiResponse;
    try {
      data = JSON.parse(responseText);
    } catch (parseError) {
      console.error("JSON 파싱 오류:", responseText.substring(0, 500));
      throw new Error("TourAPI 응답 파싱 실패");
    }

    if (!data?.response?.header) {
      console.error("TourAPI 응답 구조 오류:", responseText.substring(0, 500));
      throw new Error("TourAPI 응답 구조가 올바르지 않습니다");
    }

    if (data.response.header.resultCode !== "0000") {
      throw new Error(`TourAPI 에러: ${data.response.header.resultMsg}`);
    }

    const items = data.response.body?.items?.item || [];
    return {
      items: Array.isArray(items) ? items : [items],
      totalCount: data.response.body?.totalCount || 0,
    };
  } catch (error) {
    console.error(`TourAPI 호출 실패 (${endpoint}):`, error);
    throw error;
  }
}

function transformToDestination(item: any, isFestival: boolean = false): DestinationItem {
  const destination: DestinationItem = {
    contentId: item.contentid,
    title: item.title,
    thumbnail: item.firstimage || item.firstimage2 || DEFAULT_IMAGE,
    description: truncateDescription(item.overview || item.title, 50),
    area: extractArea(item.addr1 || ""),
  };

  if (isFestival) {
    destination.startDate = formatDate(item.eventstartdate);
    destination.endDate = formatDate(item.eventenddate);
  }

  return destination;
}

function getSampleThemeData(theme: ThemeConfig): ThemeData {
  const sampleData = SAMPLE_DESTINATIONS[theme.id as keyof typeof SAMPLE_DESTINATIONS];
  if (sampleData) {
    return sampleData as ThemeData;
  }
  return {
    id: theme.id,
    name: theme.name,
    icon: theme.icon,
    color: theme.color,
    destinations: [],
    totalCount: 0,
  };
}

async function getThemeFromDb(themeId: string): Promise<ThemeData | null> {
  try {
    const now = new Date();
    const [cachedTheme] = await db.select().from(cachedThemes)
      .where(and(eq(cachedThemes.themeId, themeId), gt(cachedThemes.expiresAt, now)))
      .limit(1);

    if (!cachedTheme) return null;

    const destinations = await db.select().from(cachedDestinations)
      .where(and(eq(cachedDestinations.themeId, themeId), gt(cachedDestinations.expiresAt, now)));

    return {
      id: cachedTheme.themeId,
      name: cachedTheme.name,
      icon: cachedTheme.icon,
      color: cachedTheme.color,
      destinations: destinations.map(d => ({
        contentId: d.contentId,
        title: d.title,
        thumbnail: d.thumbnail || DEFAULT_IMAGE,
        description: d.description || "",
        area: d.area || "",
        startDate: d.startDate || undefined,
        endDate: d.endDate || undefined,
      })),
      totalCount: cachedTheme.totalCount || 0,
    };
  } catch (error) {
    console.error(`DB 캐시 조회 실패 (${themeId}):`, error);
    return null;
  }
}

async function saveThemeToDb(themeData: ThemeData, ttlMs: number): Promise<void> {
  try {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + ttlMs);

    await db.insert(cachedThemes).values({
      themeId: themeData.id,
      name: themeData.name,
      icon: themeData.icon,
      color: themeData.color,
      totalCount: themeData.totalCount,
      cachedAt: now,
      expiresAt,
    }).onConflictDoUpdate({
      target: cachedThemes.themeId,
      set: {
        name: themeData.name,
        icon: themeData.icon,
        color: themeData.color,
        totalCount: themeData.totalCount,
        cachedAt: now,
        expiresAt,
      },
    });

    await db.delete(cachedDestinations).where(eq(cachedDestinations.themeId, themeData.id));

    if (themeData.destinations.length > 0) {
      await db.insert(cachedDestinations).values(
        themeData.destinations.map(d => ({
          id: `${themeData.id}:${d.contentId}`,
          themeId: themeData.id,
          contentId: d.contentId,
          title: d.title,
          thumbnail: d.thumbnail,
          description: d.description,
          area: d.area,
          startDate: d.startDate || null,
          endDate: d.endDate || null,
          cachedAt: now,
          expiresAt,
        }))
      );
    }
  } catch (error) {
    console.error(`DB 캐시 저장 실패 (${themeData.id}):`, error);
  }
}

async function fetchThemeDestinations(theme: ThemeConfig): Promise<ThemeData> {
  const dbCached = await getThemeFromDb(theme.id);
  if (dbCached) {
    console.log(`DB 캐시 HIT: ${theme.id}`);
    return dbCached;
  }

  console.log(`DB 캐시 MISS: ${theme.id}, TourAPI 호출 중...`);

  let items: any[] = [];
  let totalCount = 0;

  try {
    if (theme.id === "festival") {
      const today = new Date();
      const eventStartDate = today.toISOString().slice(0, 10).replace(/-/g, "");

      const result = await fetchFromTourApi("searchFestival2", {
        numOfRows: 30,
        pageNo: 1,
        eventStartDate,
        arrange: "R",
      });
      items = result.items;
      totalCount = result.totalCount;
    } else if (theme.keywords && theme.keywords.length > 0) {
      const contentTypeId = theme.contentTypeIds[0];
      const allItems: any[] = [];
      const seenIds = new Set<string>();

      for (const keyword of theme.keywords.slice(0, 3)) {
        try {
          const keywordResult = await fetchFromTourApi("searchKeyword2", {
            numOfRows: 10,
            pageNo: 1,
            keyword,
            contentTypeId,
            arrange: "R",
          });

          for (const item of keywordResult.items) {
            if (!seenIds.has(item.contentid)) {
              seenIds.add(item.contentid);
              allItems.push(item);
            }
          }
          totalCount = Math.max(totalCount, keywordResult.totalCount);
        } catch (err) {
          console.log(`키워드 '${keyword}' 검색 실패:`, err);
        }
      }

      items = allItems.slice(0, 30);
    } else {
      const contentTypeId = theme.contentTypeIds[0];
      const params: Record<string, string | number> = {
        numOfRows: 30,
        pageNo: 1,
        contentTypeId,
        arrange: "R",
      };

      if (theme.areaCode && theme.areaCode.length > 0) {
        params.areaCode = theme.areaCode[0];
      }

      const result = await fetchFromTourApi("areaBasedList2", params);
      items = result.items;
      totalCount = result.totalCount;
    }

    const isFestival = theme.id === "festival";
    const destinations = items.map((item) =>
      transformToDestination(item, isFestival)
    );

    const themeData: ThemeData = {
      id: theme.id,
      name: theme.name,
      icon: theme.icon,
      color: theme.color,
      destinations,
      totalCount,
    };

    await saveThemeToDb(themeData, CACHE_TTL.THEME_DETAIL);
    usesFallback = false;
    return themeData;
  } catch (error) {
    console.error(`테마 ${theme.id} 데이터 조회 실패, 샘플 데이터 사용:`, error);
    usesFallback = true;
    const fallbackData = getSampleThemeData(theme);
    await saveThemeToDb(fallbackData, CACHE_TTL.THEME_DETAIL / 6);
    return fallbackData;
  }
}

async function fetchRecommendedCourses(): Promise<DestinationItem[]> {
  const themeId = "recommended";
  const dbCached = await getThemeFromDb(themeId);
  if (dbCached && dbCached.destinations.length > 0) {
    console.log("DB 캐시 HIT: 추천 코스");
    return dbCached.destinations;
  }

  console.log("DB 캐시 MISS: 추천 코스, TourAPI 호출 중...");

  try {
    const result = await fetchFromTourApi("areaBasedList2", {
      numOfRows: 30,
      pageNo: 1,
      contentTypeId: 25,
      arrange: "R",
    });

    const destinations = result.items.map((item: any) =>
      transformToDestination(item)
    );

    const themeData: ThemeData = {
      id: themeId,
      name: "추천 코스",
      icon: "compass",
      color: "#4A90E2",
      destinations,
      totalCount: result.totalCount,
    };

    await saveThemeToDb(themeData, CACHE_TTL.THEMES_LIST);
    return destinations;
  } catch (error) {
    console.error("추천 코스 조회 실패:", error);
    return [];
  }
}

export async function getAllThemes(): Promise<{
  themes: ThemeData[];
  featured: DestinationItem[];
  recommended: DestinationItem[];
  cachedAt: string;
  expiresAt: string;
  isFallback: boolean;
}> {
  usesFallback = false;

  const [themes, recommended] = await Promise.all([
    Promise.all(THEMES.map((theme) => fetchThemeDestinations(theme))),
    fetchRecommendedCourses(),
  ]);

  const allDestinations = themes.flatMap((t) =>
    t.destinations.map((d) => ({ ...d, themeId: t.id }))
  );
  const shuffled = allDestinations.sort(() => Math.random() - 0.5);
  const featured = shuffled.slice(0, 3);

  const now = new Date();
  const ttl = usesFallback ? CACHE_TTL.THEMES_LIST / 6 : CACHE_TTL.THEMES_LIST;
  const expiresAt = new Date(now.getTime() + ttl);

  return {
    themes,
    featured,
    recommended,
    cachedAt: now.toISOString(),
    expiresAt: expiresAt.toISOString(),
    isFallback: usesFallback,
  };
}

export async function getRecommendedCourses(): Promise<DestinationItem[]> {
  return fetchRecommendedCourses();
}

export async function getThemeDestinations(themeId: string): Promise<ThemeData | null> {
  const theme = getThemeById(themeId);
  if (!theme) return null;

  return fetchThemeDestinations(theme);
}

export interface SubCourseItem {
  subnum: number;
  subcontentId: string;
  subname: string;
  subdetailoverview: string;
  subdetailimg: string;
}

export async function getCourseSubDetails(contentId: string): Promise<SubCourseItem[]> {
  try {
    const now = new Date();
    const cached = await db.select().from(cachedCourseDetails)
      .where(and(eq(cachedCourseDetails.contentId, contentId), gt(cachedCourseDetails.expiresAt, now)))
      .orderBy(asc(cachedCourseDetails.subnum));

    if (cached.length > 0) {
      console.log(`세부 코스 DB 캐시 HIT: ${contentId}`);
      return cached.map(c => ({
        subnum: c.subnum,
        subcontentId: c.subcontentId || "",
        subname: c.subname,
        subdetailoverview: c.subdetailoverview || "",
        subdetailimg: c.subdetailimg || "",
      }));
    }

    console.log(`세부 코스 DB 캐시 MISS: ${contentId}, TourAPI 호출 중...`);

    const result = await fetchFromTourApi("detailInfo2", {
      contentId,
      contentTypeId: 25,
    });

    if (!result.items || result.items.length === 0) return [];

    const expiresAt = new Date(now.getTime() + CACHE_TTL.DESTINATION);
    const subCourses: SubCourseItem[] = result.items.map((item: any) => ({
      subnum: parseInt(item.subnum) || 0,
      subcontentId: item.subcontentid || "",
      subname: item.subname || "",
      subdetailoverview: item.subdetailoverview || "",
      subdetailimg: item.subdetailimg || "",
    }));

    await db.delete(cachedCourseDetails).where(eq(cachedCourseDetails.contentId, contentId));

    if (subCourses.length > 0) {
      await db.insert(cachedCourseDetails).values(
        subCourses.map(sc => ({
          id: `${contentId}:${sc.subnum}`,
          contentId,
          subnum: sc.subnum,
          subcontentId: sc.subcontentId || null,
          subname: sc.subname,
          subdetailoverview: sc.subdetailoverview || null,
          subdetailimg: sc.subdetailimg || null,
          cachedAt: now,
          expiresAt,
        }))
      );
    }

    return subCourses;
  } catch (error) {
    console.error(`세부 코스 조회 실패 (${contentId}):`, error);
    return [];
  }
}

export async function getDestinationDetail(contentId: string): Promise<any | null> {
  if (contentId.startsWith("sample_")) {
    const sampleDetail = SAMPLE_DESTINATION_DETAILS[contentId];
    return sampleDetail || null;
  }

  try {
    const result = await fetchFromTourApi("detailCommon2", {
      contentId,
    });

    if (result.items.length === 0) return null;

    const item = result.items[0];
    const subCourses = await getCourseSubDetails(contentId);

    return {
      contentId: item.contentid,
      title: item.title,
      thumbnail: item.firstimage || item.firstimage2 || DEFAULT_IMAGE,
      description: item.overview || "",
      address: item.addr1 || "",
      addressDetail: item.addr2 || "",
      area: extractArea(item.addr1 || ""),
      latitude: item.mapy,
      longitude: item.mapx,
      phone: item.tel || "",
      homepage: item.homepage || "",
      subCourses,
    };
  } catch (error) {
    console.error(`여행지 상세 조회 실패 (${contentId}):`, error);
    return null;
  }
}
