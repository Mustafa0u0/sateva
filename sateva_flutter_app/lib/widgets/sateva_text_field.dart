import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/colors.dart';
import '../theme/theme.dart';
import '../theme/typography.dart';

class SatevaTextField extends StatelessWidget {
  const SatevaTextField({
    super.key,
    this.controller,
    this.label,
    this.hint,
    this.errorText,
    this.helperText,
    this.keyboardType,
    this.inputFormatters,
    this.obscureText = false,
    this.autofocus = false,
    this.enabled = true,
    this.onChanged,
    this.onSubmitted,
    this.textInputAction,
    this.maxLength,
    this.prefix,
    this.suffix,
  });

  final TextEditingController? controller;
  final String? label;
  final String? hint;
  final String? errorText;
  final String? helperText;
  final TextInputType? keyboardType;
  final List<TextInputFormatter>? inputFormatters;
  final bool obscureText;
  final bool autofocus;
  final bool enabled;
  final ValueChanged<String>? onChanged;
  final ValueChanged<String>? onSubmitted;
  final TextInputAction? textInputAction;
  final int? maxLength;
  final Widget? prefix;
  final Widget? suffix;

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
          const SizedBox(height: SatevaSpacing.xs),
        ],
        TextField(
          controller: controller,
          keyboardType: keyboardType,
          inputFormatters: inputFormatters,
          obscureText: obscureText,
          autofocus: autofocus,
          enabled: enabled,
          onChanged: onChanged,
          onSubmitted: onSubmitted,
          textInputAction: textInputAction,
          maxLength: maxLength,
          style: SatevaTypography.body.copyWith(color: palette.onSurface),
          cursorColor: palette.onSurface,
          cursorWidth: 1,
          decoration: InputDecoration(
            hintText: hint,
            counterText: '',
            prefixIcon: prefix,
            suffixIcon: suffix,
            errorBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(SatevaRadius.control),
              borderSide: BorderSide(color: palette.onSurface, width: SatevaSpacing.hairline),
            ),
            enabledBorder: hasError
                ? OutlineInputBorder(
                    borderRadius: BorderRadius.circular(SatevaRadius.control),
                    borderSide: BorderSide(color: palette.onSurface, width: SatevaSpacing.hairline),
                  )
                : null,
          ),
        ),
        if (hasError) ...[
          const SizedBox(height: SatevaSpacing.xs),
          Text(
            errorText!,
            style: SatevaTypography.caption.copyWith(color: palette.onSurface),
          ),
        ] else if (helperText != null) ...[
          const SizedBox(height: SatevaSpacing.xs),
          Text(
            helperText!,
            style: SatevaTypography.caption.copyWith(color: palette.onSurfaceMuted),
          ),
        ],
      ],
    );
  }
}
