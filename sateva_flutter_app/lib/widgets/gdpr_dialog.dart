import 'package:flutter/material.dart';
import '../l10n/app_localizations.dart';
import '../theme/colors.dart';
import '../theme/typography.dart';
import 'sateva_button.dart';

class GdprDialog {
  const GdprDialog._();

  static Future<bool?> show(BuildContext context) {
    final palette = SatevaPalette.of(context);
    final l10n = AppLocalizations.of(context)!;

    return showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Row(
          children: [
            Icon(Icons.gavel_rounded, color: palette.inverse),
            const SizedBox(width: 8),
            Text(l10n.gdprDialogTitle),
          ],
        ),
        content: SizedBox(
          width: 400,
          child: SingleChildScrollView(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  l10n.gdprDialogBody,
                  style: SatevaTypography.bodySm.copyWith(color: palette.onSurfaceMuted),
                ),
                const SizedBox(height: 16),
                _buildBulletPoint(
                  l10n.gdprDataCollectionTitle,
                  l10n.gdprDataCollectionBody,
                  palette,
                ),
                _buildBulletPoint(
                  l10n.gdprPurposeTitle,
                  l10n.gdprPurposeBody,
                  palette,
                ),
                _buildBulletPoint(
                  l10n.gdprRetentionTitle,
                  l10n.gdprRetentionBody,
                  palette,
                ),
                _buildBulletPoint(
                  l10n.gdprRightsTitle,
                  l10n.gdprRightsBody,
                  palette,
                ),
              ],
            ),
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: Text(l10n.close),
          ),
          SatevaButton(
            label: l10n.agree,
            size: SatevaButtonSize.sm,
            fullWidth: false,
            onPressed: () => Navigator.pop(ctx, true),
          ),
        ],
      ),
    );
  }

  static Widget _buildBulletPoint(String title, String body, SatevaPalette palette) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title,
            style: SatevaTypography.bodyMedium.copyWith(
              color: palette.onSurface,
              fontWeight: SatevaTypography.semiBold,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            body,
            style: SatevaTypography.bodySm.copyWith(color: palette.onSurfaceMuted),
          ),
        ],
      ),
    );
  }
}
