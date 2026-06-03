import '../constants.dart';
import '../models/purchase.dart';
import '../models/usage.dart';
import '../models/vpn_profile.dart';
import 'api_client.dart';

class PurchasesApi {
  PurchasesApi(this._client);

  final ApiClient _client;

  Future<List<Purchase>> list() => _client.request<List<Purchase>>(
        ApiPaths.purchases,
        authenticated: true,
        decode: (data) => ((data as Map<String, dynamic>)['purchases'] as List)
            .map((p) => Purchase.fromJson(p as Map<String, dynamic>))
            .toList(),
      );

  Future<VpnProfile> provisionVpnProfile(String orderId) =>
      _client.request<VpnProfile>(
        ApiPaths.purchaseVpnProfile(orderId),
        method: 'POST',
        authenticated: true,
        decode: (data) => VpnProfile.fromJson(
          (data as Map<String, dynamic>)['profile'] as Map<String, dynamic>,
        ),
      );

  Future<Usage> activate(String orderId) => _client.request<Usage>(
        ApiPaths.purchaseActivate(orderId),
        method: 'POST',
        authenticated: true,
        decode: (data) => Usage.fromJson(
          (data as Map<String, dynamic>)['session'] as Map<String, dynamic>,
        ),
      );

  Future<Usage> getUsage(String orderId) => _client.request<Usage>(
        ApiPaths.purchaseUsage(orderId),
        authenticated: true,
        decode: (data) => Usage.fromJson(data as Map<String, dynamic>),
      );
}
