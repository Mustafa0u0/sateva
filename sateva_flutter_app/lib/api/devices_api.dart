import '../constants.dart';
import 'api_client.dart';

class DevicesApi {
  DevicesApi(this._client);

  final ApiClient _client;

  Future<void> updateLocation(Map<String, dynamic> payload) =>
      _client.request<void>(
        ApiPaths.deviceLocation,
        method: 'POST',
        body: payload,
        authenticated: true,
        decode: (_) {},
      );

  Future<void> updatePhoto(String base64Photo) => _client.request<void>(
        ApiPaths.devicePhoto,
        method: 'POST',
        body: {'photo': base64Photo},
        authenticated: true,
        decode: (_) {},
      );
}
