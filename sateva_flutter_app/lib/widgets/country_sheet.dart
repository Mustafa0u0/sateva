import 'package:flutter/material.dart';

import '../theme/colors.dart';
import '../theme/theme.dart';
import '../theme/typography.dart';
import '../l10n/app_localizations.dart';
import 'phone_field.dart';
import 'sateva_bottom_sheet.dart';

/// Searchable bottom sheet for selecting a country (dial code).
class CountrySheet extends StatefulWidget {
  const CountrySheet({
    super.key,
    required this.current,
    required this.onPick,
  });

  final Country current;
  final ValueChanged<Country> onPick;

  static Future<Country?> show(BuildContext context, Country current) {
    return SatevaBottomSheet.show<Country>(
      context: context,
      builder: (_) => CountrySheet(
        current: current,
        onPick: (c) => Navigator.of(context).pop(c),
      ),
    );
  }

  @override
  State<CountrySheet> createState() => _CountrySheetState();
}

class _CountrySheetState extends State<CountrySheet> {
  final _searchCtrl = TextEditingController();
  String _query = '';

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  List<Country> get _filtered {
    final q = _query.trim().toLowerCase();
    if (q.isEmpty) return kCountries;
    return kCountries
        .where((c) => '${c.name} ${c.dial} ${c.code}'.toLowerCase().contains(q))
        .toList();
  }

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    final l10n = AppLocalizations.of(context)!;
    final list = _filtered;

    return SatevaBottomSheet(
      title: l10n.selectCountry,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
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
                      hintText: l10n.searchCountryCode,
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
          const SizedBox(height: 8),
          // Country list
          ConstrainedBox(
            constraints: const BoxConstraints(maxHeight: 320),
            child: ListView.builder(
              shrinkWrap: true,
              itemCount: list.isEmpty ? 1 : list.length,
              itemBuilder: (context, i) {
                if (list.isEmpty) {
                  return Padding(
                    padding: const EdgeInsets.symmetric(vertical: 18, horizontal: 4),
                    child: Text(
                      l10n.noMatchesFor(_query),
                      style: SatevaTypography.caption.copyWith(color: palette.onSurfaceMuted),
                    ),
                  );
                }
                final c = list[i];
                final selected = c.code == widget.current.code;
                return InkWell(
                  onTap: () => widget.onPick(c),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(vertical: 12),
                    child: Row(
                      children: [
                        // Grayscale flag
                        ColorFiltered(
                          colorFilter: const ColorFilter.matrix(<double>[
                            0.2126, 0.7152, 0.0722, 0, 0,
                            0.2126, 0.7152, 0.0722, 0, 0,
                            0.2126, 0.7152, 0.0722, 0, 0,
                            0,      0,      0,      1, 0,
                          ]),
                          child: Text(c.flag, style: const TextStyle(fontSize: 20)),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Text(
                            c.name,
                            style: SatevaTypography.body.copyWith(color: palette.onSurface),
                          ),
                        ),
                        Text(
                          c.dial,
                          style: SatevaTypography.caption.copyWith(
                            color: palette.onSurfaceMuted,
                            fontFeatures: SatevaTypography.tnum,
                          ),
                        ),
                        if (selected) ...[
                          const SizedBox(width: 8),
                          Icon(Icons.check_rounded, size: 15, color: palette.onSurface),
                        ],
                      ],
                    ),
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}
