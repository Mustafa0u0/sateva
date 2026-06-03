class Plan {
  const Plan({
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

  factory Plan.fromJson(Map<String, dynamic> json) => Plan(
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

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'code': code,
        'description': description,
        'up_mbps': upMbps,
        'down_mbps': downMbps,
        'validity_seconds': validitySeconds,
        'bytes_quota': bytesQuota,
        'price': price,
        'currency': currency,
      };
}
