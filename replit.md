# 소풍버스 (Sopoong Bus)

## Overview
소풍버스는 관광버스 기사와 소규모 여행객을 연결하는 모바일 매칭 플랫폼입니다. 기사가 직접 노선, 일정, 요금, 최소 인원을 설정하고 운행을 등록하면, 여행객이 좌석 단위로 예약할 수 있습니다.

## Tech Stack
- **Frontend**: React Native (Expo)
- **Backend**: Express.js
- **Database**: PostgreSQL (Replit 내장 Neon)
- **ORM**: Drizzle ORM
- **State Management**: React Context + TanStack Query

## Project Structure
```
client/
├── App.tsx                    # 앱 진입점
├── context/
│   └── UserContext.tsx        # 사용자 상태 관리
├── lib/
│   ├── storage.ts             # AsyncStorage 유틸리티
│   └── query-client.ts        # API 클라이언트
├── screens/
│   ├── HomeScreen.tsx         # 여행 목록 화면
│   ├── MyTripsScreen.tsx      # 내 예약 화면
│   ├── CreateTripScreen.tsx   # 운행 등록 화면 (기사용)
│   ├── ProfileScreen.tsx      # 프로필/설정 화면
│   ├── TripDetailScreen.tsx   # 여행 상세 화면
│   └── LoginScreen.tsx        # 로그인 화면
├── navigation/
│   ├── RootStackNavigator.tsx
│   ├── MainTabNavigator.tsx
│   └── [Stack Navigators]
├── components/                # 재사용 컴포넌트
├── constants/
│   └── theme.ts               # 디자인 시스템
└── types/
    └── index.ts               # TypeScript 타입 정의
```

## Key Features
1. **여행 찾기 (홈)**: 등록된 여행 목록 검색 및 조회
2. **내 여행**: 예약한 여행 관리 (예정/지난 여행)
3. **운행 등록**: 기사가 새 운행 등록 (기사 모드 활성화 필요)
4. **프로필**: 계정 설정, 기사 모드 전환

## User Roles
- **여행객**: 여행 검색 및 좌석 예약
- **버스 기사**: 운행 등록 및 관리 (프로필에서 기사 모드 활성화)

## Design Guidelines
- 색상: Primary Blue (#4A90E2), Secondary Yellow (#FFB84D)
- 스타일: 부드럽고 신뢰감 있는 디자인
- 한국어 UI

## Running the App
- Frontend: `npm run expo:dev` (포트 8081)
- Backend: `npm run server:dev` (포트 5000)

## Database Schema
```sql
-- 사용자 테이블
CREATE TABLE users (
  id VARCHAR(50) PRIMARY KEY,
  username VARCHAR(100) UNIQUE NOT NULL,
  name VARCHAR(100) NOT NULL,
  phone VARCHAR(20),
  is_driver BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 운행 테이블
CREATE TABLE trips (
  id VARCHAR(50) PRIMARY KEY,
  driver_id VARCHAR(50) REFERENCES users(id),
  driver_name VARCHAR(100) NOT NULL,
  departure VARCHAR(100) NOT NULL,
  destination VARCHAR(100) NOT NULL,
  destination_content_id VARCHAR(50),
  thumbnail TEXT,
  departure_date TIMESTAMP NOT NULL,
  min_passengers INTEGER DEFAULT 4,
  max_passengers INTEGER DEFAULT 20,
  current_passengers INTEGER DEFAULT 0,
  price_per_person INTEGER NOT NULL,
  description TEXT,
  status VARCHAR(20) DEFAULT 'recruiting',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 운행 경유지 테이블
CREATE TABLE trip_stops (
  id VARCHAR(50) PRIMARY KEY DEFAULT gen_random_uuid()::text,
  trip_id VARCHAR(50) NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  stop_order INTEGER NOT NULL,
  name VARCHAR(200) NOT NULL,
  description TEXT,
  thumbnail TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 예약 테이블
CREATE TABLE bookings (
  id VARCHAR(50) PRIMARY KEY,
  trip_id VARCHAR(50) REFERENCES trips(id),
  user_id VARCHAR(50) REFERENCES users(id),
  user_name VARCHAR(100) NOT NULL,
  seats INTEGER DEFAULT 1,
  total_price INTEGER NOT NULL,
  status VARCHAR(20) DEFAULT 'confirmed',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(trip_id, user_id)
);

-- TourAPI 캐시 테이블
CREATE TABLE cached_destinations (
  id VARCHAR(100) PRIMARY KEY,
  theme_id VARCHAR(50) NOT NULL,
  content_id VARCHAR(50) NOT NULL,
  title VARCHAR(200) NOT NULL,
  thumbnail TEXT,
  description TEXT,
  area VARCHAR(100),
  start_date VARCHAR(20),
  end_date VARCHAR(20),
  raw_data JSONB,
  cached_at TIMESTAMP DEFAULT NOW(),
  expires_at TIMESTAMP NOT NULL
);

CREATE TABLE cached_themes (
  theme_id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  icon VARCHAR(50) NOT NULL,
  color VARCHAR(20) NOT NULL,
  total_count INTEGER DEFAULT 0,
  cached_at TIMESTAMP DEFAULT NOW(),
  expires_at TIMESTAMP NOT NULL
);

CREATE TABLE cached_course_details (
  id VARCHAR(100) PRIMARY KEY,
  content_id VARCHAR(50) NOT NULL,
  subnum INTEGER NOT NULL,
  subcontent_id VARCHAR(50),
  subname VARCHAR(200) NOT NULL,
  subdetailoverview TEXT,
  subdetailimg TEXT,
  cached_at TIMESTAMP DEFAULT NOW(),
  expires_at TIMESTAMP NOT NULL
);
```

## API Endpoints
- `POST /api/users` - 사용자 생성/로그인
- `GET /api/users/:id` - 사용자 조회
- `PATCH /api/users/:id/driver` - 기사 모드 전환
- `GET /api/trips` - 운행 목록 조회
- `POST /api/trips` - 운행 등록
- `GET /api/trips/:id` - 운행 상세 조회
- `GET /api/trips/by-content/:contentId` - contentId로 운행 조회 (stops 포함)
- `GET /api/bookings/user/:userId` - 사용자 예약 목록
- `POST /api/bookings` - 예약 생성
- `PATCH /api/bookings/:id/cancel` - 예약 취소
- `GET /api/destinations/themes` - 테마별 여행지 + 추천 코스 조회
- `GET /api/destinations/recommended` - 추천 코스 조회
- `GET /api/destinations/themes/:themeId` - 테마별 상세 조회
- `GET /api/destinations/:contentId` - 여행지 상세 조회

## TourAPI DB 캐싱 전략
- TourAPI 데이터는 최초 1회 호출 후 PostgreSQL에 캐싱
- `cached_themes`: 테마 메타데이터 (TTL: 3시간)
- `cached_destinations`: 여행지 데이터 (TTL: 테마별 3시간, 추천코스 6시간)
- TTL 만료 시 자동으로 TourAPI 재호출 후 DB 갱신
- 메모리 캐시 대신 DB 캐시 사용 (서버 재시작 시에도 유지)

## Recent Changes
- 역할별 앱 화면 리뉴얼 (2026-03-21)
  - DB: users 테이블에 `role varchar(20) DEFAULT 'traveler'` 컬럼 추가
  - LoginScreen: 3가지 역할 선택 카드 (여행객/버스기사/여행크리에이터)
  - ProfileScreen: 기사 모드 토글 제거, 역할 배지 표시
  - DriverHomeScreen: 수입 현황 카드, 통계(운행수/평점/완료율), 오늘 일정
  - DriverMyTripsScreen: 모집중/확정/완료 3탭 필터, 탑승자 명단 버튼
  - DriverPassengersScreen: 탑승자 목록 + 요약 헤더 (예약수/좌석/수입)
  - DriverSettlementScreen: 완료 운행별 정산 내역 + 이번달 수입 카드
  - CreatorMyProductsScreen: DriverMyTripsScreen 재사용 (isCreator=true)
  - 역할별 탭 네비게이터: 여행객/기사/크리에이터 각 전용 탭 구성
  - RootStackNavigator: DriverPassengers 라우트 추가
  - CreateTripScreen: DateTimePicker 웹 폴백 (TextInput) 추가
  - server/index.ts: web-dist/ 빌드 감지 및 서빙 지원
- 기사 모드 추천코스 → 운행 등록 연동 (2026-03-01)
  - RootStackParamList를 client/types/navigation.ts로 분리 (순환 의존성 해소)
  - RootStackNavigator: CreateTripFromDestination 라우트 추가 (CreateTripScreen 재사용)
  - CreateTripScreen: route params로 초기값(destination, stops, description, thumbnail) 수신 지원
  - DestinationDetailScreen: 기사 모드일 때 "이 코스로 운행 등록하기" 카드 표시, 경유지 목록 미리보기 포함
  - 여행자 모드: 기존 matchingTrip 예약 카드 유지
- 운행 경유지(trip_stops) 기능 추가 (2026-03-01)
  - trip_stops 테이블 추가: 운행별 경유지를 DB에 직접 저장
  - tripSeeder: TourAPI 세부 코스를 trip_stops에 저장
  - TripDetailScreen: trip_stops 기반 세부 일정 타임라인 표시
  - CreateTripScreen: 기사가 경유지 추가/삭제 가능
  - POST /api/trips: stops 배열 지원
- 세부 코스(subcourse) 기능 추가 (2026-03-01)
  - TourAPI detailInfo2 API로 추천 코스의 세부 일정 데이터 조회
  - cached_course_details 테이블 추가 (DB 캐싱, TTL: 24시간)
  - DestinationDetailScreen: 타임라인 UI로 세부 코스 표시
  - TripDetailScreen: API 기반으로 전환, 썸네일 이미지 + 세부 일정 표시
  - tripSeeder: 시드 시 세부 코스 데이터 사전 캐싱
  - 추천 코스 카드 높이 통일
- 홈 화면 추천 코스 섹션 추가 (2026-02-28)
  - TourAPI 추천 관광코스(contentTypeId=25) 데이터 상단 배치
  - 테마별 여행 섹션은 아래로 이동
- TourAPI DB 캐싱 적용 (2026-02-28)
  - 메모리 캐시 → PostgreSQL DB 캐싱으로 전환
  - cached_destinations, cached_themes 테이블 추가
- 운행 등록 버그 수정 (2026-02-28)
  - departureDate 필드에 z.coerce.date() 적용
  - ISO string → Date 자동 변환으로 400 에러 해결
- 기사 모드 UI 개선 (2026-02-05)
  - "내 여행" → "내 운행" 탭/헤더 동적 변경
  - 필터 버튼 및 빈 상태 메시지도 모드에 따라 변경
- 검색 화면 DB 연동 (2026-02-05)
  - SearchScreen에서 tripApi.getAll()로 운행 목록 조회
- 클라이언트-서버 API 연동 완료 (2026-02-05)
- PostgreSQL 데이터베이스 적용 (2026-02-05)
- Initial MVP 구현 (2026-01-21)
