import 'package:flutter/material.dart';

import '../theme/colors.dart';
import '../theme/theme.dart';

class QuotaBar extends StatelessWidget {
  const QuotaBar({
    super.key,
    required this.value,
    this.height = 4,
    this.animate = true,
  });

  /// 0.0 .. 1.0 — fraction filled.
  final double value;
  final double height;
  final bool animate;

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    final clamped = value.clamp(0.0, 1.0);

    return LayoutBuilder(
      builder: (context, constraints) {
        return ClipRRect(
          borderRadius: BorderRadius.circular(SatevaRadius.pill),
          child: Container(
            height: height,
            width: constraints.maxWidth,
            color: palette.border,
            child: Align(
              alignment: Alignment.centerLeft,
              child: TweenAnimationBuilder<double>(
                tween: Tween(begin: animate ? 0 : clamped, end: clamped),
                duration: Duration(milliseconds: animate ? 700 : 300),
                curve: Curves.easeOutCubic,
                builder: (context, t, _) {
                  return Container(
                    width: constraints.maxWidth * t,
                    height: height,
                    color: palette.onSurface,
                  );
                },
              ),
            ),
          ),
        );
      },
    );
  }
}
