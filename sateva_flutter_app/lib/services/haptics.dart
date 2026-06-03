import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

class Haptics {
  const Haptics._();

  static Future<void> tap([BuildContext? context]) async {
    if (_disabled(context)) return;
    await HapticFeedback.lightImpact();
  }

  static Future<void> success([BuildContext? context]) async {
    if (_disabled(context)) return;
    await HapticFeedback.mediumImpact();
  }

  static Future<void> error([BuildContext? context]) async {
    if (_disabled(context)) return;
    await HapticFeedback.heavyImpact();
  }

  static Future<void> tick([BuildContext? context]) async {
    if (_disabled(context)) return;
    await HapticFeedback.selectionClick();
  }

  static bool _disabled(BuildContext? context) {
    if (context == null) return false;
    final media = MediaQuery.maybeOf(context);
    if (media == null) return false;
    return media.disableAnimations;
  }
}
