import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:url_launcher/url_launcher.dart';

import '../api/api_client.dart';
import '../app_state.dart';
import '../constants.dart';
import '../models/plan.dart';

class PendingPurchase {
  const PendingPurchase({
    required this.orderId,
    required this.providerOrderId,
  });

  final String orderId;
  final String providerOrderId;
}

class PurchaseFlow {
  PurchaseFlow(this._state);

  final AppState _state;

  /// Creates a PayPal order, stores it as pending and opens the approval URL.
  /// Returns the freshly created internal orderId so the caller can hand it
  /// to the SetupProgressScreen which awaits the deep-link return.
  Future<PendingPurchase> startPurchase(Plan plan) async {
    final order = await _state.payments.createPaypalOrder(packageId: plan.id);

    final pending = PendingPurchase(
      orderId: order.id,
      providerOrderId: order.providerOrderId,
    );

    await _state.sessionStore.savePendingPaypalOrder(
      '${pending.orderId}|${pending.providerOrderId}',
    );

    final url = Uri.tryParse(order.approvalUrl);
    if (url == null) {
      throw ApiException(ErrorMessages.generic, 0);
    }
    final launched = await launchUrl(url, mode: LaunchMode.externalApplication);
    if (!launched) {
      throw ApiException(
        "Couldn't open PayPal. Please try again.",
        0,
      );
    }
    return pending;
  }

  Future<PendingPurchase?> readPending() async {
    final raw = await _state.sessionStore.readPendingPaypalOrder();
    if (raw == null || raw.isEmpty) return null;
    final parts = raw.split('|');
    if (parts.length != 2) return null;
    return PendingPurchase(orderId: parts[0], providerOrderId: parts[1]);
  }

  Future<void> clearPending() => _state.sessionStore.clearPendingPaypalOrder();

  /// Polls PayPal capture, then handles the rest of the setup chain.
  Future<void> capture(String providerOrderId) async {
    try {
      await _state.payments.capturePaypalOrder(providerOrderId);
      await _state.refreshPurchases();
    } catch (e) {
      debugPrint('PayPal capture failed: $e');
      rethrow;
    }
  }
}
