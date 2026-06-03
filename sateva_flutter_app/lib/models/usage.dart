class Usage {
  const Usage({
    required this.plan,
    required this.clientIp,
    required this.expiresAt,
    required this.bytesUsed,
    required this.remainingSeconds,
    this.bytesQuota,
    this.remainingBytes,
    this.voucherCode,
  });

  final String plan;
  final String clientIp;
  final String expiresAt;
  final int bytesUsed;
  final int remainingSeconds;
  final int? bytesQuota;
  final int? remainingBytes;
  final String? voucherCode;

  DateTime? get expiresAtDateTime =>
      expiresAt.isEmpty ? null : DateTime.tryParse(expiresAt);

  double? get bytesFraction {
    final quota = bytesQuota;
    if (quota == null || quota == 0) return null;
    return (bytesUsed / quota).clamp(0.0, 1.0);
  }

  factory Usage.fromJson(Map<String, dynamic> json) {
    final source = json['session'] is Map<String, dynamic>
        ? json['session'] as Map<String, dynamic>
        : json;
    return Usage(
      plan: '${source['plan'] ?? ''}',
      clientIp: '${source['client_ip'] ?? ''}',
      expiresAt: '${source['expires_at'] ?? ''}',
      bytesUsed: (source['bytes_used'] as num? ?? 0).toInt(),
      remainingSeconds: (source['remaining_time'] as num? ?? 0).toInt(),
      bytesQuota: (source['bytes_quota'] as num?)?.toInt(),
      remainingBytes: (source['remaining_bytes'] as num?)?.toInt(),
      voucherCode: source['voucher_code'] as String?,
    );
  }
}
