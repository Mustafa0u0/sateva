import 'package:flutter/material.dart';

import '../theme/colors.dart';
import '../theme/theme.dart';
import '../theme/typography.dart';

enum StatusPillState { connected, paused, expired, connecting }

class StatusPill extends StatelessWidget {
  const StatusPill({super.key, required this.state});

  final StatusPillState state;

  String get _label => switch (state) {
        StatusPillState.connected => 'Connected',
        StatusPillState.paused => 'Paused',
        StatusPillState.expired => 'Expired',
        StatusPillState.connecting => 'Connecting',
      };

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);

    final Widget dot = switch (state) {
      StatusPillState.connected => Container(
          width: 8,
          height: 8,
          decoration: const BoxDecoration(
            color: Color(0xFF22C55E),
            shape: BoxShape.circle,
          ),
        ),
      StatusPillState.paused => Container(
          width: 8,
          height: 8,
          decoration: const BoxDecoration(
            color: Color(0xFFEF4444),
            shape: BoxShape.circle,
          ),
        ),
      StatusPillState.expired => SizedBox(
          width: 8,
          height: 8,
          child: CustomPaint(
            painter: _ExpiredMarkPainter(color: palette.onSurfaceMuted),
          ),
        ),
      StatusPillState.connecting => SizedBox(
          width: 10,
          height: 10,
          child: CircularProgressIndicator(
            strokeWidth: 1.5,
            valueColor: AlwaysStoppedAnimation(palette.onSurface),
          ),
        ),
    };

    final Color textColor = state == StatusPillState.connected
        ? const Color(0xFF22C55E)
        : (state == StatusPillState.paused
            ? const Color(0xFFEF4444)
            : (state == StatusPillState.expired
                ? palette.onSurfaceMuted
                : palette.onSurface));

    final Color pillBorder = state == StatusPillState.connected
        ? const Color(0xFF22C55E)
        : (state == StatusPillState.paused
            ? const Color(0xFFEF4444)
            : (state == StatusPillState.expired
                ? palette.border
                : palette.onSurface));

    final pill = Container(
      padding: const EdgeInsets.symmetric(horizontal: SatevaSpacing.s12, vertical: 6),
      decoration: BoxDecoration(
        color: palette.background,
        borderRadius: BorderRadius.circular(SatevaRadius.pill),
        border: Border.all(color: pillBorder, width: SatevaSpacing.hairline),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          dot,
          const SizedBox(width: SatevaSpacing.sm),
          Text(
            _label,
            style: SatevaTypography.captionSm.copyWith(
              color: textColor,
              fontWeight: SatevaTypography.medium,
            ),
          ),
        ],
      ),
    );

    return AnimatedSwitcher(
      duration: const Duration(milliseconds: 180),
      switchInCurve: Curves.easeOut,
      switchOutCurve: Curves.easeIn,
      transitionBuilder: (child, animation) =>
          FadeTransition(opacity: animation, child: child),
      child: KeyedSubtree(key: ValueKey(state), child: pill),
    );
  }
}

class _ExpiredMarkPainter extends CustomPainter {
  _ExpiredMarkPainter({required this.color});
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = color
      ..strokeWidth = 1.5
      ..strokeCap = StrokeCap.round;
    canvas.drawLine(Offset(1, size.height / 2), Offset(size.width - 1, size.height / 2), paint);
  }

  @override
  bool shouldRepaint(covariant _ExpiredMarkPainter old) => old.color != color;
}
