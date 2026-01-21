# 소풍버스 (Sopoong Bus)

## Overview
소풍버스는 관광버스 기사와 소규모 여행객을 연결하는 모바일 매칭 플랫폼입니다. 기사가 직접 노선, 일정, 요금, 최소 인원을 설정하고 운행을 등록하면, 여행객이 좌석 단위로 예약할 수 있습니다.

## Tech Stack
- **Frontend**: React Native (Expo)
- **Backend**: Express.js
- **Storage**: AsyncStorage (로컬 저장소)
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

## Recent Changes
- Initial MVP 구현 (2026-01-21)
- 로그인/회원가입 화면
- 여행 목록 및 상세 화면
- 예약 기능
- 운행 등록 기능 (기사용)
- 프로필 및 설정 화면
