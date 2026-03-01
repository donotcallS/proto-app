import { db } from "../db";
import { users, trips, tripStops } from "@shared/schema";
import { eq } from "drizzle-orm";
import { getRecommendedCourses, getCourseSubDetails } from "./tourApiService";

const SYSTEM_DRIVER_ID = "sopoong-bus-system-driver";
const SYSTEM_DRIVER_USERNAME = "소풍버스공식";
const SYSTEM_DRIVER_NAME = "소풍버스";

const DEPARTURE_LOCATIONS = [
  "서울역",
  "강남역",
  "잠실역",
  "홍대입구역",
  "영등포역",
  "수원역",
  "인천역",
  "부천역",
  "성남역",
  "용산역",
];

const PRICE_RANGE = { min: 25000, max: 55000 };

function getRandomPrice(): number {
  const base = Math.floor(Math.random() * (PRICE_RANGE.max - PRICE_RANGE.min) + PRICE_RANGE.min);
  return Math.round(base / 1000) * 1000;
}

function getRandomDeparture(): string {
  return DEPARTURE_LOCATIONS[Math.floor(Math.random() * DEPARTURE_LOCATIONS.length)];
}

function getFutureDates(count: number): Date[] {
  const dates: Date[] = [];
  const now = new Date();
  for (let i = 0; i < count; i++) {
    const daysAhead = 3 + Math.floor(Math.random() * 25);
    const date = new Date(now);
    date.setDate(date.getDate() + daysAhead);
    date.setHours(7 + Math.floor(Math.random() * 4), 0, 0, 0);
    dates.push(date);
  }
  return dates;
}

async function ensureSystemDriver(): Promise<string> {
  const [existing] = await db.select().from(users)
    .where(eq(users.id, SYSTEM_DRIVER_ID))
    .limit(1);

  if (existing) return existing.id;

  await db.insert(users).values({
    id: SYSTEM_DRIVER_ID,
    username: SYSTEM_DRIVER_USERNAME,
    name: SYSTEM_DRIVER_NAME,
    isDriver: true,
  });

  return SYSTEM_DRIVER_ID;
}

export async function seedTripsFromRecommended(): Promise<void> {
  try {
    const existingTrips = await db.select({ id: trips.id })
      .from(trips)
      .where(eq(trips.driverId, SYSTEM_DRIVER_ID));

    const hasStops = existingTrips.length > 0
      ? await db.select({ id: tripStops.id })
          .from(tripStops)
          .where(eq(tripStops.tripId, existingTrips[0].id))
          .limit(1)
      : [];

    if (existingTrips.length > 0 && hasStops.length > 0) {
      console.log("추천 코스 기반 운행(경유지 포함)이 이미 등록되어 있습니다.");
      return;
    }

    if (existingTrips.length > 0 && hasStops.length === 0) {
      console.log("기존 시드 운행에 경유지 없음, 재생성 중...");
      await db.delete(trips).where(eq(trips.driverId, SYSTEM_DRIVER_ID));
    }

    const recommended = await getRecommendedCourses();
    if (recommended.length === 0) {
      console.log("추천 코스 데이터가 없어 운행 시드를 건너뜁니다.");
      return;
    }

    const driverId = await ensureSystemDriver();
    const dates = getFutureDates(recommended.length);

    for (let index = 0; index < recommended.length; index++) {
      const course = recommended[index];

      const [trip] = await db.insert(trips).values({
        driverId,
        driverName: SYSTEM_DRIVER_NAME,
        departure: getRandomDeparture(),
        destination: course.title,
        destinationContentId: course.contentId,
        thumbnail: course.thumbnail,
        departureDate: dates[index],
        minPassengers: 4 + Math.floor(Math.random() * 4),
        maxPassengers: 15 + Math.floor(Math.random() * 10),
        pricePerPerson: getRandomPrice(),
        description: course.description || `${course.title} 추천 관광 코스입니다. 편안하고 즐거운 여행을 함께해요!`,
        status: "recruiting" as const,
      }).returning();

      try {
        const subDetails = await getCourseSubDetails(course.contentId);
        if (subDetails.length > 0) {
          await db.insert(tripStops).values(
            subDetails.map(sd => ({
              tripId: trip.id,
              stopOrder: sd.subnum,
              name: sd.subname,
              description: sd.subdetailoverview || null,
              thumbnail: sd.subdetailimg || null,
            }))
          );
        }
      } catch (err) {
        console.log(`세부 코스 경유지 저장 실패 (${course.contentId}):`, err);
      }
    }

    console.log(`추천 코스 기반 운행 ${recommended.length}건 등록 완료 (경유지 포함)`);
  } catch (error) {
    console.error("추천 코스 기반 운행 시드 실패:", error);
  }
}
