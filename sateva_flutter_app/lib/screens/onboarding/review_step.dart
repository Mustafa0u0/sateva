import 'package:flutter/material.dart';

import '../../l10n/app_localizations.dart';
import '../../models/plan.dart';
import '../../theme/colors.dart';
import '../../theme/theme.dart';
import '../../theme/typography.dart';
import '../../widgets/phone_field.dart';

class ReviewStep extends StatelessWidget {
  const ReviewStep({
    super.key,
    required this.plan,
    required this.fullName,
    required this.country,
    required this.phone,
    required this.email,
  });

  final Plan plan;
  final String fullName;
  final Country country;
  final String phone;
  final String email;

  String _formatDuration(int seconds) {
    if (seconds <= 0) return '';
    final hours = seconds ~/ 3600;
    if (hours >= 24) return '${hours ~/ 24} days';
    if (hours > 0) return '$hours hours';
    return '${seconds ~/ 60} mins';
  }

  String _formatBytes(int? bytes) {
    if (bytes == null || bytes <= 0) return '';
    var size = bytes.toDouble();
    var idx = 0;
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    while (size >= 1024 && idx < units.length - 1) {
      size /= 1024;
      idx++;
    }
    final p = size >= 100 ? 0 : (size >= 10 ? 1 : 2);
    return '${size.toStringAsFixed(p)} ${units[idx]}';
  }

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    final l10n = AppLocalizations.of(context)!;
    final dataStr = _formatBytes(plan.bytesQuota);
    final timeStr = _formatDuration(plan.validitySeconds);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(
          l10n.review,
          style: SatevaTypography.headingMd.copyWith(color: palette.onSurface),
        ),
        const SizedBox(height: 6),
        Text(
          l10n.confirmAndStart,
          style: SatevaTypography.caption.copyWith(color: palette.onSurfaceMuted),
        ),
        const SizedBox(height: 18),
        Container(
          decoration: BoxDecoration(
            color: palette.surface,
            borderRadius: BorderRadius.circular(SatevaRadius.card),
            border: Border.all(color: palette.border, width: SatevaSpacing.hairline),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              _ReviewRow(
                label: l10n.reviewPlan,
                value: '$dataStr · $timeStr',
                sub: '${plan.currency} ${plan.price.toStringAsFixed(2)}',
              ),
              _ReviewRow(
                label: l10n.reviewName,
                value: fullName.isNotEmpty ? fullName : '—',
              ),
              _ReviewRow(
                label: l10n.reviewAccount,
                value: '${country.dial} $phone',
                sub: email,
              ),
              _ReviewRow(
                label: l10n.reviewLocation,
                value: l10n.allowed,
                check: true,
              ),
              _ReviewRow(
                label: l10n.reviewVpn,
                value: l10n.allowed,
                check: true,
                last: true,
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        Text(
          l10n.reviewFooter,
          style: SatevaTypography.caption.copyWith(
            color: palette.onSurfaceMuted,
            height: 1.5,
          ),
        ),
      ],
    );
  }
}

class _ReviewRow extends StatelessWidget {
  const _ReviewRow({
    required this.label,
    required this.value,
    this.sub,
    this.check = false,
    this.last = false,
  });

  final String label;
  final String value;
  final String? sub;
  final bool check;
  final bool last;

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      decoration: BoxDecoration(
        border: last
            ? null
            : Border(bottom: BorderSide(color: palette.border, width: SatevaSpacing.hairline)),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            label,
            style: SatevaTypography.caption.copyWith(color: palette.onSurfaceMuted),
          ),
          Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    value,
                    style: SatevaTypography.bodyMedium.copyWith(
                      color: palette.onSurface,
                      fontFeatures: SatevaTypography.tnum,
                    ),
                  ),
                  if (sub != null) ...[
                    const SizedBox(height: 2),
                    Text(
                      sub!,
                      style: SatevaTypography.captionSm.copyWith(
                        color: palette.onSurfaceMuted,
                        fontFeatures: SatevaTypography.tnum,
                      ),
                    ),
                  ],
                ],
              ),
              if (check) ...[
                const SizedBox(width: 8),
                Icon(Icons.check_rounded, size: 14, color: palette.onSurface),
              ],
            ],
          ),
        ],
      ),
    );
  }
}
