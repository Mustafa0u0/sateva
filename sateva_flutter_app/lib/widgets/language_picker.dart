import 'package:flutter/material.dart';

import '../app_state.dart';
import '../l10n/app_localizations.dart';
import '../theme/colors.dart';
import '../theme/theme.dart';
import '../theme/typography.dart';
import 'sateva_bottom_sheet.dart';

class LanguagePicker extends StatelessWidget {
  const LanguagePicker({super.key});

  @override
  Widget build(BuildContext context) {
    final state = AppStateScope.read(context);
    final palette = SatevaPalette.of(context);
    
    final currentLang = _languages.firstWhere(
      (l) => l.code == state.locale,
      orElse: () => _languages.first,
    );

    return GestureDetector(
      onTap: () => _showPicker(context),
      behavior: HitTestBehavior.opaque,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
        decoration: BoxDecoration(
          color: palette.surface,
          borderRadius: BorderRadius.circular(SatevaRadius.pill),
          border: Border.all(color: palette.border, width: SatevaSpacing.hairline),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.language_rounded, size: 16, color: palette.onSurface),
            const SizedBox(width: 6),
            Text(
              currentLang.name,
              style: SatevaTypography.caption.copyWith(color: palette.onSurface),
            ),
            const SizedBox(width: 4),
            Icon(Icons.keyboard_arrow_down_rounded, size: 16, color: palette.onSurfaceMuted),
          ],
        ),
      ),
    );
  }

  Future<void> _showPicker(BuildContext context) async {
    final state = AppStateScope.read(context);
    final palette = SatevaPalette.of(context);
    final l10n = AppLocalizations.of(context);
    
    final selectedCode = await SatevaBottomSheet.show<String>(
      context: context,
      builder: (ctx) => SatevaBottomSheet(
        title: l10n?.selectLanguage ?? 'Select Language',
        padding: EdgeInsets.zero,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: _languages.map((lang) {
            final isSelected = lang.code == state.locale;
            return InkWell(
              onTap: () => Navigator.of(ctx).pop(lang.code),
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: 16, horizontal: 24),
                child: Row(
                  children: [
                    Text(
                      lang.flag,
                      style: const TextStyle(fontSize: 20),
                    ),
                    const SizedBox(width: 16),
                    Expanded(
                      child: Text(
                        lang.name,
                        style: SatevaTypography.body.copyWith(
                          color: isSelected ? palette.onSurface : palette.onSurfaceMuted,
                          fontWeight: isSelected ? FontWeight.w600 : FontWeight.w400,
                        ),
                      ),
                    ),
                    if (isSelected)
                      Icon(Icons.check_rounded, size: 20, color: palette.onSurface),
                  ],
                ),
              ),
            );
          }).toList(),
        ),
      ),
    );

    if (selectedCode != null && context.mounted) {
      await state.setLocale(selectedCode);
    }
  }
}

class _Language {
  const _Language(this.code, this.name, this.flag);
  final String code;
  final String name;
  final String flag;
}

const _languages = [
  _Language('en', 'English', '🇬🇧'),
  _Language('fr', 'Français', '🇫🇷'),
  _Language('es', 'Español', '🇪🇸'),
  _Language('de', 'Deutsch', '🇩🇪'),
  _Language('it', 'Italiano', '🇮🇹'),
  _Language('pt', 'Português', '🇵🇹'),
  _Language('ar', 'العربية', '🇸🇦'),
];
