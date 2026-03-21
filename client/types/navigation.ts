export type RootStackParamList = {
  Main: undefined;
  TripDetail: { tripId: string };
  DestinationDetail: { contentId: string };
  ThemeDestinations: { themeId: string };
  CreateTripFromDestination: {
    destination: string;
    destinationContentId?: string;
    thumbnail?: string;
    description?: string;
    stops: { name: string }[];
  };
  DriverPassengers: { tripId: string; tripName: string };
  Login: undefined;
};
