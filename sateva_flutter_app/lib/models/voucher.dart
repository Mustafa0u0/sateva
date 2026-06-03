class Voucher {
  const Voucher({
    required this.code,
    required this.status,
    this.expiresAt,
  });

  final String code;
  final String status;
  final String? expiresAt;

  bool get isActive => status == 'active';
  bool get isReady => status == 'ready';
  bool get isDisabled => status == 'disabled';

  DateTime? get expiresAtDateTime {
    if (expiresAt == null || expiresAt!.isEmpty) return null;
    return DateTime.tryParse(expiresAt!);
  }

  factory Voucher.fromJson(Map<String, dynamic> json) => Voucher(
        code: '${json['code'] ?? json['voucher_code'] ?? ''}',
        status: '${json['status'] ?? json['voucher_status'] ?? ''}',
        expiresAt: json['expires_at'] as String?,
      );
}
