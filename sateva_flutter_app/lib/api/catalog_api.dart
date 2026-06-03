import '../constants.dart';
import '../models/plan.dart';
import 'api_client.dart';

class CatalogApi {
  CatalogApi(this._client);

  final ApiClient _client;

  Future<List<Plan>> listPlans({bool force = false}) => _client.request<List<Plan>>(
        force ? '${ApiPaths.catalogPackages}?force=true' : ApiPaths.catalogPackages,
        decode: (data) => ((data as Map<String, dynamic>)['packages'] as List)
            .map((p) => Plan.fromJson(p as Map<String, dynamic>))
            .toList(),
      );
}
