import 'package:flutter/foundation.dart';
import 'package:geolocator/geolocator.dart';

class LocationService {
  LocationService();

  /// True if the user already granted at least coarse location.
  Future<bool> isGranted() async {
    final perm = await Geolocator.checkPermission();
    return perm == LocationPermission.always ||
        perm == LocationPermission.whileInUse;
  }

  /// Asks the user for permission. Returns true if granted.
  Future<bool> requestPermission() async {
    final serviceEnabled = await Geolocator.isLocationServiceEnabled();
    if (!serviceEnabled) return false;

    var perm = await Geolocator.checkPermission();
    if (perm == LocationPermission.denied) {
      perm = await Geolocator.requestPermission();
    }
    return perm == LocationPermission.always ||
        perm == LocationPermission.whileInUse;
  }

  /// Returns the current device location, or null if permission/service is off
  /// or the fetch failed.
  Future<Position?> getCurrent({
    LocationAccuracy accuracy = LocationAccuracy.low,
    Duration timeLimit = const Duration(seconds: 8),
  }) async {
    try {
      if (!await isGranted()) return null;
      return await Geolocator.getCurrentPosition(
        locationSettings: LocationSettings(
          accuracy: accuracy,
          timeLimit: timeLimit,
        ),
      );
    } catch (e) {
      debugPrint('Location fetch failed: $e');
      return null;
    }
  }

  /// Returns the {latitude, longitude, accuracy} payload shape the backend
  /// `locationSchema` expects, or null if location is unavailable.
  Future<Map<String, dynamic>?> getPayload() async {
    final pos = await getCurrent();
    if (pos == null) return null;
    return {
      'latitude': pos.latitude,
      'longitude': pos.longitude,
      'accuracy': pos.accuracy,
    };
  }
}
