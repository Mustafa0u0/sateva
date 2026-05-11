import * as Location from 'expo-location';

export type ResolvedLocation = {
  latitude?: number;
  longitude?: number;
  accuracy?: number | null;
  city?: string | null;
  region?: string | null;
  country?: string | null;
  label?: string | null;
};

const joinLocationParts = (parts: Array<string | null | undefined>) =>
  parts
    .filter((part): part is string => Boolean(part && part.trim()))
    .join(', ');

export const formatLocationLabel = (location?: Partial<ResolvedLocation> | null) => {
  if (!location) {
    return null;
  }

  return (
    location.label ||
    joinLocationParts([location.city, location.region, location.country]) ||
    location.country ||
    null
  );
};

export const captureResolvedLocation = async (): Promise<ResolvedLocation | null> => {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (permission.status !== 'granted') {
    return null;
  }

  const current = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced
  });

  let city = null;
  let region = null;
  let country = null;

  try {
    const [place] = await Location.reverseGeocodeAsync({
      latitude: current.coords.latitude,
      longitude: current.coords.longitude
    });

    city = place?.city || place?.subregion || place?.district || null;
    region = place?.region || null;
    country = place?.country || null;
  } catch (error) {
    city = null;
    region = null;
    country = null;
  }

  return {
    latitude: current.coords.latitude,
    longitude: current.coords.longitude,
    accuracy: current.coords.accuracy ?? undefined,
    city,
    region,
    country,
    label: joinLocationParts([city, region, country]) || country || null
  };
};
