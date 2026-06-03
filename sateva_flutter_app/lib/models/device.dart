class Device {
  const Device({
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

  bool get hasVpnProfile =>
      wireguardIpCidr != null && wireguardIpCidr!.isNotEmpty;

  factory Device.fromJson(Map<String, dynamic> json) => Device(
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
