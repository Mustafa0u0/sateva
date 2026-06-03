import 'device.dart';
import 'user.dart';

class Session {
  const Session({
    required this.accessToken,
    required this.refreshToken,
    required this.tokenType,
    required this.user,
    required this.device,
  });

  final String accessToken;
  final String refreshToken;
  final String tokenType;
  final User user;
  final Device device;

  factory Session.fromJson(Map<String, dynamic> json) => Session(
        accessToken: '${json['access_token'] ?? ''}',
        refreshToken: '${json['refresh_token'] ?? ''}',
        tokenType: '${json['token_type'] ?? 'Bearer'}',
        user: User.fromJson(json['user'] as Map<String, dynamic>),
        device: Device.fromJson(json['device'] as Map<String, dynamic>),
      );

  Map<String, dynamic> toJson() => {
        'access_token': accessToken,
        'refresh_token': refreshToken,
        'token_type': tokenType,
        'user': user.toJson(),
        'device': device.toJson(),
      };

  Session copyWith({
    String? accessToken,
    String? refreshToken,
    User? user,
    Device? device,
  }) =>
      Session(
        accessToken: accessToken ?? this.accessToken,
        refreshToken: refreshToken ?? this.refreshToken,
        tokenType: tokenType,
        user: user ?? this.user,
        device: device ?? this.device,
      );
}
