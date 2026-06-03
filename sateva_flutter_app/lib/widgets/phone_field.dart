import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/colors.dart';
import '../theme/theme.dart';
import '../theme/typography.dart';

/// Country data used in the phone field and country sheet.
class Country {
  const Country({
    required this.code,
    required this.dial,
    required this.flag,
    required this.name,
  });

  final String code;
  final String dial;
  final String flag;
  final String name;
}

const List<Country> kCountries = [
  Country(code: 'US', dial: '+1', flag: '🇺🇸', name: 'United States'),
  Country(code: 'GB', dial: '+44', flag: '🇬🇧', name: 'United Kingdom'),
  Country(code: 'CA', dial: '+1', flag: '🇨🇦', name: 'Canada'),
  Country(code: 'FR', dial: '+33', flag: '🇫🇷', name: 'France'),
  Country(code: 'DE', dial: '+49', flag: '🇩🇪', name: 'Germany'),
  Country(code: 'ES', dial: '+34', flag: '🇪🇸', name: 'Spain'),
  Country(code: 'IT', dial: '+39', flag: '🇮🇹', name: 'Italy'),
  Country(code: 'NL', dial: '+31', flag: '🇳🇱', name: 'Netherlands'),
  Country(code: 'JP', dial: '+81', flag: '🇯🇵', name: 'Japan'),
  Country(code: 'KR', dial: '+82', flag: '🇰🇷', name: 'South Korea'),
  Country(code: 'IN', dial: '+91', flag: '🇮🇳', name: 'India'),
  Country(code: 'BR', dial: '+55', flag: '🇧🇷', name: 'Brazil'),
  Country(code: 'MX', dial: '+52', flag: '🇲🇽', name: 'Mexico'),
  Country(code: 'AU', dial: '+61', flag: '🇦🇺', name: 'Australia'),
  Country(code: 'AE', dial: '+971', flag: '🇦🇪', name: 'United Arab Emirates'),
  Country(code: 'SG', dial: '+65', flag: '🇸🇬', name: 'Singapore'),
];

/// Phone number input with country-code picker button.
///
/// The picker button shows a grayscale flag, dial code, and chevron-down.
/// Tapping it opens the [CountrySheet].
class PhoneField extends StatelessWidget {
  const PhoneField({
    super.key,
    required this.controller,
    required this.country,
    required this.onCountryTap,
    this.label,
    this.placeholder = '555 0142',
    this.errorText,
    this.onChanged,
    this.textInputAction,
  });

  final TextEditingController controller;
  final Country country;
  final VoidCallback onCountryTap;
  final String? label;
  final String placeholder;
  final String? errorText;
  final ValueChanged<String>? onChanged;
  final TextInputAction? textInputAction;

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    final hasError = errorText != null && errorText!.isNotEmpty;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        if (label != null) ...[
          Text(
            label!,
            style: SatevaTypography.caption.copyWith(color: palette.onSurfaceMuted),
          ),
          const SizedBox(height: SatevaSpacing.sm),
        ],
        Container(
          height: 48,
          decoration: BoxDecoration(
            color: palette.surface,
            borderRadius: BorderRadius.circular(SatevaRadius.control),
            border: Border.all(
              color: hasError ? palette.onSurface : palette.border,
              width: SatevaSpacing.hairline,
            ),
          ),
          child: Row(
            children: [
              // Country picker button
              GestureDetector(
                onTap: onCountryTap,
                behavior: HitTestBehavior.opaque,
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      // Grayscale flag
                      ColorFiltered(
                        colorFilter: const ColorFilter.matrix(<double>[
                          0.2126, 0.7152, 0.0722, 0, 0,
                          0.2126, 0.7152, 0.0722, 0, 0,
                          0.2126, 0.7152, 0.0722, 0, 0,
                          0,      0,      0,      1, 0,
                        ]),
                        child: Text(
                          country.flag,
                          style: const TextStyle(fontSize: 18),
                        ),
                      ),
                      const SizedBox(width: 6),
                      Text(
                        country.dial,
                        style: SatevaTypography.body.copyWith(
                          color: palette.onSurface,
                          fontFeatures: SatevaTypography.tnum,
                        ),
                      ),
                      const SizedBox(width: 4),
                      Icon(
                        Icons.keyboard_arrow_down_rounded,
                        size: 14,
                        color: palette.onSurfaceMuted,
                      ),
                    ],
                  ),
                ),
              ),
              // Divider
              Container(
                width: SatevaSpacing.hairline,
                height: 28,
                color: palette.border,
              ),
              // Phone input
              Expanded(
                child: TextField(
                  controller: controller,
                  onChanged: onChanged,
                  keyboardType: TextInputType.phone,
                  textInputAction: textInputAction ?? TextInputAction.next,
                  inputFormatters: [
                    FilteringTextInputFormatter.allow(RegExp(r'[0-9 ]')),
                  ],
                  style: SatevaTypography.body.copyWith(
                    color: palette.onSurface,
                    fontFeatures: SatevaTypography.tnum,
                  ),
                  cursorColor: palette.onSurface,
                  cursorWidth: 1,
                  decoration: InputDecoration(
                    hintText: placeholder,
                    isDense: true,
                    contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 14),
                    border: InputBorder.none,
                    enabledBorder: InputBorder.none,
                    focusedBorder: InputBorder.none,
                    filled: false,
                  ),
                ),
              ),
            ],
          ),
        ),
        if (hasError) ...[
          const SizedBox(height: SatevaSpacing.xs),
          Text(
            errorText!,
            style: SatevaTypography.caption.copyWith(color: palette.onSurface),
          ),
        ],
      ],
    );
  }
}
