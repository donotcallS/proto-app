# 소풍버스 (Sopoong Bus) Design Guidelines

## 1. Brand Identity

**Purpose**: Connect tour bus drivers with small-group travelers for affordable, scheduled regional trips in Korea.

**Aesthetic Direction**: **Soft & Trustworthy** - A calm, approachable platform that feels organized and reliable. Uses soft curves, breathing room, and clear hierarchy to build trust in a booking experience. Memorable element: Friendly bus illustrations with warm personality.

**Tone**: Accessible, community-driven, efficient. Not luxury travel - practical and friendly.

## 2. Navigation Architecture

**Root Navigation**: Tab Bar (4 tabs)

**User Roles**: 
- Passengers (default): Browse and book seats
- Drivers: Create and manage trips
- Role toggle in Profile settings (drivers can register as drivers)

**Tab Structure**:
1. **홈** (Home) - Browse available trips
2. **예약** (My Trips) - Booking history and upcoming trips
3. **등록** (Create Trip) - Drivers post new routes [Driver-only, hidden for passengers]
4. **내 정보** (Profile) - Settings and account

**Auth Required**: YES - Apple Sign-In (iOS) + Google Sign-In (Android)

## 3. Screen-by-Screen Specifications

### Onboarding Flow (Stack-Only)
**1. Splash Screen**
- Full-screen illustration of friendly bus + app logo
- Auto-transitions after 2s

**2. Welcome/Intro Screens** (3 swipeable screens)
- Hero illustration + headline + subtitle per screen
- "시작하기" button on final screen
- Safe area: top/bottom insets + xl

**3. Login Screen**
- Centered layout, non-scrollable
- Logo at top
- Apple/Google sign-in buttons (rounded, stacked)
- Terms/Privacy links at bottom
- Safe area: insets + xl all sides

### Main App (Tab Navigation)

**홈 (Home Tab)**
- **Header**: Transparent, large title "여행 찾기", right: filter icon
- **Content**: Scrollable
  - Search bar (destination input)
  - Horizontal scroll: Popular destinations (cards with images)
  - Vertical list: Available trips (card design)
    - Departure → Destination
    - Date, time, seats available, price per person
    - "예약하기" button
- **Empty State**: "등록된 여행이 없어요" + illustration
- Safe area: top (headerHeight + xl), bottom (tabBarHeight + xl)

**예약 (My Trips Tab)**
- **Header**: Default, title "내 여행"
- **Content**: Scrollable list
  - Segmented control: 예정 (Upcoming) | 완료 (Past)
  - Trip cards showing:
    - Status badge (확정됨/대기중/취소됨)
    - Route, date, seats booked
    - Tap to view details
- **Empty State**: Different for upcoming vs. past
- Safe area: top xl, bottom (tabBarHeight + xl)

**예약 상세 (Trip Detail - Modal)**
- **Header**: Default with close button, title "여행 상세"
- **Content**: Scrollable
  - Trip info card (route, date, driver, bus info)
  - Booking status
  - Passenger count progress (8/12 confirmed)
  - Cancellation policy
  - Contact driver button (if confirmed)
  - Cancel booking button (red, bottom)
- Safe area: top xl, bottom (insets + xl)

**등록 (Create Trip Tab - Driver Only)**
- **Header**: Default, title "운행 등록", right: "완료" (submit)
- **Content**: Scrollable form
  - Departure location input
  - Destination input (with suggestions from travel DB)
  - Date/time picker
  - Price per person input
  - Min/max passengers
  - Bus details (seats, amenities)
  - Preview card
- **Submit**: Header "완료" button
- Safe area: top xl, bottom (tabBarHeight + xl)

**내 정보 (Profile Tab)**
- **Header**: Transparent, large title "내 정보"
- **Content**: Scrollable
  - Profile section:
    - Avatar (circular, editable)
    - Name, phone
    - [Drivers only] 기사 모드 toggle
  - Settings list:
    - 알림 설정
    - 결제 수단
    - [Drivers] 내 운행 관리
    - 문의하기
    - 로그아웃
    - 계정 삭제 (nested under 계정 관리)
- Safe area: top (headerHeight + xl), bottom (tabBarHeight + xl)

## 4. Design System

### Color Palette
```
Primary: #4A90E2 (Calm blue - trustworthy, travel-friendly)
Primary Dark: #2E5F8F
Secondary: #FFB84D (Warm yellow - friendly accent for CTAs)
Background: #F8FAFB (Soft off-white)
Surface: #FFFFFF
Border: #E1E8ED
Text Primary: #1A202C
Text Secondary: #718096
Success: #48BB78 (confirmed trips)
Warning: #F6AD55 (pending trips)
Error: #F56565 (cancelled trips)
```

### Typography
**Font**: Pretendard (Korean) / SF Pro (iOS system fallback)

**Type Scale**:
- Large Title: 34pt, Bold (screen titles)
- Title 1: 28pt, Bold (section headers)
- Title 2: 22pt, Semibold (card titles)
- Headline: 17pt, Semibold (labels)
- Body: 16pt, Regular (main content)
- Callout: 14pt, Regular (secondary text)
- Caption: 12pt, Regular (metadata)

### Touchable Feedback
- Buttons: Scale 0.95 on press + opacity 0.7
- Cards: Subtle background darken (#00000008)
- FAB (if used): Shadow - offset(0,2), opacity 0.10, radius 2

## 5. Assets to Generate

1. **icon.png** - App icon showing friendly bus front view with soft rounded corners, primary blue color
   - WHERE: Device home screen

2. **splash-icon.png** - Simplified bus icon for splash screen
   - WHERE: App launch screen

3. **onboarding-1.png** - Illustration: Bus with happy passengers looking out windows
   - WHERE: Onboarding screen 1

4. **onboarding-2.png** - Illustration: Phone showing route map with location pins
   - WHERE: Onboarding screen 2

5. **onboarding-3.png** - Illustration: Group of diverse people waving, holding tickets
   - WHERE: Onboarding screen 3

6. **empty-trips.png** - Soft illustration: Empty calendar with small bus icon
   - WHERE: Home screen when no trips available

7. **empty-bookings.png** - Soft illustration: Suitcase with question mark, pastel colors
   - WHERE: My Trips screen when no bookings

8. **avatar-default.png** - Friendly circular avatar placeholder (gender-neutral, blue tone)
   - WHERE: Profile screen default avatar

9. **hero-destinations.png** - Wide scenic illustration showing Korean landmark (soft style)
   - WHERE: Optional home screen header decoration

All illustrations should use soft, rounded shapes with the primary color palette (blues and warm yellows), minimal detail, friendly and approachable style.