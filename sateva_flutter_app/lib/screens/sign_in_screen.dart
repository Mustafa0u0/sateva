import 'dart:math' as math;

import 'package:flutter/material.dart';
import '../l10n/app_localizations.dart';

import '../app_state.dart';
import '../services/haptics.dart';
import '../theme/colors.dart';
import '../theme/theme.dart';
import '../theme/typography.dart';
import '../widgets/country_sheet.dart';
import '../widgets/language_picker.dart';
import '../widgets/password_field.dart';
import '../widgets/phone_field.dart';
import '../widgets/sateva_button.dart';
import '../widgets/sateva_logo.dart';
import '../widgets/sateva_scaffold.dart';

class SignInScreen extends StatefulWidget {
  const SignInScreen({super.key, this.onBrowsePlans});

  final VoidCallback? onBrowsePlans;

  @override
  State<SignInScreen> createState() => _SignInScreenState();
}

class _SignInScreenState extends State<SignInScreen> with TickerProviderStateMixin {
  Country _country = kCountries.first;
  final _phoneCtrl = TextEditingController();
  final _passwordCtrl = TextEditingController();
  
  bool _busy = false;
  String? _error;
  
  late final AnimationController _shakeCtrl;
  
  @override
  void initState() {
    super.initState();
    _shakeCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 300),
    );
  }

  @override
  void dispose() {
    _phoneCtrl.dispose();
    _passwordCtrl.dispose();
    _shakeCtrl.dispose();
    super.dispose();
  }

  void _openCountrySheet() async {
    final c = await CountrySheet.show(context, _country);
    if (c != null) {
      setState(() => _country = c);
    }
  }

  Future<void> _submit() async {
    final phone = _phoneCtrl.text.trim();
    final pw = _passwordCtrl.text;
    if (phone.length < 6 || pw.length < 6) return;

    setState(() {
      _busy = true;
      _error = null;
    });

    try {
      final state = AppStateScope.read(context);
      final payload = await state.devicePayload.build();
      final loc = await state.location.getPayload();

      final session = await state.auth.login({
        'phone': '${_country.dial}$phone',
        'pin': pw, // Backend expects pin
        'device': payload,
        if (loc != null) 'location': loc,
      });

      await state.signIn(session);
      if (mounted) Navigator.of(context).pop();
    } catch (e) {
      if (mounted) {
        final l10n = AppLocalizations.of(context)!;
        setState(() {
          _error = l10n.incorrectPassword;
          _busy = false;
        });
        _shakeCtrl.forward(from: 0);
        Haptics.error(context);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    final l10n = AppLocalizations.of(context)!;
    final canSubmit = _phoneCtrl.text.trim().length >= 6 && _passwordCtrl.text.length >= 6;

    return SatevaScaffold(
      appBar: AppBar(
        leading: IconButton(
          icon: Icon(Icons.arrow_back_rounded, color: palette.onSurface),
          onPressed: () => Navigator.of(context).pop(),
        ),
        title: const SatevaLogo(),
        centerTitle: true,
        actions: const [
          LanguagePicker(),
          SizedBox(width: 8),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.symmetric(horizontal: SatevaSpacing.s24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const SizedBox(height: SatevaSpacing.s32),
            Text(
              l10n.welcomeBack,
              style: SatevaTypography.display.copyWith(color: palette.onSurface),
            ),
            const SizedBox(height: 8),
            Text(
              l10n.enterPhoneAndPassword,
              style: SatevaTypography.caption.copyWith(color: palette.onSurfaceMuted),
            ),
            const SizedBox(height: SatevaSpacing.s32),
            PhoneField(
              controller: _phoneCtrl,
              country: _country,
              onCountryTap: _openCountrySheet,
              label: l10n.phoneNumber,
              onChanged: (_) => setState(() {}),
            ),
            const SizedBox(height: SatevaSpacing.s24),
            AnimatedBuilder(
              animation: _shakeCtrl,
              builder: (context, child) {
                // Shake 6px left/right
                final t = _shakeCtrl.value;
                final offset = t == 0 || t == 1 ? 0.0 : 6 * math.sin(t * 6 * 3.14159);
                return Transform.translate(
                  offset: Offset(offset, 0),
                  child: child,
                );
              },
              child: PasswordField(
                controller: _passwordCtrl,
                label: l10n.password,
                errorText: _error,
                onChanged: (_) => setState(() => _error = null),
                onSubmitted: (_) {
                  if (canSubmit) _submit();
                },
              ),
            ),
            const SizedBox(height: SatevaSpacing.s32),
            SatevaButton(
              label: l10n.signIn,
              busy: _busy,
              onPressed: canSubmit ? _submit : null,
            ),
            const SizedBox(height: SatevaSpacing.s24),
            Center(
              child: GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTap: () {
                  if (widget.onBrowsePlans != null) {
                    widget.onBrowsePlans!();
                  } else {
                    Navigator.of(context).pop();
                  }
                },
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: 8),
                  child: Text.rich(
                    TextSpan(
                      style: SatevaTypography.caption.copyWith(color: palette.onSurfaceMuted),
                      children: [
                        TextSpan(text: l10n.newHere),
                        TextSpan(
                          text: l10n.browsePlans,
                          style: SatevaTypography.caption.copyWith(
                            color: palette.onSurface,
                            decoration: TextDecoration.underline,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
