import 'package:flutter/material.dart';

import '../theme/colors.dart';
import '../theme/theme.dart';
import '../theme/typography.dart';

/// Masked password field with show/hide eye toggle.
class PasswordField extends StatefulWidget {
  const PasswordField({
    super.key,
    required this.controller,
    this.label,
    this.placeholder = 'At least 6 characters',
    this.hint = 'Use at least 6 characters.',
    this.errorText,
    this.onChanged,
    this.onSubmitted,
    this.textInputAction,
    this.autofocus = false,
  });

  final TextEditingController controller;
  final String? label;
  final String placeholder;
  final String? hint;
  final String? errorText;
  final ValueChanged<String>? onChanged;
  final ValueChanged<String>? onSubmitted;
  final TextInputAction? textInputAction;
  final bool autofocus;

  @override
  State<PasswordField> createState() => _PasswordFieldState();
}

class _PasswordFieldState extends State<PasswordField> {
  bool _obscured = true;

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    final hasError = widget.errorText != null && widget.errorText!.isNotEmpty;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        if (widget.label != null) ...[
          Text(
            widget.label!,
            style: SatevaTypography.caption.copyWith(color: palette.onSurfaceMuted),
          ),
          const SizedBox(height: SatevaSpacing.sm),
        ],
        TextField(
          controller: widget.controller,
          obscureText: _obscured,
          autofocus: widget.autofocus,
          onChanged: widget.onChanged,
          onSubmitted: widget.onSubmitted,
          textInputAction: widget.textInputAction,
          style: SatevaTypography.body.copyWith(color: palette.onSurface),
          cursorColor: palette.onSurface,
          cursorWidth: 1,
          decoration: InputDecoration(
            hintText: widget.placeholder,
            isDense: true,
            contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 14),
            suffixIcon: GestureDetector(
              onTap: () => setState(() => _obscured = !_obscured),
              behavior: HitTestBehavior.opaque,
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 8),
                child: Icon(
                  _obscured ? Icons.visibility_outlined : Icons.visibility_off_outlined,
                  size: 18,
                  color: palette.onSurfaceMuted,
                ),
              ),
            ),
            suffixIconConstraints: const BoxConstraints(minWidth: 36, minHeight: 36),
            enabledBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(SatevaRadius.control),
              borderSide: BorderSide(
                color: hasError ? palette.onSurface : palette.border,
                width: SatevaSpacing.hairline,
              ),
            ),
            focusedBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(SatevaRadius.control),
              borderSide: BorderSide(
                color: palette.onSurface,
                width: SatevaSpacing.hairline,
              ),
            ),
          ),
        ),
        if (hasError) ...[
          const SizedBox(height: SatevaSpacing.xs),
          Text(
            widget.errorText!,
            style: SatevaTypography.caption.copyWith(color: palette.onSurface),
          ),
        ] else if (widget.hint != null) ...[
          const SizedBox(height: SatevaSpacing.xs),
          Text(
            widget.hint!,
            style: SatevaTypography.captionSm.copyWith(color: palette.onSurfaceMuted),
          ),
        ],
      ],
    );
  }
}
