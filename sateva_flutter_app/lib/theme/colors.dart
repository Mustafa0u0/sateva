import 'package:flutter/material.dart';

class SatevaColors {
  const SatevaColors._();

  // Premium Indigo / Slate Theme
  // Light Mode Colors
  static const Color backgroundLight = Color(0xFFF6F8FC); // Slate 50 tint
  static const Color surfaceLight = Color(0xFFFFFFFF);    // Pure white surface
  static const Color onSurfaceLight = Color(0xFF0F172A);  // Slate 900
  static const Color mutedLight = Color(0xFF64748B);      // Slate 500
  static const Color borderLight = Color(0xFFE2E8F0);     // Slate 200
  static const Color accentLight = Color(0xFF4F46E5);     // Indigo 600
  static const Color onAccentLight = Color(0xFFFFFFFF);   // White

  // Dark Mode Colors
  static const Color backgroundDark = Color(0xFF090D1A);  // Midnight Slate Navy
  static const Color surfaceDark = Color(0xFF151D30);     // Deep Slate Navy Surface
  static const Color onSurfaceDark = Color(0xFFF8FAFC);   // Slate 50
  static const Color mutedDark = Color(0xFF94A3B8);       // Slate 400
  static const Color borderDark = Color(0x2994A3B8);      // Translucent Slate (16% opacity)
  static const Color accentDark = Color(0xFF818CF8);      // Glowing Indigo 400
  static const Color onAccentDark = Color(0xFF090D1A);    // Dark text on glowing indigo accent
}

@immutable
class SatevaPalette extends ThemeExtension<SatevaPalette> {
  const SatevaPalette({
    required this.background,
    required this.surface,
    required this.onSurface,
    required this.onSurfaceMuted,
    required this.border,
    required this.inverse,
    required this.onInverse,
  });

  final Color background;
  final Color surface;
  final Color onSurface;
  final Color onSurfaceMuted;
  final Color border;
  final Color inverse;
  final Color onInverse;

  static const SatevaPalette light = SatevaPalette(
    background: SatevaColors.backgroundLight,
    surface: SatevaColors.surfaceLight,
    onSurface: SatevaColors.onSurfaceLight,
    onSurfaceMuted: SatevaColors.mutedLight,
    border: SatevaColors.borderLight,
    inverse: SatevaColors.accentLight,
    onInverse: SatevaColors.onAccentLight,
  );

  static const SatevaPalette dark = SatevaPalette(
    background: SatevaColors.backgroundDark,
    surface: SatevaColors.surfaceDark,
    onSurface: SatevaColors.onSurfaceDark,
    onSurfaceMuted: SatevaColors.mutedDark,
    border: SatevaColors.borderDark,
    inverse: SatevaColors.accentDark,
    onInverse: SatevaColors.onAccentDark,
  );

  static SatevaPalette of(BuildContext context) {
    return Theme.of(context).extension<SatevaPalette>() ?? light;
  }

  @override
  SatevaPalette copyWith({
    Color? background,
    Color? surface,
    Color? onSurface,
    Color? onSurfaceMuted,
    Color? border,
    Color? inverse,
    Color? onInverse,
  }) {
    return SatevaPalette(
      background: background ?? this.background,
      surface: surface ?? this.surface,
      onSurface: onSurface ?? this.onSurface,
      onSurfaceMuted: onSurfaceMuted ?? this.onSurfaceMuted,
      border: border ?? this.border,
      inverse: inverse ?? this.inverse,
      onInverse: onInverse ?? this.onInverse,
    );
  }

  @override
  SatevaPalette lerp(ThemeExtension<SatevaPalette>? other, double t) {
    if (other is! SatevaPalette) return this;
    return SatevaPalette(
      background: Color.lerp(background, other.background, t)!,
      surface: Color.lerp(surface, other.surface, t)!,
      onSurface: Color.lerp(onSurface, other.onSurface, t)!,
      onSurfaceMuted: Color.lerp(onSurfaceMuted, other.onSurfaceMuted, t)!,
      border: Color.lerp(border, other.border, t)!,
      inverse: Color.lerp(inverse, other.inverse, t)!,
      onInverse: Color.lerp(onInverse, other.onInverse, t)!,
    );
  }
}
