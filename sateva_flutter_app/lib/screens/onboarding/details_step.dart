import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';

import '../../l10n/app_localizations.dart';
import '../../theme/colors.dart';
import '../../theme/theme.dart';
import '../../theme/typography.dart';
import '../../widgets/country_sheet.dart';
import '../../widgets/gdpr_dialog.dart';
import '../../widgets/password_field.dart';
import '../../widgets/phone_field.dart';
import '../terms_screen.dart';

class DetailsStep extends StatefulWidget {
  const DetailsStep({
    super.key,
    required this.fullNameCtrl,
    required this.phoneCtrl,
    required this.emailCtrl,
    required this.passwordCtrl,
    required this.country,
    required this.onCountryChanged,
    required this.isLoginMode,
    required this.onLoginModeChanged,
    required this.termsAccepted,
    required this.gdprAccepted,
    required this.onTermsChanged,
    required this.onGdprChanged,
  });

  final TextEditingController fullNameCtrl;
  final TextEditingController phoneCtrl;
  final TextEditingController emailCtrl;
  final TextEditingController passwordCtrl;
  final Country country;
  final ValueChanged<Country> onCountryChanged;
  final bool isLoginMode;
  final ValueChanged<bool> onLoginModeChanged;
  final bool termsAccepted;
  final bool gdprAccepted;
  final ValueChanged<bool> onTermsChanged;
  final ValueChanged<bool> onGdprChanged;

  @override
  State<DetailsStep> createState() => _DetailsStepState();
}

class _DetailsStepState extends State<DetailsStep> {
  late final TapGestureRecognizer _termsRecognizer;
  late final TapGestureRecognizer _gdprRecognizer;
 
  @override
  void initState() {
    super.initState();
    _termsRecognizer = TapGestureRecognizer()
      ..onTap = () {
        Navigator.of(context).push(
          MaterialPageRoute(builder: (_) => const TermsScreen()),
        );
      };
    _gdprRecognizer = TapGestureRecognizer()
      ..onTap = () async {
        final agreed = await GdprDialog.show(context);
        if (agreed == true) {
          widget.onGdprChanged(true);
        }
      };
  }
 
  @override
  void dispose() {
    _termsRecognizer.dispose();
    _gdprRecognizer.dispose();
    super.dispose();
  }
 
  void _openCountrySheet() async {
    final c = await CountrySheet.show(context, widget.country);
    if (c != null) {
      widget.onCountryChanged(c);
    }
  }

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    final l10n = AppLocalizations.of(context)!;

    return SingleChildScrollView(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            widget.isLoginMode ? l10n.loginToContinue : l10n.yourDetails,
            style: SatevaTypography.headingMd.copyWith(color: palette.onSurface),
          ),
          const SizedBox(height: 6),
          Text(
            widget.isLoginMode ? l10n.enterCredentials : l10n.createYourAccount,
            style: SatevaTypography.caption.copyWith(color: palette.onSurfaceMuted),
          ),
          const SizedBox(height: 18),
          if (!widget.isLoginMode) ...[
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  l10n.fullName,
                  style: SatevaTypography.caption.copyWith(color: palette.onSurfaceMuted),
                ),
                const SizedBox(height: SatevaSpacing.sm),
                TextField(
                  controller: widget.fullNameCtrl,
                  keyboardType: TextInputType.name,
                  textInputAction: TextInputAction.next,
                  style: SatevaTypography.body.copyWith(color: palette.onSurface),
                  cursorColor: palette.onSurface,
                  cursorWidth: 1,
                  decoration: InputDecoration(
                    hintText: 'John Doe',
                    isDense: true,
                    contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 14),
                    enabledBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(SatevaRadius.control),
                      borderSide: BorderSide(
                        color: palette.border,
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
              ],
            ),
            const SizedBox(height: 14),
          ],
          PhoneField(
            controller: widget.phoneCtrl,
            country: widget.country,
            onCountryTap: _openCountrySheet,
            label: l10n.phoneNumber,
          ),
          if (!widget.isLoginMode) ...[
            const SizedBox(height: 14),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  l10n.email,
                  style: SatevaTypography.caption.copyWith(color: palette.onSurfaceMuted),
                ),
                const SizedBox(height: SatevaSpacing.sm),
                TextField(
                  controller: widget.emailCtrl,
                  keyboardType: TextInputType.emailAddress,
                  textInputAction: TextInputAction.next,
                  style: SatevaTypography.body.copyWith(color: palette.onSurface),
                  cursorColor: palette.onSurface,
                  cursorWidth: 1,
                  decoration: InputDecoration(
                    hintText: 'you@email.com',
                    isDense: true,
                    contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 14),
                    enabledBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(SatevaRadius.control),
                      borderSide: BorderSide(
                        color: palette.border,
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
              ],
            ),
          ],
          const SizedBox(height: 14),
          PasswordField(
            controller: widget.passwordCtrl,
            label: l10n.password,
            textInputAction: TextInputAction.done,
          ),
          if (!widget.isLoginMode) ...[
            const SizedBox(height: 16),
            // Terms Checkbox
            GestureDetector(
              onTap: () => widget.onTermsChanged(!widget.termsAccepted),
              behavior: HitTestBehavior.opaque,
              child: Row(
                children: [
                  Container(
                    width: 20,
                    height: 20,
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(4),
                      border: Border.all(
                        color: widget.termsAccepted ? Colors.transparent : palette.border,
                        width: SatevaSpacing.hairline,
                      ),
                      color: widget.termsAccepted ? palette.inverse : Colors.transparent,
                    ),
                    child: widget.termsAccepted
                        ? Icon(Icons.check_rounded, size: 14, color: palette.onInverse)
                        : null,
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text.rich(
                      TextSpan(
                        style: SatevaTypography.caption.copyWith(color: palette.onSurfaceMuted),
                        children: [
                          TextSpan(text: l10n.iAgreeToThe),
                          TextSpan(
                            text: l10n.termsAndConditionsLower,
                            style: SatevaTypography.caption.copyWith(
                              color: palette.onSurface,
                              decoration: TextDecoration.underline,
                            ),
                            recognizer: _termsRecognizer,
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 12),
            // GDPR Checkbox
            GestureDetector(
              onTap: () => widget.onGdprChanged(!widget.gdprAccepted),
              behavior: HitTestBehavior.opaque,
              child: Row(
                children: [
                  Container(
                    width: 20,
                    height: 20,
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(4),
                      border: Border.all(
                        color: widget.gdprAccepted ? Colors.transparent : palette.border,
                        width: SatevaSpacing.hairline,
                      ),
                      color: widget.gdprAccepted ? palette.inverse : Colors.transparent,
                    ),
                    child: widget.gdprAccepted
                        ? Icon(Icons.check_rounded, size: 14, color: palette.onInverse)
                        : null,
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text.rich(
                      TextSpan(
                        style: SatevaTypography.caption.copyWith(color: palette.onSurfaceMuted),
                        children: [
                          TextSpan(text: l10n.iAgreeToThe),
                          TextSpan(
                            text: l10n.gdprAgree,
                            style: SatevaTypography.caption.copyWith(
                              color: palette.onSurface,
                              decoration: TextDecoration.underline,
                            ),
                            recognizer: _gdprRecognizer,
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
          const SizedBox(height: 20),
          Center(
            child: TextButton(
              onPressed: () => widget.onLoginModeChanged(!widget.isLoginMode),
              style: TextButton.styleFrom(
                splashFactory: NoSplash.splashFactory,
                foregroundColor: palette.inverse,
              ),
              child: Text(
                widget.isLoginMode ? l10n.dontHaveAccount : l10n.alreadyHaveAccount,
                style: SatevaTypography.bodySm.copyWith(
                  fontWeight: SatevaTypography.semiBold,
                  decoration: TextDecoration.underline,
                ),
              ),
            ),
          ),
          // Extra bottom padding so the last field isn't hidden behind the button
          const SizedBox(height: 80),
        ],
      ),
    );
  }
}
