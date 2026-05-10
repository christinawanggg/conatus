import * as Location from "expo-location";

export interface LocationResult {
  display: string;
  lat: number;
  lng: number;
}

export async function getLocation(): Promise<LocationResult | null> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") return null;

    const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    const [place] = await Location.reverseGeocodeAsync({ latitude: coords.latitude, longitude: coords.longitude });

    const city = place.city ?? place.subregion ?? "";
    const isUSA = place.isoCountryCode === "US";
    const region = isUSA ? (place.region ?? "") : (place.country ?? "");
    const display = [city, region].filter(Boolean).join(", ");

    return display ? { display, lat: coords.latitude, lng: coords.longitude } : null;
  } catch {
    return null;
  }
}
