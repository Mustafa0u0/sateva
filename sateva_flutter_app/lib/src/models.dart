class MobileDevice {
  const MobileDevice({
    required this.id,
    required this.externalDeviceId,
    required this.model,
    required this.platform,
    required this.osVersion,
    this.wireguardIpCidr,
    this.locationLabel,
  });

  final String id;
  final String externalDeviceId;
  final String model;
  final String platform;
  final String osVersion;
  final String? wireguardIpCidr;
  final String? locationLabel;

  factory MobileDevice.fromJson(Map<String, dynamic> json) => MobileDevice(
    id: '${json['id'] ?? ''}',
    externalDeviceId: '${json['external_device_id'] ?? ''}',
    model: '${json['model'] ?? 'Unknown device'}',
    platform: '${json['platform'] ?? ''}',
    osVersion: '${json['os_version'] ?? ''}',
    wireguardIpCidr: json['wireguard_ip_cidr'] as String?,
    locationLabel: json['location_label'] as String?,
  );

  Map<String, dynamic> toJson() => {
    'id': id,
    'external_device_id': externalDeviceId,
    'model': model,
    'platform': platform,
    'os_version': osVersion,
    'wireguard_ip_cidr': wireguardIpCidr,
    'location_label': locationLabel,
  };
}

class MobileUser {
  const MobileUser({
    required this.id,
    required this.fullName,
    required this.phone,
    this.email,
    this.preferredLanguage = 'en',
  });

  final String id;
  final String fullName;
  final String phone;
  final String? email;
  final String preferredLanguage;

  factory MobileUser.fromJson(Map<String, dynamic> json) => MobileUser(
    id: '${json['id'] ?? ''}',
    fullName: '${json['full_name'] ?? ''}',
    phone: '${json['phone'] ?? ''}',
    email: json['email'] as String?,
    preferredLanguage: '${json['preferred_language'] ?? 'en'}',
  );

  Map<String, dynamic> toJson() => {
    'id': id,
    'full_name': fullName,
    'phone': phone,
    'email': email,
    'preferred_language': preferredLanguage,
  };
}

class MobileSession {
  const MobileSession({
    required this.accessToken,
    required this.refreshToken,
    required this.tokenType,
    required this.user,
    required this.device,
  });

  final String accessToken;
  final String refreshToken;
  final String tokenType;
  final MobileUser user;
  final MobileDevice device;

  factory MobileSession.fromJson(Map<String, dynamic> json) => MobileSession(
    accessToken: '${json['access_token'] ?? ''}',
    refreshToken: '${json['refresh_token'] ?? ''}',
    tokenType: '${json['token_type'] ?? 'Bearer'}',
    user: MobileUser.fromJson(json['user'] as Map<String, dynamic>),
    device: MobileDevice.fromJson(json['device'] as Map<String, dynamic>),
  );

  Map<String, dynamic> toJson() => {
    'access_token': accessToken,
    'refresh_token': refreshToken,
    'token_type': tokenType,
    'user': user.toJson(),
    'device': device.toJson(),
  };

  MobileSession copyWith({MobileUser? user, MobileDevice? device}) =>
      MobileSession(
        accessToken: accessToken,
        refreshToken: refreshToken,
        tokenType: tokenType,
        user: user ?? this.user,
        device: device ?? this.device,
      );
}

class PackageItem {
  const PackageItem({
    required this.id,
    required this.name,
    required this.code,
    required this.upMbps,
    required this.downMbps,
    required this.validitySeconds,
    required this.price,
    required this.currency,
    this.description,
    this.bytesQuota,
  });

  final String id;
  final String name;
  final String code;
  final String? description;
  final num upMbps;
  final num downMbps;
  final int validitySeconds;
  final int? bytesQuota;
  final num price;
  final String currency;

  factory PackageItem.fromJson(Map<String, dynamic> json) => PackageItem(
    id: '${json['id'] ?? ''}',
    name: '${json['name'] ?? ''}',
    code: '${json['code'] ?? ''}',
    description: json['description'] as String?,
    upMbps: json['up_mbps'] as num? ?? 0,
    downMbps: json['down_mbps'] as num? ?? 0,
    validitySeconds: (json['validity_seconds'] as num? ?? 0).toInt(),
    bytesQuota: (json['bytes_quota'] as num?)?.toInt(),
    price: json['price'] as num? ?? 0,
    currency: '${json['currency'] ?? 'USD'}',
  );
}

class PurchaseItem {
  const PurchaseItem({
    required this.id,
    required this.status,
    required this.amount,
    required this.currency,
    required this.packageName,
    required this.createdAt,
    this.providerOrderId,
    this.voucherCode,
    this.wireguardIpCidr,
    this.activatedAt,
  });

  final String id;
  final String status;
  final num amount;
  final String currency;
  final String packageName;
  final String createdAt;
  final String? providerOrderId;
  final String? voucherCode;
  final String? wireguardIpCidr;
  final String? activatedAt;

  factory PurchaseItem.fromJson(Map<String, dynamic> json) => PurchaseItem(
    id: '${json['id'] ?? ''}',
    status: '${json['status'] ?? ''}',
    amount: json['amount'] as num? ?? 0,
    currency: '${json['currency'] ?? 'USD'}',
    packageName: '${json['package_name'] ?? json['name'] ?? 'Package'}',
    createdAt: '${json['created_at'] ?? ''}',
    providerOrderId: json['provider_order_id'] as String?,
    voucherCode: json['voucher_code'] as String?,
    wireguardIpCidr: json['wireguard_ip_cidr'] as String?,
    activatedAt: json['activated_at'] as String?,
  );

  bool get isCaptured => status == 'captured' || status == 'activated';
  bool get isActivated => status == 'activated';
}

class UsageSession {
  const UsageSession({
    required this.plan,
    required this.clientIp,
    required this.expiresAt,
    required this.bytesUsed,
    required this.remainingTime,
    this.bytesQuota,
    this.remainingBytes,
    this.voucherCode,
  });

  final String plan;
  final String clientIp;
  final String expiresAt;
  final int bytesUsed;
  final int remainingTime;
  final int? bytesQuota;
  final int? remainingBytes;
  final String? voucherCode;

  factory UsageSession.fromJson(Map<String, dynamic> json) {
    final source = json['session'] is Map<String, dynamic>
        ? json['session'] as Map<String, dynamic>
        : json;
    return UsageSession(
      plan: '${source['plan'] ?? ''}',
      clientIp: '${source['client_ip'] ?? ''}',
      expiresAt: '${source['expires_at'] ?? ''}',
      bytesUsed: (source['bytes_used'] as num? ?? 0).toInt(),
      remainingTime: (source['remaining_time'] as num? ?? 0).toInt(),
      bytesQuota: (source['bytes_quota'] as num?)?.toInt(),
      remainingBytes: (source['remaining_bytes'] as num?)?.toInt(),
      voucherCode: source['voucher_code'] as String?,
    );
  }
}
