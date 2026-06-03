import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';

import '../../api/api_client.dart';
import '../../app_state.dart';
import '../../models/plan.dart';
import '../../services/haptics.dart';
import '../../services/purchase_flow.dart';
import '../../theme/colors.dart';
import '../../theme/theme.dart';
import '../../theme/typography.dart';
import '../../widgets/sateva_button.dart';
import '../../widgets/sateva_logo.dart';
import '../../widgets/sateva_scaffold.dart';
import '../../l10n/app_localizations.dart';

class RegisteringScreen extends StatefulWidget {
  const RegisteringScreen({
    super.key,
    required this.plan,
    required this.fullName,
    required this.phone,
    required this.email,
    required this.password,
    required this.language,
    required this.locationGranted,
    required this.onFinish,
  });

  final Plan plan;
  final String fullName;
  final String phone;
  final String email;
  final String password;
  final String language;
  final bool locationGranted;
  final VoidCallback onFinish;

  @override
  State<RegisteringScreen> createState() => _RegisteringScreenState();
}

class _RegisteringScreenState extends State<RegisteringScreen>
    with TickerProviderStateMixin {
  int _step = 0;
  String? _error;
  late final AnimationController _ringCtrl;

  @override
  void initState() {
    super.initState();
    _ringCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 3280), // ~820ms per step
    );
    WidgetsBinding.instance.addPostFrameCallback((_) => _runSequence());
  }

  @override
  void dispose() {
    _ringCtrl.dispose();
    super.dispose();
  }

  Future<void> _runSequence() async {
    final state = AppStateScope.read(context);
    final l10n = AppLocalizations.of(context)!;
    final bool alreadyAuth = state.isAuthenticated;

    if (alreadyAuth) {
      _ringCtrl.forward(from: 0.5);
      if (mounted) {
        setState(() => _step = 2);
      }
    } else {
      _ringCtrl.forward();
    }

    try {
      final devicePayload = await state.devicePayload.build();
      Map<String, dynamic>? locationPayload;
      if (widget.locationGranted) {
        locationPayload = await state.location.getPayload();
      }

      if (!alreadyAuth) {
        // Step 0: Creating account
        if (!mounted) return;
        setState(() => _step = 0);

        await state.auth.register({
          'full_name': widget.fullName.isEmpty ? l10n.user : widget.fullName,
          'phone': widget.phone,
          'email': widget.email,
          'pin': widget.password, // Backend still expects 'pin'
          'preferred_language': widget.language,
          'consents': {
            'terms_accepted': true,
            'privacy_accepted': true,
            'location_accepted': widget.locationGranted,
          },
          'device': devicePayload,
          if (locationPayload != null) 'location': locationPayload,
        });

        // Step 1: Signing in
        if (!mounted) return;
        setState(() => _step = 1);
        Haptics.tick(context);

        final session = await state.auth.login({
          'phone': widget.phone,
          'pin': widget.password,
          'device': devicePayload,
          if (locationPayload != null) 'location': locationPayload,
        });
        await state.signIn(session);
      }

      // Step 2: Starting payment (PayPal redirect)
      if (!mounted) return;
      setState(() => _step = 2);
      Haptics.tick(context);

      // Create PayPal order and open PayPal in external browser.
      // The user will complete payment there, then the deep-link return
      // (satevaflutter://payments/paypal/return) will bring them back.
      // Shell._attachDeepLinks() picks it up and launches SetupProgressScreen.
      final flow = PurchaseFlow(state);
      await flow.startPurchase(widget.plan);

      // Step 3: Waiting for PayPal return — mark onboarding done so when
      // the app relaunches from the deep link, it goes to Shell (not onboarding).
      if (!mounted) return;
      setState(() => _step = 3);
      Haptics.tick(context);

      // Mark onboarding done and navigate to Shell.
      // When PayPal redirects back, Shell's deep-link listener will
      // detect the pending purchase and launch SetupProgressScreen
      // which handles: capture → voucher → VPN profile → activate → connect.
      await state.markOnboardingDone();

      // Small delay to let the user see the progress ring advance.
      await Future<void>.delayed(const Duration(milliseconds: 600));

      if (!mounted) return;
      setState(() => _step = 4);
      Haptics.success(context);

      await Future<void>.delayed(const Duration(milliseconds: 700));
      if (!mounted) return;
      widget.onFinish();
    } on ApiException catch (e) {
      if (!mounted) return;
      _ringCtrl.stop();
      setState(() {
        _error = e.message;
      });
      Haptics.error(context);
    } catch (e) {
      if (!mounted) return;
      _ringCtrl.stop();
      setState(() {
        _error = AppLocalizations.of(context)!.somethingWentWrong;
      });
      Haptics.error(context);
    }
  }

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    final l10n = AppLocalizations.of(context)!;
    final steps = [
      l10n.stepCreatingAccount,
      l10n.stepSigningIn,
      l10n.stepStartingPayment,
      l10n.stepRedirectingToPaypal,
    ];

    return SatevaScaffold(
      appBar: AppBar(
        automaticallyImplyLeading: false,
        title: const SatevaLogo(),
        centerTitle: false,
      ),
      body: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            SizedBox(
              width: 84,
              height: 84,
              child: Stack(
                alignment: Alignment.center,
                children: [
                  AnimatedBuilder(
                    animation: _ringCtrl,
                    builder: (context, _) => CustomPaint(
                      size: const Size(84, 84),
                      painter: _RegRingPainter(
                        progress: _ringCtrl.value,
                        trackColor: palette.border,
                        fillColor: palette.onSurface,
                      ),
                    ),
                  ),
                  if (_step >= 4)
                    Icon(Icons.check_rounded, size: 28, color: palette.onSurface)
                        .animate()
                        .scale(
                          duration: const Duration(milliseconds: 300),
                          curve: Curves.easeOutBack,
                        ),
                ],
              ),
            ),
            const SizedBox(height: 28),
            SizedBox(
              width: 220,
              child: Column(
                children: List.generate(steps.length, (i) {
                  final status = i < _step
                      ? 'done'
                      : (i == _step && _error == null
                          ? 'inprogress'
                          : 'pending');
                  return _Row(
                    label: steps[i],
                    status: status,
                    hasError: i == _step && _error != null,
                  );
                }),
              ),
            ),
            if (_error != null) ...[
              const SizedBox(height: 24),
              Text(
                _error!,
                style: SatevaTypography.caption.copyWith(color: palette.onSurface),
              ),
              const SizedBox(height: 16),
              SatevaButton(
                label: l10n.retry,
                size: SatevaButtonSize.sm,
                fullWidth: false,
                variant: SatevaButtonVariant.ghost,
                onPressed: _runSequence,
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _RegRingPainter extends CustomPainter {
  _RegRingPainter({
    required this.progress,
    required this.trackColor,
    required this.fillColor,
  });

  final double progress;
  final Color trackColor;
  final Color fillColor;

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);
    final radius = size.width / 2 - 1;

    // Track
    canvas.drawCircle(
      center,
      radius,
      Paint()
        ..color = trackColor
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2,
    );

    // Fill
    final arc = progress.clamp(0.0, 1.0) * 2 * math.pi;
    if (arc > 0) {
      canvas.drawArc(
        Rect.fromCircle(center: center, radius: radius),
        -math.pi / 2,
        arc,
        false,
        Paint()
          ..color = fillColor
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2
          ..strokeCap = StrokeCap.round,
      );
    }
  }

  @override
  bool shouldRepaint(covariant _RegRingPainter old) =>
      old.progress != progress ||
      old.trackColor != trackColor ||
      old.fillColor != fillColor;
}

class _Row extends StatefulWidget {
  const _Row({required this.label, required this.status, required this.hasError});

  final String label;
  final String status;
  final bool hasError;

  @override
  State<_Row> createState() => _RowState();
}

class _RowState extends State<_Row> with SingleTickerProviderStateMixin {
  late final AnimationController _spin;

  @override
  void initState() {
    super.initState();
    _spin = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 1),
    );
    if (widget.status == 'inprogress') _spin.repeat();
  }

  @override
  void didUpdateWidget(covariant _Row old) {
    super.didUpdateWidget(old);
    if (widget.status == 'inprogress') {
      _spin.repeat();
    } else {
      _spin.stop();
    }
  }

  @override
  void dispose() {
    _spin.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    final opacity = widget.status == 'pending' && !widget.hasError ? 0.5 : 1.0;

    return Opacity(
      opacity: opacity,
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 6),
        child: Row(
          children: [
            SizedBox(
              width: 20,
              height: 20,
              child: Stack(
                alignment: Alignment.center,
                children: [
                  Container(
                    width: 20,
                    height: 20,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: widget.status == 'done' || widget.hasError
                          ? palette.inverse
                          : Colors.transparent,
                      border: Border.all(
                        color: widget.status == 'done' || widget.hasError
                            ? Colors.transparent
                            : palette.border,
                        width: SatevaSpacing.hairline,
                      ),
                    ),
                    child: widget.status == 'done'
                        ? Icon(Icons.check_rounded, size: 13, color: palette.onInverse)
                        : (widget.hasError
                            ? Icon(Icons.close_rounded, size: 13, color: palette.onInverse)
                            : null),
                  ),
                  if (widget.status == 'inprogress')
                    AnimatedBuilder(
                      animation: _spin,
                      builder: (context, _) => CustomPaint(
                        size: const Size(20, 20),
                        painter: _ArcPainter(
                          progress: _spin.value,
                          color: palette.onSurface,
                        ),
                      ),
                    ),
                ],
              ),
            ),
            const SizedBox(width: 12),
            Text(
              widget.label,
              style: SatevaTypography.body.copyWith(color: palette.onSurface),
            ),
          ],
        ),
      ),
    );
  }
}

class _ArcPainter extends CustomPainter {
  _ArcPainter({required this.progress, required this.color});
  final double progress;
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);
    final radius = size.width / 2;
    canvas.drawArc(
      Rect.fromCircle(center: center, radius: radius),
      -math.pi / 2 + progress * 2 * math.pi,
      math.pi * 0.5,
      false,
      Paint()
        ..color = color
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.5
        ..strokeCap = StrokeCap.round,
    );
  }

  @override
  bool shouldRepaint(covariant _ArcPainter old) =>
      old.progress != progress || old.color != color;
}
