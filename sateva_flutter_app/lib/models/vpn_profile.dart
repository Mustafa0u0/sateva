class VpnProfile {
  const VpnProfile({
    required this.id,
    required this.ipCidr,
    required this.configContent,
    this.hotspotPeerId,
    this.wireguardDeeplink,
  });

  final String id;
  final String ipCidr;
  final String configContent;
  final String? hotspotPeerId;
  final String? wireguardDeeplink;

  factory VpnProfile.fromJson(Map<String, dynamic> json) => VpnProfile(
        id: '${json['id'] ?? ''}',
        ipCidr: '${json['ip_cidr'] ?? ''}',
        configContent: '${json['config_content'] ?? ''}',
        hotspotPeerId: json['hotspot_peer_id']?.toString(),
        wireguardDeeplink: json['wireguard_deeplink'] as String?,
      );
}
