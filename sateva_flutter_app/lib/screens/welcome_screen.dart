import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import '../l10n/app_localizations.dart';

import '../services/motion.dart';
import '../theme/colors.dart';
import '../theme/theme.dart';
import '../theme/typography.dart';
import '../widgets/sateva_button.dart';
import '../widgets/sateva_logo.dart';
import '../widgets/sateva_scaffold.dart';

class WelcomeScreen extends StatefulWidget {
  const WelcomeScreen({
    super.key,
    required this.onStart,
    required this.onSignIn,
  });

  final VoidCallback onStart;
  final VoidCallback onSignIn;

  @override
  State<WelcomeScreen> createState() => _WelcomeScreenState();
}

class _WelcomeScreenState extends State<WelcomeScreen> {
  Widget _valuePreview(BuildContext context) {
    final palette = SatevaPalette.of(context);
    final l10n = AppLocalizations.of(context)!;
    return Container(
      padding: const EdgeInsets.symmetric(
        horizontal: SatevaSpacing.md,
        vertical: SatevaSpacing.sm,
      ),
      decoration: BoxDecoration(
        color: palette.background,
        borderRadius: BorderRadius.circular(SatevaRadius.card),
        border: Border.all(color: palette.border, width: SatevaSpacing.hairline),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(Icons.bolt_rounded, size: 14, color: palette.onSurface),
          const SizedBox(width: SatevaSpacing.sm),
          Text(
            l10n.fastInternet,
            style: SatevaTypography.caption.copyWith(
              color: palette.onSurfaceMuted,
            ),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    final l10n = AppLocalizations.of(context)!;
    final reduce = Motion.reduceOf(context);
    final entrance = reduce ? 0.ms : 280.ms;
    final translate = reduce ? 0.0 : 12.0;

    Widget staged(Widget w, int delayMs) => w
        .animate(delay: Duration(milliseconds: delayMs))
        .fadeIn(duration: entrance, curve: Curves.easeOutCubic)
        .moveY(begin: translate, end: 0, duration: entrance, curve: Curves.easeOutCubic);

    return SatevaScaffold(
      body: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const SizedBox(height: 28),
          staged(
            const Center(
              child: SatevaLogo(
                height: SatevaLogo.welcome,
                heroMode: true,
              ),
            ),
            0,
          ),
          const SizedBox(height: 14),
          staged(
            Text(
              l10n.internetOnDemand,
              textAlign: TextAlign.center,
              style: SatevaTypography.display.copyWith(color: palette.onSurface),
            ),
            60,
          ),
          const SizedBox(height: 8),
          staged(
            Text(
              l10n.buyDataTapConnect,
              textAlign: TextAlign.center,
              style: SatevaTypography.body.copyWith(color: palette.onSurfaceMuted),
            ),
            120,
          ),
          const SizedBox(height: 16),
          staged(Center(child: _valuePreview(context)), 180),
          const Spacer(),
          staged(
            SatevaButton(
              label: l10n.getStarted,
              onPressed: widget.onStart,
            ),
            240,
          ),
          const SizedBox(height: 12),
          staged(
            Center(
              child: GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTap: widget.onSignIn,
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: 8),
                  child: Text.rich(
                    TextSpan(
                      style: SatevaTypography.caption.copyWith(color: palette.onSurfaceMuted),
                      children: [
                        TextSpan(text: l10n.alreadyHaveAccount),
                        TextSpan(
                          text: l10n.signIn,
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
            300,
          ),
          const SizedBox(height: 24),
        ],
      ),
    );
  }
}
