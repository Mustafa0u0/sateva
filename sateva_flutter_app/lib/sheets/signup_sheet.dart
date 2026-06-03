import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';

import '../app_state.dart';
import '../models/plan.dart';
import '../theme/colors.dart';
import '../theme/theme.dart';
import '../theme/typography.dart';
import '../widgets/country_sheet.dart';
import '../widgets/password_field.dart';
import '../widgets/phone_field.dart';
import '../widgets/sateva_bottom_sheet.dart';
import '../widgets/sateva_button.dart';
import '../screens/terms_screen.dart';
import '../l10n/app_localizations.dart';
import '../widgets/gdpr_dialog.dart';

class SignupSheet extends StatefulWidget {
  const SignupSheet({super.key, required this.plan});

  final Plan plan;

  static Future<bool?> show(BuildContext context, Plan plan) {
    return SatevaBottomSheet.show<bool>(
      context: context,
      builder: (_) => SignupSheet(plan: plan),
    );
  }

  @override
  State<SignupSheet> createState() => _SignupSheetState();
}

class _SignupSheetState extends State<SignupSheet> {
  Country _country = kCountries.first;
  final _nameCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();
  final _passwordCtrl = TextEditingController();
  bool _termsAccepted = false;
  bool _gdprAccepted = false;
  bool _busy = false;
  String? _error;
  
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
          setState(() {
            _gdprAccepted = true;
          });
        }
      };
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _emailCtrl.dispose();
    _phoneCtrl.dispose();
    _passwordCtrl.dispose();
    _termsRecognizer.dispose();
    _gdprRecognizer.dispose();
    super.dispose();
  }

  String _formatDuration(int seconds) {
    if (seconds <= 0) return '';
    final hours = seconds ~/ 3600;
    if (hours >= 24) return '${hours ~/ 24}d';
    if (hours > 0) return '${hours}h';
    return '${seconds ~/ 60}m';
  }

  String _formatBytes(int? bytes) {
    if (bytes == null || bytes <= 0) return '';
    var size = bytes.toDouble();
    var idx = 0;
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    while (size >= 1024 && idx < units.length - 1) {
      size /= 1024;
      idx++;
    }
    final p = size >= 100 ? 0 : (size >= 10 ? 1 : 2);
    return '${size.toStringAsFixed(p)} ${units[idx]}';
  }

  Future<void> _submit() async {
    final name = _nameCtrl.text.trim();
    final email = _emailCtrl.text.trim();
    final phone = _phoneCtrl.text.trim();
    final pw = _passwordCtrl.text;
    if (name.isEmpty || !email.contains('@') || phone.length < 6 || pw.length < 6 || !_termsAccepted || !_gdprAccepted) return;

    setState(() {
      _busy = true;
      _error = null;
    });

    try {
      final state = AppStateScope.read(context);
      final payload = await state.devicePayload.build();
      final loc = await state.location.getPayload();

      // Quick register
      await state.auth.register({
        'full_name': name,
        'email': email,
        'phone': '${_country.dial}$phone',
        'pin': pw,
        'preferred_language': state.locale,
        'consents': {
          'terms_accepted': true,
          'privacy_accepted': true,
          'location_accepted': loc != null,
        },
        'device': payload,
        if (loc != null) 'location': loc,
      });

      // Login
      final session = await state.auth.login({
        'phone': '${_country.dial}$phone',
        'pin': pw,
        'device': payload,
        if (loc != null) 'location': loc,
      });

      await state.signIn(session);
      
      if (mounted) Navigator.of(context).pop(true);
    } catch (e) {
      if (mounted) {
        setState(() {
          _error = AppLocalizations.of(context)!.couldNotCreateAccount;
          _busy = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    final l10n = AppLocalizations.of(context)!;
    final canSubmit = _nameCtrl.text.trim().isNotEmpty && _emailCtrl.text.contains('@') && _phoneCtrl.text.trim().length >= 6 && _passwordCtrl.text.length >= 6 && _termsAccepted && _gdprAccepted;

    final dataStr = _formatBytes(widget.plan.bytesQuota);
    final durStr = _formatDuration(widget.plan.validitySeconds);
    final priceStr = '${widget.plan.currency} ${widget.plan.price.toStringAsFixed(2)}';

    return SatevaBottomSheet(
      title: l10n.signUpToContinue,
      child: SingleChildScrollView(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisSize: MainAxisSize.min,
          children: [
            // Plan summary
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              decoration: BoxDecoration(
                color: palette.surface,
                borderRadius: BorderRadius.circular(SatevaRadius.card),
                border: Border.all(color: palette.border, width: SatevaSpacing.hairline),
              ),
              child: Row(
                children: [
                  Icon(Icons.bolt_rounded, size: 20, color: palette.onSurface),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      '$dataStr · $durStr',
                      style: SatevaTypography.bodyMedium.copyWith(color: palette.onSurface),
                    ),
                  ),
                  Text(
                    priceStr,
                    style: SatevaTypography.body.copyWith(
                      color: palette.onSurfaceMuted,
                      fontFeatures: SatevaTypography.tnum,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: SatevaSpacing.md),
            // Full Name
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  l10n.fullName,
                  style: SatevaTypography.caption.copyWith(color: palette.onSurfaceMuted),
                ),
                const SizedBox(height: SatevaSpacing.sm),
                TextField(
                  controller: _nameCtrl,
                  keyboardType: TextInputType.name,
                  textInputAction: TextInputAction.next,
                  style: SatevaTypography.body.copyWith(color: palette.onSurface),
                  cursorColor: palette.onSurface,
                  cursorWidth: 1,
                  onChanged: (_) => setState(() {}),
                  decoration: InputDecoration(
                    hintText: 'John Doe',
                    isDense: true,
                    contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 14),
                    filled: true,
                    fillColor: palette.surface,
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
            const SizedBox(height: SatevaSpacing.md),
            // Email
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  l10n.email,
                  style: SatevaTypography.caption.copyWith(color: palette.onSurfaceMuted),
                ),
                const SizedBox(height: SatevaSpacing.sm),
                TextField(
                  controller: _emailCtrl,
                  keyboardType: TextInputType.emailAddress,
                  textInputAction: TextInputAction.next,
                  style: SatevaTypography.body.copyWith(color: palette.onSurface),
                  cursorColor: palette.onSurface,
                  cursorWidth: 1,
                  onChanged: (_) => setState(() {}),
                  decoration: InputDecoration(
                    hintText: 'you@email.com',
                    isDense: true,
                    contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 14),
                    filled: true,
                    fillColor: palette.surface,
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
            const SizedBox(height: SatevaSpacing.md),
            PhoneField(
              controller: _phoneCtrl,
              country: _country,
              onCountryTap: () async {
                final c = await CountrySheet.show(context, _country);
                if (c != null) setState(() => _country = c);
              },
              label: l10n.phoneNumber,
              onChanged: (_) => setState(() {}),
            ),
            const SizedBox(height: SatevaSpacing.md),
            PasswordField(
              controller: _passwordCtrl,
              label: l10n.password,
              onChanged: (_) => setState(() {}),
            ),
            const SizedBox(height: SatevaSpacing.md),
            GestureDetector(
              onTap: () => setState(() => _termsAccepted = !_termsAccepted),
              behavior: HitTestBehavior.opaque,
              child: Row(
                children: [
                  Container(
                    width: 20,
                    height: 20,
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(4),
                      border: Border.all(
                        color: _termsAccepted ? Colors.transparent : palette.border,
                        width: SatevaSpacing.hairline,
                      ),
                      color: _termsAccepted ? palette.inverse : Colors.transparent,
                    ),
                    child: _termsAccepted ? Icon(Icons.check_rounded, size: 14, color: palette.onInverse) : null,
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
            GestureDetector(
              onTap: () => setState(() => _gdprAccepted = !_gdprAccepted),
              behavior: HitTestBehavior.opaque,
              child: Row(
                children: [
                  Container(
                    width: 20,
                    height: 20,
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(4),
                      border: Border.all(
                        color: _gdprAccepted ? Colors.transparent : palette.border,
                        width: SatevaSpacing.hairline,
                      ),
                      color: _gdprAccepted ? palette.inverse : Colors.transparent,
                    ),
                    child: _gdprAccepted ? Icon(Icons.check_rounded, size: 14, color: palette.onInverse) : null,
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
            if (_error != null) ...[
              const SizedBox(height: SatevaSpacing.sm),
              Text(
                _error!,
                style: SatevaTypography.caption.copyWith(color: palette.onSurface),
              ),
            ],
            const SizedBox(height: SatevaSpacing.lg),
            SatevaButton(
              label: l10n.continueToPaypal,
              busy: _busy,
              onPressed: canSubmit ? _submit : null,
            ),
          ],
        ),
      ),
    );
  }
}
