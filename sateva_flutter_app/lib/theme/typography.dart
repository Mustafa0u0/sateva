import 'package:flutter/material.dart';

class SatevaTypography {
  const SatevaTypography._();

  static const String fontFamily = 'Inter';

  static const FontWeight regular = FontWeight.w400;
  static const FontWeight medium = FontWeight.w500;
  static const FontWeight semiBold = FontWeight.w600;

  // Tabular numbers for all counts, prices, quotas, phone numbers, timers.
  static const List<FontFeature> tnum = [FontFeature.tabularFigures()];

  static const TextStyle display = TextStyle(
    fontFamily: fontFamily,
    fontSize: 28,
    height: 1.2,
    fontWeight: semiBold,
    letterSpacing: -0.56, // −0.02em
  );

  static const TextStyle headingLg = TextStyle(
    fontFamily: fontFamily,
    fontSize: 22,
    height: 1.25,
    fontWeight: semiBold,
    letterSpacing: -0.4, // −0.018em
  );

  static const TextStyle headingMd = TextStyle(
    fontFamily: fontFamily,
    fontSize: 18,
    height: 1.3,
    fontWeight: semiBold,
    letterSpacing: -0.22, // −0.012em
  );

  static const TextStyle body = TextStyle(
    fontFamily: fontFamily,
    fontSize: 15,
    height: 1.5,
    fontWeight: regular,
  );

  static const TextStyle bodyMedium = TextStyle(
    fontFamily: fontFamily,
    fontSize: 15,
    height: 1.5,
    fontWeight: semiBold,
  );

  static const TextStyle bodySm = TextStyle(
    fontFamily: fontFamily,
    fontSize: 13,
    height: 1.4,
    fontWeight: regular,
  );

  static const TextStyle bodySmMedium = TextStyle(
    fontFamily: fontFamily,
    fontSize: 13,
    height: 1.4,
    fontWeight: medium,
  );

  static const TextStyle caption = TextStyle(
    fontFamily: fontFamily,
    fontSize: 13,
    height: 1.4,
    fontWeight: regular,
  );

  static const TextStyle captionMedium = TextStyle(
    fontFamily: fontFamily,
    fontSize: 13,
    height: 1.4,
    fontWeight: medium,
  );

  static const TextStyle captionSm = TextStyle(
    fontFamily: fontFamily,
    fontSize: 11,
    height: 1.3,
    fontWeight: regular,
  );

  /// Wordmark style for "SATEVA" text in chrome (app bar).
  static const TextStyle wordmarkChrome = TextStyle(
    fontFamily: fontFamily,
    fontSize: 15,
    fontWeight: semiBold,
    letterSpacing: 2.1, // 0.14em × 15
  );

  /// Wordmark style for "SATEVA" text on welcome/splash screens.
  static const TextStyle wordmarkHero = TextStyle(
    fontFamily: fontFamily,
    fontSize: 25,
    fontWeight: semiBold,
    letterSpacing: 7.5, // 0.30em × 25
  );

  static TextTheme textTheme(Color onSurface) {
    return TextTheme(
      displayLarge: display.copyWith(color: onSurface),
      displayMedium: headingLg.copyWith(color: onSurface),
      headlineLarge: headingLg.copyWith(color: onSurface),
      headlineMedium: headingMd.copyWith(color: onSurface),
      headlineSmall: headingMd.copyWith(color: onSurface),
      titleLarge: headingMd.copyWith(color: onSurface),
      titleMedium: bodyMedium.copyWith(color: onSurface),
      titleSmall: bodySmMedium.copyWith(color: onSurface),
      bodyLarge: body.copyWith(color: onSurface),
      bodyMedium: bodySm.copyWith(color: onSurface),
      bodySmall: caption.copyWith(color: onSurface),
      labelLarge: bodyMedium.copyWith(color: onSurface),
      labelMedium: bodySmMedium.copyWith(color: onSurface),
      labelSmall: captionMedium.copyWith(color: onSurface),
    );
  }
}
