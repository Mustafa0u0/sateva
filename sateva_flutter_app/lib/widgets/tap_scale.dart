import 'package:flutter/widgets.dart';

import '../services/haptics.dart';
import '../services/motion.dart';

/// Wraps [child] so it scales down on press, then springs back on release.
/// Default: 0.97 down (140ms easeOut), 1.0 up (200ms elasticOut). Fires
/// `Haptics.tap` on press unless [haptic] is false.
class TapScale extends StatefulWidget {
  const TapScale({
    super.key,
    required this.child,
    this.onTap,
    this.scale = 0.97,
    this.haptic = true,
    this.enabled = true,
    this.behavior = HitTestBehavior.opaque,
  });

  final Widget child;
  final VoidCallback? onTap;
  final double scale;
  final bool haptic;
  final bool enabled;
  final HitTestBehavior behavior;

  @override
  State<TapScale> createState() => _TapScaleState();
}

class _TapScaleState extends State<TapScale> with SingleTickerProviderStateMixin {
  late final AnimationController _ctrl;

  @override
  void initState() {
    super.initState();
    _ctrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 140),
      value: 1.0,
      lowerBound: widget.scale,
      upperBound: 1.0,
    );
  }

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  void _press() {
    if (!widget.enabled || widget.onTap == null) return;
    if (widget.haptic) Haptics.tap(context);
    if (Motion.reduceOf(context)) return;
    _ctrl.duration = const Duration(milliseconds: 140);
    _ctrl.animateTo(widget.scale, curve: Curves.easeOut);
  }

  void _release() {
    if (!widget.enabled || widget.onTap == null) return;
    if (Motion.reduceOf(context)) {
      _ctrl.value = 1.0;
      return;
    }
    _ctrl.duration = const Duration(milliseconds: 200);
    _ctrl.animateTo(1.0, curve: Curves.elasticOut);
  }

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      behavior: widget.behavior,
      onTapDown: (_) => _press(),
      onTapUp: (_) => _release(),
      onTapCancel: _release,
      onTap: widget.enabled ? widget.onTap : null,
      child: ScaleTransition(scale: _ctrl, child: widget.child),
    );
  }
}
