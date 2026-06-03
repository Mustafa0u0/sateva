import 'package:flutter/material.dart';

import '../services/motion.dart';
import '../theme/colors.dart';

/// Draws N concentric expanding rings behind [child]. Continuous loop.
/// Each ring expands from the child's outer radius to [expandTo]x, opacity
/// 0.3 → 0, over [period]. Rings are phased evenly across [period].
class RippleRings extends StatefulWidget {
  const RippleRings({
    super.key,
    required this.child,
    required this.size,
    this.count = 3,
    this.period = const Duration(milliseconds: 2400),
    this.expandTo = 1.4,
    this.enabled = true,
  });

  final Widget child;

  /// Physical diameter (in px) of the child so the ring starts at the right
  /// place. Pass the same value you give to PowerButton's `size`.
  final double size;

  final int count;
  final Duration period;
  final double expandTo;
  final bool enabled;

  @override
  State<RippleRings> createState() => _RippleRingsState();
}

class _RippleRingsState extends State<RippleRings>
    with TickerProviderStateMixin {
  late final AnimationController _ctrl;
  late final AnimationController _fadeOut;

  @override
  void initState() {
    super.initState();
    _ctrl = AnimationController(vsync: this, duration: widget.period);
    _fadeOut = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 200),
      value: widget.enabled ? 1.0 : 0.0,
    );
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _syncRunning();
  }

  @override
  void didUpdateWidget(covariant RippleRings old) {
    super.didUpdateWidget(old);
    _syncRunning();
  }

  void _syncRunning() {
    final allowed = widget.enabled && Motion.decorativeAllowed(context);
    if (allowed) {
      if (!_ctrl.isAnimating) _ctrl.repeat();
      _fadeOut.animateTo(1.0, curve: Curves.easeOut);
    } else {
      _fadeOut.animateTo(0.0, curve: Curves.easeOut);
    }
  }

  @override
  void dispose() {
    _ctrl.dispose();
    _fadeOut.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    final outerSize = widget.size * widget.expandTo;

    return RepaintBoundary(
      child: SizedBox(
        width: outerSize,
        height: outerSize,
        child: Stack(
          alignment: Alignment.center,
          children: [
            AnimatedBuilder(
              animation: Listenable.merge([_ctrl, _fadeOut]),
              builder: (context, _) {
                if (_fadeOut.value <= 0.001) return const SizedBox.shrink();
                return CustomPaint(
                  size: Size.square(outerSize),
                  painter: _RipplePainter(
                    progress: _ctrl.value,
                    count: widget.count,
                    baseRadius: widget.size / 2,
                    maxRadius: outerSize / 2,
                    color: palette.onSurface,
                    alphaMul: _fadeOut.value,
                  ),
                );
              },
            ),
            widget.child,
          ],
        ),
      ),
    );
  }
}

class _RipplePainter extends CustomPainter {
  _RipplePainter({
    required this.progress,
    required this.count,
    required this.baseRadius,
    required this.maxRadius,
    required this.color,
    required this.alphaMul,
  });

  final double progress;
  final int count;
  final double baseRadius;
  final double maxRadius;
  final Color color;
  final double alphaMul;

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);
    for (var i = 0; i < count; i++) {
      final t = (progress + i / count) % 1.0;
      final r = baseRadius + (maxRadius - baseRadius) * t;
      final opacity = (0.3 * (1.0 - t) * alphaMul).clamp(0.0, 1.0);
      if (opacity <= 0) continue;
      final paint = Paint()
        ..color = color.withValues(alpha: opacity)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 0.5;
      canvas.drawCircle(center, r, paint);
    }
  }

  @override
  bool shouldRepaint(covariant _RipplePainter old) =>
      old.progress != progress ||
      old.alphaMul != alphaMul ||
      old.color != color;
}
