import 'package:flutter/material.dart';

import '../models/plan.dart';
import '../theme/colors.dart';
import '../theme/theme.dart';
import '../theme/typography.dart';
import 'sateva_button.dart';

class PackageDetailsDialog extends StatelessWidget {
  const PackageDetailsDialog({super.key, required this.plan});

  final Plan plan;

  static Future<bool?> show(BuildContext context, Plan plan) {
    return showDialog<bool>(
      context: context,
      builder: (_) => PackageDetailsDialog(plan: plan),
    );
  }

  String _formatDuration(int seconds) {
    if (seconds <= 0) return '';
    final hours = seconds ~/ 3600;
    if (hours >= 24) return '${hours ~/ 24} days';
    if (hours > 0) return '$hours hours';
    return '${seconds ~/ 60} mins';
  }

  String _formatBytes(int? bytes) {
    if (bytes == null || bytes <= 0) return 'Unlimited Data';
    var size = bytes.toDouble();
    var idx = 0;
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    while (size >= 1024 && idx < units.length - 1) {
      size /= 1024;
      idx++;
    }
    final p = size >= 100 ? 0 : (size >= 10 ? 1 : 2);
    return '${size.toStringAsFixed(p)} ${units[idx]} Data';
  }

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);

    final dataStr = _formatBytes(plan.bytesQuota);
    final durStr = _formatDuration(plan.validitySeconds);
    final priceStr = '${plan.currency} ${plan.price.toStringAsFixed(2)}';
    final speedStr = '${plan.downMbps.toStringAsFixed(0)}/${plan.upMbps.toStringAsFixed(0)} Mbps';

    return Dialog(
      child: Padding(
        padding: const EdgeInsets.all(SatevaSpacing.xl),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    plan.name,
                    style: SatevaTypography.headingLg.copyWith(color: palette.onSurface),
                  ),
                ),
                GestureDetector(
                  onTap: () => Navigator.of(context).pop(false),
                  behavior: HitTestBehavior.opaque,
                  child: Icon(Icons.close_rounded, size: 24, color: palette.onSurfaceMuted),
                ),
              ],
            ),
            const SizedBox(height: SatevaSpacing.lg),
            _DetailRow(icon: Icons.bolt_rounded, text: dataStr),
            const SizedBox(height: SatevaSpacing.md),
            _DetailRow(icon: Icons.schedule_rounded, text: 'Valid for $durStr'),
            const SizedBox(height: SatevaSpacing.md),
            _DetailRow(icon: Icons.speed_rounded, text: 'Speed up to $speedStr'),
            if (plan.description != null && plan.description!.isNotEmpty) ...[
              const SizedBox(height: SatevaSpacing.md),
              _DetailRow(icon: Icons.info_outline_rounded, text: plan.description!),
            ],
            const SizedBox(height: SatevaSpacing.xl),
            Container(
              padding: const EdgeInsets.symmetric(vertical: 16),
              decoration: BoxDecoration(
                border: Border(
                  top: BorderSide(color: palette.border, width: SatevaSpacing.hairline),
                ),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    'Total',
                    style: SatevaTypography.body.copyWith(color: palette.onSurface),
                  ),
                  Text(
                    priceStr,
                    style: SatevaTypography.headingMd.copyWith(
                      color: palette.onSurface,
                      fontFeatures: SatevaTypography.tnum,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: SatevaSpacing.sm),
            SatevaButton(
              label: 'Pay Now',
              onPressed: () => Navigator.of(context).pop(true),
            ),
          ],
        ),
      ),
    );
  }
}

class _DetailRow extends StatelessWidget {
  const _DetailRow({required this.icon, required this.text});

  final IconData icon;
  final String text;

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    return Row(
      children: [
        Icon(icon, size: 20, color: palette.onSurfaceMuted),
        const SizedBox(width: 12),
        Expanded(
          child: Text(
            text,
            style: SatevaTypography.body.copyWith(color: palette.onSurface),
          ),
        ),
      ],
    );
  }
}
