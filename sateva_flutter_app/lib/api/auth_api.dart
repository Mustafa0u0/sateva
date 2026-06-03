import '../constants.dart';
import '../models/device.dart';
import '../models/session.dart';
import '../models/user.dart';
import 'api_client.dart';

class AuthApi {
  AuthApi(this._client);

  final ApiClient _client;

  Future<void> register(Map<String, dynamic> payload) => _client.request<void>(
        ApiPaths.register,
        method: 'POST',
        body: payload,
        decode: (_) {},
      );

  Future<Session> login(Map<String, dynamic> payload) => _client.request<Session>(
        ApiPaths.login,
        method: 'POST',
        body: payload,
        decode: (data) => Session.fromJson(data as Map<String, dynamic>),
      );

  Future<(User, Device)> me() => _client.request<(User, Device)>(
        ApiPaths.me,
        authenticated: true,
        decode: (data) {
          final map = data as Map<String, dynamic>;
          return (
            User.fromJson(map['user'] as Map<String, dynamic>),
            Device.fromJson(map['device'] as Map<String, dynamic>),
          );
        },
      );

  Future<User> updateProfile(Map<String, dynamic> payload) =>
      _client.request<User>(
        ApiPaths.profile,
        method: 'PATCH',
        body: payload,
        authenticated: true,
        decode: (data) => User.fromJson(
          (data as Map<String, dynamic>)['user'] as Map<String, dynamic>,
        ),
      );
}
