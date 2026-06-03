import 'package:flutter/material.dart';

import '../theme/colors.dart';
import '../theme/typography.dart';

/// Sateva brand lockup: colorful globe + "SATEVA" wordmark text.
///
/// The wordmark is rendered as theme-aware text (black on light, white on dark)
/// so it stays crisp and inverts automatically.
class SatevaLogo extends StatelessWidget {
  const SatevaLogo({
    super.key,
    this.height = 24,
    this.heroMode = false,
  });

  /// Height of the globe image for app chrome.
  static const double appChrome = 24;

  /// Height of the globe for welcome/splash hero.
  static const double welcome = 156;

  final double height;

  /// When true, renders vertically (globe above wordmark) for splash/welcome.
  final bool heroMode;

  static const String _globeAsset = 'assets/sateva-globe.png';

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);

    final globe = Image.asset(
      _globeAsset,
      height: height,
      width: height,
      fit: BoxFit.contain,
      filterQuality: FilterQuality.high,
      errorBuilder: (_, _, _) => Icon(
        Icons.public_outlined,
        size: height * 0.8,
        color: palette.onSurface,
      ),
    );

    if (heroMode) {
      // Vertical layout for welcome/splash: big globe + wordmark beneath
      final wordmarkSize = height > 100 ? 26.0 : 22.0;
      final tracking = height > 100 ? 7.8 : 6.16; // ~0.30em
      return Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          globe,
          SizedBox(height: height > 100 ? 22 : 16),
          Text(
            'SATEVA',
            style: TextStyle(
              fontFamily: SatevaTypography.fontFamily,
              fontSize: wordmarkSize,
              fontWeight: SatevaTypography.semiBold,
              letterSpacing: tracking,
              color: palette.onSurface,
            ),
          ),
        ],
      );
    }

    // Horizontal layout for app bar: small globe + wordmark
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        globe,
        const SizedBox(width: 8),
        Text(
          'SATEVA',
          style: SatevaTypography.wordmarkChrome.copyWith(
            color: palette.onSurface,
          ),
        ),
      ],
    );
  }
}
