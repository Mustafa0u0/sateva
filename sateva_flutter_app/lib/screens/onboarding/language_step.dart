import 'package:flutter/material.dart';

import '../../theme/colors.dart';
import '../../theme/theme.dart';
import '../../theme/typography.dart';

class Language {
  const Language(this.code, this.native, this.name);
  final String code;
  final String native;
  final String name;
}

const List<Language> kLanguages = [
  Language('en', 'English', 'English'),
  Language('es', 'Español', 'Spanish'),
  Language('fr', 'Français', 'French'),
  Language('de', 'Deutsch', 'German'),
  Language('it', 'Italiano', 'Italian'),
  Language('pt', 'Português', 'Portuguese'),
  Language('nl', 'Nederlands', 'Dutch'),
  Language('ja', '日本語', 'Japanese'),
  Language('ko', '한국어', 'Korean'),
  Language('zh', '中文', 'Chinese'),
  Language('ar', 'العربية', 'Arabic'),
  Language('hi', 'हिन्दी', 'Hindi'),
  Language('ru', 'Русский', 'Russian'),
];

class LanguageStep extends StatefulWidget {
  const LanguageStep({
    super.key,
    required this.selectedCode,
    required this.onSelected,
  });

  final String selectedCode;
  final ValueChanged<String> onSelected;

  @override
  State<LanguageStep> createState() => _LanguageStepState();
}

class _LanguageStepState extends State<LanguageStep> {
  final _searchCtrl = TextEditingController();
  String _query = '';

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  List<Language> get _filtered {
    final q = _query.trim().toLowerCase();
    if (q.isEmpty) return kLanguages;
    return kLanguages
        .where((l) => '${l.native} ${l.name}'.toLowerCase().contains(q))
        .toList();
  }

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    final list = _filtered;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(
          'Choose your language',
          style: SatevaTypography.headingMd.copyWith(color: palette.onSurface),
        ),
        const SizedBox(height: 6),
        Text(
          'You can change this later in Account',
          style: SatevaTypography.caption.copyWith(color: palette.onSurfaceMuted),
        ),
        const SizedBox(height: 16),
        // Search field
        Container(
          height: 44,
          decoration: BoxDecoration(
            color: palette.surface,
            borderRadius: BorderRadius.circular(SatevaRadius.control),
          ),
          child: Row(
            children: [
              const SizedBox(width: 12),
              Icon(Icons.search_rounded, size: 16, color: palette.onSurfaceMuted),
              const SizedBox(width: 8),
              Expanded(
                child: TextField(
                  controller: _searchCtrl,
                  onChanged: (v) => setState(() => _query = v),
                  style: SatevaTypography.body.copyWith(color: palette.onSurface),
                  cursorColor: palette.onSurface,
                  cursorWidth: 1,
                  decoration: InputDecoration(
                    hintText: 'Search language',
                    border: InputBorder.none,
                    enabledBorder: InputBorder.none,
                    focusedBorder: InputBorder.none,
                    isDense: true,
                    contentPadding: const EdgeInsets.symmetric(vertical: 12),
                    filled: false,
                  ),
                ),
              ),
              if (_query.isNotEmpty)
                GestureDetector(
                  onTap: () {
                    _searchCtrl.clear();
                    setState(() => _query = '');
                  },
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 8),
                    child: Icon(Icons.close_rounded, size: 14, color: palette.onSurfaceMuted),
                  ),
                ),
              const SizedBox(width: 4),
            ],
          ),
        ),
        const SizedBox(height: 14),
        // List
        Expanded(
          child: list.isEmpty
              ? Center(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(Icons.search_rounded, size: 30, color: palette.onSurface),
                      const SizedBox(height: 10),
                      Text(
                        'No languages match your search',
                        style: SatevaTypography.caption.copyWith(color: palette.onSurfaceMuted),
                      ),
                    ],
                  ),
                )
              : ListView.separated(
                  padding: const EdgeInsets.only(bottom: 24),
                  itemCount: list.length,
                  separatorBuilder: (_, _) => const SizedBox(height: 10),
                  itemBuilder: (context, i) {
                    final l = list[i];
                    final selected = l.code == widget.selectedCode;
                    return GestureDetector(
                      onTap: () => widget.onSelected(l.code),
                      behavior: HitTestBehavior.opaque,
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                        decoration: BoxDecoration(
                          color: selected ? palette.surface : Colors.transparent,
                          borderRadius: BorderRadius.circular(SatevaRadius.card),
                          border: Border.all(
                            color: selected ? palette.border : Colors.transparent,
                            width: SatevaSpacing.hairline,
                          ),
                        ),
                        child: Row(
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    l.native,
                                    style: SatevaTypography.bodyMedium.copyWith(
                                      color: palette.onSurface,
                                    ),
                                  ),
                                  const SizedBox(height: 2),
                                  Text(
                                    l.name,
                                    style: SatevaTypography.caption.copyWith(
                                      color: palette.onSurfaceMuted,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            Container(
                              width: 20,
                              height: 20,
                              decoration: BoxDecoration(
                                shape: BoxShape.circle,
                                border: Border.all(
                                  color: selected ? Colors.transparent : palette.border,
                                  width: SatevaSpacing.hairline,
                                ),
                                color: selected ? palette.inverse : Colors.transparent,
                              ),
                              child: selected
                                  ? Icon(Icons.check_rounded, size: 14, color: palette.onInverse)
                                  : null,
                            ),
                          ],
                        ),
                      ),
                    );
                  },
                ),
        ),
      ],
    );
  }
}
