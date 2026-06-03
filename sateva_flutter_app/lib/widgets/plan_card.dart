import 'package:flutter/material.dart';

import '../theme/colors.dart';
import '../theme/theme.dart';
import '../theme/typography.dart';
import 'status_pill.dart';
import 'tap_scale.dart';

class PlanCardData {
  const PlanCardData({
    required this.name,
    required this.validityLabel,
    required this.priceLabel,
    this.speedLabel,
    this.bytesLabel,
  });

  final String name;
  final String validityLabel;
  final String priceLabel;
  final String? speedLabel;
  final String? bytesLabel;
}

class PlanCard extends StatelessWidget {
  const PlanCard({
    super.key,
    required this.data,
    this.compact = true,
    this.onTap,
    this.trailing,
    this.statusPill,
    this.faded = false,
  });

  final PlanCardData data;
  final bool compact;
  final VoidCallback? onTap;
  final Widget? trailing;
  final StatusPillState? statusPill;
  final bool faded;

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    final opacity = faded ? 0.5 : 1.0;

    final header = Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                data.name,
                style: SatevaTypography.headingMd.copyWith(color: palette.onSurface),
              ),
              const SizedBox(height: SatevaSpacing.xs),
              Text(
                '${data.validityLabel}${data.speedLabel == null ? '' : ' · ${data.speedLabel}'}',
                style: SatevaTypography.bodySm.copyWith(color: palette.onSurfaceMuted),
              ),
            ],
          ),
        ),
        const SizedBox(width: SatevaSpacing.md),
        Text(
          data.priceLabel,
          style: SatevaTypography.bodyMedium.copyWith(color: palette.onSurface),
        ),
        if (trailing != null) ...[
          const SizedBox(width: SatevaSpacing.sm),
          trailing!,
        ],
      ],
    );

    final body = Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        if (statusPill != null) ...[
          StatusPill(state: statusPill!),
          const SizedBox(height: SatevaSpacing.md),
        ],
        header,
        if (!compact && data.bytesLabel != null) ...[
          const SizedBox(height: SatevaSpacing.md),
          Divider(color: palette.border, thickness: SatevaSpacing.hairline, height: 1),
          const SizedBox(height: SatevaSpacing.md),
          Text(
            data.bytesLabel!,
            style: SatevaTypography.bodySm.copyWith(color: palette.onSurfaceMuted),
          ),
        ],
      ],
    );

    final card = Container(
      padding: const EdgeInsets.all(SatevaSpacing.lg),
      decoration: BoxDecoration(
        color: palette.surface,
        borderRadius: BorderRadius.circular(SatevaRadius.card),
        border: Border.all(color: palette.border, width: SatevaSpacing.hairline),
      ),
      child: body,
    );

    final tappable = onTap == null
        ? card
        : TapScale(scale: 0.98, onTap: onTap, child: card);

    return Opacity(opacity: opacity, child: tappable);
  }
}
