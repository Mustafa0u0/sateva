import 'package:flutter/material.dart';

import '../theme/colors.dart';
import '../theme/theme.dart';
import '../theme/typography.dart';
import 'tap_scale.dart';

enum SatevaButtonVariant { primary, ghost, destructive }

enum SatevaButtonSize { lg, md, sm }

class SatevaButton extends StatelessWidget {
  const SatevaButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.variant = SatevaButtonVariant.primary,
    this.size = SatevaButtonSize.lg,
    this.leadingIcon,
    this.fullWidth = true,
    this.busy = false,
    this.succeeded = false,
  });

  final String label;
  final VoidCallback? onPressed;
  final SatevaButtonVariant variant;
  final SatevaButtonSize size;
  final IconData? leadingIcon;
  final bool fullWidth;
  final bool busy;
  final bool succeeded;

  double get _height => switch (size) {
        SatevaButtonSize.lg => 48,
        SatevaButtonSize.md => 40,
        SatevaButtonSize.sm => 32,
      };

  double get _horizontalPadding => switch (size) {
        SatevaButtonSize.lg => 20,
        SatevaButtonSize.md => 16,
        SatevaButtonSize.sm => 12,
      };

  TextStyle get _textStyle => switch (size) {
        SatevaButtonSize.lg => SatevaTypography.bodyMedium,
        SatevaButtonSize.md => SatevaTypography.bodySmMedium,
        SatevaButtonSize.sm => SatevaTypography.captionMedium,
      };

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    final disabled = onPressed == null || busy;

    final bool filled = variant == SatevaButtonVariant.primary ||
        variant == SatevaButtonVariant.destructive;
    final Color background = filled
        ? (disabled ? palette.onSurfaceMuted : palette.inverse)
        : Colors.transparent;
    final Color foreground = filled
        ? palette.onInverse
        : (disabled ? palette.onSurfaceMuted : palette.onSurface);
    final BorderSide border = filled
        ? BorderSide.none
        : BorderSide(
            color: disabled ? palette.onSurfaceMuted : palette.onSurface,
            width: SatevaSpacing.hairline,
          );

    final spinner = SizedBox(
      height: _height * 0.4,
      width: _height * 0.4,
      child: CircularProgressIndicator(
        strokeWidth: 1.5,
        valueColor: AlwaysStoppedAnimation(foreground),
      ),
    );

    final check = Icon(Icons.check_rounded, size: 18, color: foreground);

    final labelChild = Row(
      mainAxisSize: MainAxisSize.min,
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        if (leadingIcon != null) ...[
          Icon(leadingIcon, size: 16, color: foreground),
          const SizedBox(width: SatevaSpacing.sm),
        ],
        Text(label, style: _textStyle.copyWith(color: foreground)),
      ],
    );

    final String stateKey =
        succeeded ? 'ok' : (busy ? 'busy' : 'label');
    final Widget inner =
        succeeded ? check : (busy ? spinner : labelChild);

    final child = AnimatedSwitcher(
      duration: const Duration(milliseconds: 200),
      switchInCurve: Curves.easeOutBack,
      transitionBuilder: (c, anim) {
        return FadeTransition(
          opacity: anim,
          child: ScaleTransition(scale: anim, child: c),
        );
      },
      child: KeyedSubtree(key: ValueKey(stateKey), child: inner),
    );

    final surface = Container(
      height: _height,
      width: fullWidth ? double.infinity : null,
      padding: EdgeInsets.symmetric(horizontal: _horizontalPadding),
      alignment: Alignment.center,
      decoration: BoxDecoration(
        color: background,
        borderRadius: BorderRadius.circular(SatevaRadius.control),
        border: border == BorderSide.none ? null : Border.fromBorderSide(border),
      ),
      child: child,
    );

    return TapScale(
      enabled: !disabled,
      onTap: disabled ? null : onPressed,
      child: surface,
    );
  }
}
