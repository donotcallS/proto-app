import AsyncStorage from "@react-native-async-storage/async-storage";
import { User, Trip, Booking } from "@/types";

const KEYS = {
  USER: "sopoong_user",
  TRIPS: "sopoong_trips",
  BOOKINGS: "sopoong_bookings",
};

const generateId = () => Math.random().toString(36).substring(2, 15);

export const userStorage = {
  async get(): Promise<User | null> {
    const data = await AsyncStorage.getItem(KEYS.USER);
    return data ? JSON.parse(data) : null;
  },

  async set(user: User): Promise<void> {
    await AsyncStorage.setItem(KEYS.USER, JSON.stringify(user));
  },

  async clear(): Promise<void> {
    await AsyncStorage.removeItem(KEYS.USER);
  },

  async createUser(name: string, isDriver: boolean): Promise<User> {
    const user: User = {
      id: generateId(),
      username: name.toLowerCase().replace(/\s/g, "_"),
      name,
      isDriver,
      createdAt: new Date().toISOString(),
    };
    await this.set(user);
    return user;
  },

  async updateDriverStatus(isDriver: boolean): Promise<User | null> {
    const user = await this.get();
    if (user) {
      user.isDriver = isDriver;
      await this.set(user);
    }
    return user;
  },
};

export const tripStorage = {
  async getAll(): Promise<Trip[]> {
    const data = await AsyncStorage.getItem(KEYS.TRIPS);
    return data ? JSON.parse(data) : [];
  },

  async getById(id: string): Promise<Trip | null> {
    const trips = await this.getAll();
    return trips.find((t) => t.id === id) || null;
  },

  async create(
    input: Omit<Trip, "id" | "createdAt" | "currentPassengers" | "status">
  ): Promise<Trip> {
    const trips = await this.getAll();
    const trip: Trip = {
      ...input,
      id: generateId(),
      currentPassengers: 0,
      status: "pending",
      createdAt: new Date().toISOString(),
    };
    trips.unshift(trip);
    await AsyncStorage.setItem(KEYS.TRIPS, JSON.stringify(trips));
    return trip;
  },

  async update(id: string, updates: Partial<Trip>): Promise<Trip | null> {
    const trips = await this.getAll();
    const index = trips.findIndex((t) => t.id === id);
    if (index === -1) return null;

    trips[index] = { ...trips[index], ...updates };
    await AsyncStorage.setItem(KEYS.TRIPS, JSON.stringify(trips));
    return trips[index];
  },

  async delete(id: string): Promise<void> {
    const trips = await this.getAll();
    const filtered = trips.filter((t) => t.id !== id);
    await AsyncStorage.setItem(KEYS.TRIPS, JSON.stringify(filtered));
  },

  async getByDriver(driverId: string): Promise<Trip[]> {
    const trips = await this.getAll();
    return trips.filter((t) => t.driverId === driverId);
  },

  async getAvailable(): Promise<Trip[]> {
    const trips = await this.getAll();
    const now = new Date();
    return trips.filter(
      (t) =>
        t.status !== "cancelled" &&
        t.status !== "completed" &&
        new Date(t.departureDate) > now &&
        t.currentPassengers < t.maxPassengers
    );
  },
};

export const bookingStorage = {
  async getAll(): Promise<Booking[]> {
    const data = await AsyncStorage.getItem(KEYS.BOOKINGS);
    return data ? JSON.parse(data) : [];
  },

  async getById(id: string): Promise<Booking | null> {
    const bookings = await this.getAll();
    return bookings.find((b) => b.id === id) || null;
  },

  async getByUser(userId: string): Promise<Booking[]> {
    const bookings = await this.getAll();
    const trips = await tripStorage.getAll();

    return bookings
      .filter((b) => b.userId === userId)
      .map((b) => ({
        ...b,
        trip: trips.find((t) => t.id === b.tripId),
      }));
  },

  async create(
    input: Omit<Booking, "id" | "createdAt" | "status">
  ): Promise<Booking> {
    const bookings = await this.getAll();
    const booking: Booking = {
      ...input,
      id: generateId(),
      status: "pending",
      createdAt: new Date().toISOString(),
    };
    bookings.unshift(booking);
    await AsyncStorage.setItem(KEYS.BOOKINGS, JSON.stringify(bookings));

    const trip = await tripStorage.getById(input.tripId);
    if (trip) {
      const newPassengers = trip.currentPassengers + input.seats;
      const updates: Partial<Trip> = { currentPassengers: newPassengers };

      if (newPassengers >= trip.minPassengers) {
        updates.status = "confirmed";
      }

      await tripStorage.update(trip.id, updates);
    }

    return booking;
  },

  async cancel(id: string): Promise<Booking | null> {
    const bookings = await this.getAll();
    const index = bookings.findIndex((b) => b.id === id);
    if (index === -1) return null;

    const booking = bookings[index];
    bookings[index] = { ...booking, status: "cancelled" };
    await AsyncStorage.setItem(KEYS.BOOKINGS, JSON.stringify(bookings));

    const trip = await tripStorage.getById(booking.tripId);
    if (trip) {
      await tripStorage.update(trip.id, {
        currentPassengers: Math.max(0, trip.currentPassengers - booking.seats),
      });
    }

    return bookings[index];
  },

  async getByTrip(tripId: string): Promise<Booking[]> {
    const bookings = await this.getAll();
    return bookings.filter((b) => b.tripId === tripId && b.status !== "cancelled");
  },
};

export const initializeSampleData = async () => {
  const trips = await tripStorage.getAll();
  if (trips.length > 0) return;

  const sampleTrips: Omit<Trip, "id" | "createdAt" | "currentPassengers" | "status">[] = [
    {
      driverId: "driver1",
      driverName: "김운전",
      departure: "서울 강서구",
      destination: "강릉 경포대",
      departureDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      pricePerPerson: 35000,
      minPassengers: 8,
      maxPassengers: 20,
      description: "동해안 당일치기 여행. 경포대 해변과 주문진 시장을 방문합니다.",
    },
    {
      driverId: "driver2",
      driverName: "박기사",
      departure: "서울 은평구",
      destination: "부산 해운대",
      departureDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
      //returnDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(),
      pricePerPerson: 55000,
      minPassengers: 10,
      maxPassengers: 25,
      description: "1박 2일 부산 여행. 해운대와 광안리를 둘러봅니다.",
    },
    {
      driverId: "driver1",
      driverName: "김운전",
      departure: "서울 마포구",
      destination: "전주 한옥마을",
      departureDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
      pricePerPerson: 28000,
      minPassengers: 6,
      maxPassengers: 18,
      description: "전주 한옥마을 당일치기. 비빔밥과 한옥 거리 탐방.",
    },
    {
      driverId: "driver3",
      driverName: "이안전",
      departure: "서울 송파구",
      destination: "속초 설악산",
      departureDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
      pricePerPerson: 40000,
      minPassengers: 8,
      maxPassengers: 22,
      description: "설악산 단풍 구경. 권금성 케이블카 탑승 포함.",
    },
  ];

  for (const trip of sampleTrips) {
    await tripStorage.create(trip);
  }
};
