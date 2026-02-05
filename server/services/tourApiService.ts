import {
  THEMES,
  ThemeConfig,
  getThemeById,
  truncateDescription,
  extractArea,
  formatDate,
} from "../utils/themeClassifier";
import { cache, CACHE_TTL } from "../cache/memoryCache";
import { SAMPLE_DESTINATIONS, SAMPLE_DESTINATION_DETAILS } from "../data/sampleDestinations";

const BASE_URL = "https://apis.data.go.kr/B551011/KorService2";
const DEFAULT_IMAGE = "https://via.placeholder.com/400x300?text=No+Image";

// API 오류 시 샘플 데이터 사용 여부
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

  // 다른 파라미터들만 URLSearchParams로 처리
  const queryParams = new URLSearchParams({
    MobileOS: "ETC",
    MobileApp: "SopoongBus",
    _type: "json",
    ...Object.fromEntries(
      Object.entries(params).map(([k, v]) => [k, String(v)])
    ),
  });

  // 공공데이터포털 API 키가 이미 인코딩된 상태이므로 추가 인코딩하지 않음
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

async function fetchThemeDestinations(theme: ThemeConfig): Promise<ThemeData> {
  const cacheKey = `theme:${theme.id}`;
  const cached = cache.get<ThemeData>(cacheKey);
  if (cached) {
    console.log(`캐시 HIT: ${cacheKey}`);
    return cached;
  }

  console.log(`캐시 MISS: ${cacheKey}, TourAPI 호출 중...`);

  let items: any[] = [];
  let totalCount = 0;

  try {
    if (theme.id === "festival") {
      // 축제: searchFestival2 사용
      const today = new Date();
      const eventStartDate = today.toISOString().slice(0, 10).replace(/-/g, "");
      
      const result = await fetchFromTourApi("searchFestival2", {
        numOfRows: 10,
        pageNo: 1,
        eventStartDate,
        arrange: "A",
      });
      items = result.items;
      totalCount = result.totalCount;
    } else if (theme.keywords && theme.keywords.length > 0) {
      // 키워드가 있는 테마: 키워드별로 검색하여 다양한 결과 확보
      const contentTypeId = theme.contentTypeIds[0];
      const allItems: any[] = [];
      const seenIds = new Set<string>();
      
      for (const keyword of theme.keywords.slice(0, 3)) {
        try {
          const keywordResult = await fetchFromTourApi("searchKeyword2", {
            numOfRows: 5,
            pageNo: 1,
            keyword,
            contentTypeId,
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
      
      items = allItems.slice(0, 10);
    } else {
      // 키워드 없는 테마: 지역기반 검색
      const contentTypeId = theme.contentTypeIds[0];
      const params: Record<string, string | number> = {
        numOfRows: 10,
        pageNo: 1,
        contentTypeId,
        arrange: "P",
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

    cache.set(cacheKey, themeData, CACHE_TTL.THEME_DETAIL);
    usesFallback = false;
    return themeData;
  } catch (error) {
    console.error(`테마 ${theme.id} 데이터 조회 실패, 샘플 데이터 사용:`, error);
    usesFallback = true;
    const fallbackData = getSampleThemeData(theme);
    cache.set(cacheKey, fallbackData, CACHE_TTL.THEME_DETAIL / 6); // 짧은 TTL로 API 복구 시 재시도
    return fallbackData;
  }
}

export async function getAllThemes(): Promise<{
  themes: ThemeData[];
  featured: DestinationItem[];
  cachedAt: string;
  expiresAt: string;
  isFallback: boolean;
}> {
  const cacheKey = "themes:all";
  const cached = cache.get<{
    themes: ThemeData[];
    featured: DestinationItem[];
    cachedAt: string;
    expiresAt: string;
    isFallback: boolean;
  }>(cacheKey);

  if (cached) {
    console.log("전체 테마 캐시 HIT");
    return cached;
  }

  console.log("전체 테마 캐시 MISS, TourAPI 호출 중...");

  usesFallback = false;
  const themePromises = THEMES.map((theme) => fetchThemeDestinations(theme));
  const themes = await Promise.all(themePromises);

  const allDestinations = themes.flatMap((t) =>
    t.destinations.map((d) => ({ ...d, themeId: t.id }))
  );
  const shuffled = allDestinations.sort(() => Math.random() - 0.5);
  const featured = shuffled.slice(0, 3);

  const now = new Date();
  const ttl = usesFallback ? CACHE_TTL.THEMES_LIST / 6 : CACHE_TTL.THEMES_LIST;
  const expiresAt = new Date(now.getTime() + ttl);

  const result = {
    themes,
    featured,
    cachedAt: now.toISOString(),
    expiresAt: expiresAt.toISOString(),
    isFallback: usesFallback,
  };

  cache.set(cacheKey, result, ttl);
  return result;
}

export async function getThemeDestinations(themeId: string): Promise<ThemeData | null> {
  const theme = getThemeById(themeId);
  if (!theme) return null;

  return fetchThemeDestinations(theme);
}

export async function getDestinationDetail(contentId: string): Promise<any | null> {
  const cacheKey = `destination:${contentId}`;
  const cached = cache.get<any>(cacheKey);
  if (cached) return cached;

  // 샘플 데이터인 경우 바로 반환
  if (contentId.startsWith("sample_")) {
    const sampleDetail = SAMPLE_DESTINATION_DETAILS[contentId];
    if (sampleDetail) {
      cache.set(cacheKey, sampleDetail, CACHE_TTL.DESTINATION);
      return sampleDetail;
    }
    return null;
  }

  try {
    const result = await fetchFromTourApi("detailCommon2", {
      contentId,
      defaultYN: "Y",
      overviewYN: "Y",
      addrinfoYN: "Y",
      mapinfoYN: "Y",
    });

    if (result.items.length === 0) return null;

    const item = result.items[0];
    const detail = {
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
    };

    cache.set(cacheKey, detail, CACHE_TTL.DESTINATION);
    return detail;
  } catch (error) {
    console.error(`여행지 상세 조회 실패 (${contentId}):`, error);
    return null;
  }
}
