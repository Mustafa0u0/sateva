import 'package:flutter/material.dart';

import '../theme/colors.dart';
import '../theme/typography.dart';
import '../widgets/sateva_scaffold.dart';
import '../l10n/app_localizations.dart';

/// Terms and Conditions screen.
class TermsScreen extends StatelessWidget {
  const TermsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    final l10n = AppLocalizations.of(context)!;

    final String title = l10n.termsAndConditions;
    final String lastUpdated = l10n.lastUpdated;
    
    final List<Map<String, String>> sections = [
      {
        'title': l10n.termsSection1Title,
        'content': l10n.termsSection1Body,
      },
      {
        'title': l10n.termsSection2Title,
        'content': l10n.termsSection2Body,
      },
      {
        'title': l10n.termsSection3Title,
        'content': l10n.termsSection3Body,
      },
      {
        'title': l10n.termsSection4Title,
        'content': l10n.termsSection4Body,
      },
      {
        'title': l10n.termsSection5Title,
        'content': l10n.termsSection5Body,
      },
      {
        'title': l10n.termsSection6Title,
        'content': l10n.termsSection6Body,
      },
      {
        'title': l10n.termsSection7Title,
        'content': l10n.termsSection7Body,
      },
    ];

    return SatevaScaffold(
      appBar: AppBar(
        leading: IconButton(
          icon: Icon(Icons.arrow_back_rounded, color: palette.onSurface),
          onPressed: () => Navigator.of(context).pop(),
        ),
        title: Text(
          title,
          style: SatevaTypography.headingMd.copyWith(color: palette.onSurface),
        ),
        centerTitle: true,
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 32),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              title,
              style: SatevaTypography.display.copyWith(color: palette.onSurface),
            ),
            const SizedBox(height: 8),
            Text(
              lastUpdated,
              style: SatevaTypography.bodySm.copyWith(color: palette.onSurfaceMuted),
            ),
            const SizedBox(height: 32),
            ...sections.map((section) {
              return Padding(
                padding: const EdgeInsets.only(bottom: 24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      section['title']!,
                      style: SatevaTypography.headingMd.copyWith(color: palette.onSurface),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      section['content']!,
                      style: SatevaTypography.body.copyWith(color: palette.onSurfaceMuted),
                    ),
                  ],
                ),
              );
            }),
          ],
        ),
      ),
    );
  }
}
