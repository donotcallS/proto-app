export type RootStackParamList = {
  Main: undefined;
  ProductDetail: { productId: string };
  AssignDriver: { productId: string };
  DestinationDetail: { contentId: string };
  ThemeDestinations: { themeId: string };
  CreateProductFromDestination: {
    destination: string;
    destinationContentId?: string;
    thumbnail?: string;
    description?: string;
    stops: { name: string }[];
  };
  DriverPassengers: { tripId: string; tripName: string };
  Login: undefined;
};