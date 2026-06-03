enum PlanLifecycleState { inUse, paused, expired, none }

class Purchase {
  const Purchase({
    required this.id,
    required this.status,
    required this.amount,
    required this.currency,
    required this.packageName,
    required this.createdAt,
    this.providerOrderId,
    this.voucherCode,
    this.voucherStatus,
    this.wireguardIpCidr,
    this.activatedAt,
    this.validitySeconds,
    this.upMbps,
    this.downMbps,
  });

  final String id;
  final String status;
  final num amount;
  final String currency;
  final String packageName;
  final String createdAt;
  final String? providerOrderId;
  final String? voucherCode;
  final String? voucherStatus;
  final String? wireguardIpCidr;
  final String? activatedAt;
  final int? validitySeconds;
  final num? upMbps;
  final num? downMbps;

  bool get isCaptured => status == 'captured' || status == 'activated';
  bool get isActivated => status == 'activated';
  bool get isPendingApproval => status == 'pending_approval';
  bool get voucherIsDisabled => voucherStatus == 'disabled';

  factory Purchase.fromJson(Map<String, dynamic> json) => Purchase(
        id: '${json['id'] ?? ''}',
        status: '${json['status'] ?? ''}',
        amount: json['amount'] as num? ?? 0,
        currency: '${json['currency'] ?? 'USD'}',
        packageName: '${json['package_name'] ?? json['name'] ?? 'Plan'}',
        createdAt: '${json['created_at'] ?? ''}',
        providerOrderId: json['provider_order_id'] as String?,
        voucherCode: json['voucher_code'] as String?,
        voucherStatus: json['voucher_status'] as String?,
        wireguardIpCidr: json['wireguard_ip_cidr'] as String?,
        activatedAt: json['activated_at'] as String?,
        validitySeconds: (json['validity_seconds'] as num?)?.toInt(),
        upMbps: json['up_mbps'] as num?,
        downMbps: json['down_mbps'] as num?,
      );
}
