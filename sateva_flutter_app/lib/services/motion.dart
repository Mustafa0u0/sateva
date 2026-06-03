import 'package:flutter/widgets.dart';

/// Reduce-motion-aware animation helpers. Decorative loops (rings, breathing,
/// shimmer, rotation) MUST gate on `decorativeAllowed`. Functional transitions
/// (page push, state changes) keep playing but shorten to `functionalDuration`.
class Motion {
  const Motion._();

  /// Reduced "functional only" fallback per spec.
  static const Duration functionalReduced = Duration(milliseconds: 100);

  /// True if reduce-motion or accessible-navigation is enabled.
  static bool reduceOf(BuildContext context) {
    final media = MediaQuery.maybeOf(context);
    if (media == null) return false;
    return media.disableAnimations || media.accessibleNavigation;
  }

  /// Returns [normal] unless reduce-motion is on, in which case returns
  /// [reduced] (defaults to 100ms — the spec's "functional fallback").
  static Duration durationOf(
    BuildContext context,
    Duration normal, {
    Duration reduced = functionalReduced,
  }) {
    return reduceOf(context) ? reduced : normal;
  }

  /// Continuous decorative animations should be guarded by this — they stop
  /// completely when reduce-motion is on.
  static bool decorativeAllowed(BuildContext context) => !reduceOf(context);
}
