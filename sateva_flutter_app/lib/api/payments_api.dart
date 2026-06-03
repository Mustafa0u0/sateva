import '../constants.dart';
import '../models/purchase.dart';
import 'api_client.dart';

class PaypalOrderDraft {
  const PaypalOrderDraft({
    required this.id,
    required this.providerOrderId,
    required this.status,
    required this.approvalUrl,
    required this.amount,
    required this.currency,
  });

  final String id;
  final String providerOrderId;
  final String status;
  final String approvalUrl;
  final num amount;
  final String currency;

  factory PaypalOrderDraft.fromJson(Map<String, dynamic> json) =>
      PaypalOrderDraft(
        id: '${json['id'] ?? ''}',
        providerOrderId: '${json['provider_order_id'] ?? ''}',
        status: '${json['status'] ?? ''}',
        approvalUrl: '${json['approval_url'] ?? ''}',
        amount: json['amount'] as num? ?? 0,
        currency: '${json['currency'] ?? 'USD'}',
      );
}

class PaymentsApi {
  PaymentsApi(this._client);

  final ApiClient _client;

  Future<PaypalOrderDraft> createPaypalOrder({
    required String packageId,
    String returnUrl = DeepLinks.paypalReturn,
    String cancelUrl = DeepLinks.paypalCancel,
  }) =>
      _client.request<PaypalOrderDraft>(
        ApiPaths.paypalOrders,
        method: 'POST',
        authenticated: true,
        body: {
          'package_id': packageId,
          'return_url': returnUrl,
          'cancel_url': cancelUrl,
        },
        decode: (data) => PaypalOrderDraft.fromJson(
          (data as Map<String, dynamic>)['order'] as Map<String, dynamic>,
        ),
      );

  Future<Purchase> capturePaypalOrder(String providerOrderId) =>
      _client.request<Purchase>(
        ApiPaths.paypalCapture(providerOrderId),
        method: 'POST',
        authenticated: true,
        decode: (data) {
          final map = data as Map<String, dynamic>;
          final order = map['order'] as Map<String, dynamic>;
          return Purchase.fromJson(order);
        },
      );
}
