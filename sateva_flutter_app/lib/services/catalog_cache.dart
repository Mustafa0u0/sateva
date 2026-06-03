import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

import '../api/api_client.dart';
import '../api/catalog_api.dart';
import '../constants.dart';
import '../models/plan.dart';

class CatalogSnapshot {
  const CatalogSnapshot({required this.plans, required this.fetchedAt});

  final List<Plan> plans;
  final DateTime fetchedAt;
}

class CatalogCache {
  CatalogCache({
    required CatalogApi api,
    FlutterSecureStorage? storage,
    Duration freshFor = const Duration(minutes: 5),
  })  : _api = api,
        _storage = storage ?? const FlutterSecureStorage(),
        _freshFor = freshFor;

  final CatalogApi _api;
  final FlutterSecureStorage _storage;
  final Duration _freshFor;

  CatalogSnapshot? _memory;
  Future<List<Plan>>? _inFlight;

  /// Returns the cached snapshot if any (memory first, persisted fallback).
  /// Does not hit the network.
  Future<CatalogSnapshot?> peek() async {
    if (_memory != null) return _memory;
    final raw = await _storage.read(key: StorageKeys.cachedCatalog);
    if (raw == null || raw.isEmpty) return null;
    try {
      final map = jsonDecode(raw) as Map<String, dynamic>;
      final plans = (map['plans'] as List)
          .map((p) => Plan.fromJson(p as Map<String, dynamic>))
          .toList();
      final fetchedAt = DateTime.tryParse('${map['fetched_at']}') ?? DateTime.now();
      _memory = CatalogSnapshot(plans: plans, fetchedAt: fetchedAt);
      return _memory;
    } catch (e) {
      debugPrint('Catalog cache decode failed: $e');
      return null;
    }
  }

  bool _isFresh(CatalogSnapshot snapshot) =>
      DateTime.now().difference(snapshot.fetchedAt) < _freshFor;

  /// Returns fresh plans, refreshing from network if cache is stale or empty.
  /// If [force] is true, always refresh.
  Future<List<Plan>> getPlans({bool force = false}) async {
    if (!force) {
      final cached = await peek();
      if (cached != null && _isFresh(cached)) return cached.plans;
    }
    return refresh();
  }

  Future<List<Plan>> refresh() {
    _inFlight ??= _api.listPlans(force: true).then((plans) async {
      final snapshot = CatalogSnapshot(plans: plans, fetchedAt: DateTime.now());
      _memory = snapshot;
      await _persist(snapshot);
      return plans;
    }).catchError((Object error) {
      if (_memory != null) return _memory!.plans;
      if (error is ApiException) throw error;
      throw ApiException(ErrorMessages.network, 0);
    }).whenComplete(() {
      _inFlight = null;
    });
    return _inFlight!;
  }

  Future<void> _persist(CatalogSnapshot snapshot) async {
    final json = {
      'plans': snapshot.plans.map((p) => p.toJson()).toList(),
      'fetched_at': snapshot.fetchedAt.toIso8601String(),
    };
    await _storage.write(
      key: StorageKeys.cachedCatalog,
      value: jsonEncode(json),
    );
  }

  Future<void> clear() async {
    _memory = null;
    await _storage.delete(key: StorageKeys.cachedCatalog);
  }
}
