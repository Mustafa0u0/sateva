import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../theme/colors.dart';
import '../theme/theme.dart';

enum PowerState { off, on, connecting, disconnecting, disabled }

class PowerButton extends StatefulWidget {
  const PowerButton({
    super.key,
    required this.state,
    required this.onTap,
    this.size = 120,
  });

  final PowerState state;
  final VoidCallback? onTap;
  final double size;

  @override
  State<PowerButton> createState() => _PowerButtonState();
}

class _PowerButtonState extends State<PowerButton> with TickerProviderStateMixin {
  late final AnimationController _press;
  late final AnimationController _spin;
  late final AnimationController _tapFill;

  @override
  void initState() {
    super.initState();
    _press = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 320),
      lowerBound: 0.95,
      upperBound: 1.0,
      value: 1.0,
    );
    _spin = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1200),
    );
    _tapFill = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 140),
    );
    _syncSpin();
  }

  @override
  void didUpdateWidget(covariant PowerButton oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.state != widget.state) {
      _press
        ..value = 0.95
        ..animateTo(1.0, curve: Curves.easeOutCubic);
      _syncSpin();
    }
  }

  void _syncSpin() {
    final spinning = widget.state == PowerState.connecting ||
        widget.state == PowerState.disconnecting;
    if (spinning) {
      _spin.repeat();
    } else {
      _spin.stop();
      _spin.reset();
    }
  }

  @override
  void dispose() {
    _press.dispose();
    _spin.dispose();
    _tapFill.dispose();
    super.dispose();
  }

  void _onTapDown(TapDownDetails _) {
    if (widget.state != PowerState.off) return;
    _tapFill.duration = const Duration(milliseconds: 140);
    _tapFill.animateTo(1.0, curve: Curves.easeOut);
  }

  void _onTapEnd() {
    _tapFill.duration = const Duration(milliseconds: 200);
    _tapFill.animateTo(0.0, curve: Curves.easeOut);
  }

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    final disabled = widget.state == PowerState.disabled || widget.onTap == null;
    final filled = widget.state == PowerState.on;

    final Color background = disabled
        ? palette.surface
        : (filled ? palette.inverse : palette.background);
    final Color foreground = disabled
        ? palette.onSurfaceMuted
        : (filled ? palette.onInverse : palette.onSurface);
    final Color border = disabled ? palette.border : palette.onSurface;

    return Semantics(
      button: true,
      enabled: !disabled,
      label: switch (widget.state) {
        PowerState.on => 'Disconnect',
        PowerState.off => 'Connect',
        PowerState.connecting => 'Connecting',
        PowerState.disconnecting => 'Disconnecting',
        PowerState.disabled => 'Power',
      },
      child: GestureDetector(
        onTap: disabled ? null : widget.onTap,
        onTapDown: disabled ? null : _onTapDown,
        onTapUp: (_) => _onTapEnd(),
        onTapCancel: _onTapEnd,
        child: ScaleTransition(
          scale: _press,
          child: SizedBox(
            width: widget.size,
            height: widget.size,
            child: Stack(
              alignment: Alignment.center,
              children: [
                if (widget.state == PowerState.connecting ||
                    widget.state == PowerState.disconnecting)
                  AnimatedBuilder(
                    animation: _spin,
                    builder: (context, _) => CustomPaint(
                      size: Size.square(widget.size),
                      painter: _RingPainter(
                        progress: _spin.value,
                        color: palette.onSurface,
                      ),
                    ),
                  ),
                AnimatedContainer(
                  duration: const Duration(milliseconds: 320),
                  curve: Curves.easeOutCubic,
                  width: widget.size - 12,
                  height: widget.size - 12,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: background,
                    border: Border.all(color: border, width: SatevaSpacing.hairline),
                  ),
                  child: AnimatedSwitcher(
                    duration: const Duration(milliseconds: 220),
                    child: Icon(
                      Icons.power_settings_new_rounded,
                      key: ValueKey(filled),
                      size: widget.size * 0.36,
                      color: foreground,
                    ),
                  ),
                ),
                // Tap-down "telegraph" overlay for the off state — flashes
                // filled to preview the connect affordance.
                AnimatedBuilder(
                  animation: _tapFill,
                  builder: (context, _) {
                    if (_tapFill.value <= 0.001) return const SizedBox.shrink();
                    return Opacity(
                      opacity: _tapFill.value,
                      child: Container(
                        width: widget.size - 12,
                        height: widget.size - 12,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: palette.inverse,
                        ),
                        child: Icon(
                          Icons.power_settings_new_rounded,
                          size: widget.size * 0.36,
                          color: palette.onInverse,
                        ),
                      ),
                    );
                  },
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _RingPainter extends CustomPainter {
  _RingPainter({required this.progress, required this.color});
  final double progress;
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.5
      ..strokeCap = StrokeCap.round;
    final rect = Rect.fromCenter(
      center: Offset(size.width / 2, size.height / 2),
      width: size.width - 2,
      height: size.height - 2,
    );
    final start = -math.pi / 2 + progress * 2 * math.pi;
    canvas.drawArc(rect, start, math.pi * 0.5, false, paint);
  }

  @override
  bool shouldRepaint(covariant _RingPainter old) =>
      old.progress != progress || old.color != color;
}
