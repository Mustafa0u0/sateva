import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'colors.dart';
import 'typography.dart';

class SatevaRadius {
  const SatevaRadius._();

  static const double card = 12;
  static const double control = 10;
  static const double pill = 999;
}

class SatevaSpacing {
  const SatevaSpacing._();

  // Semantic aliases, mapped to the locked 4/8/12/16/20/24/32/40/56/80 scale.
  static const double xs = 4;
  static const double sm = 8;
  static const double md = 12;
  static const double lg = 16;
  static const double xl = 24;
  static const double xxl = 32;

  // Pixel-named tokens — use these directly for layouts that reference the
  // spec scale verbatim (e.g. 80px hero gap on Welcome, 56px safe-area).
  static const double s4 = 4;
  static const double s8 = 8;
  static const double s12 = 12;
  static const double s16 = 16;
  static const double s20 = 20;
  static const double s24 = 24;
  static const double s32 = 32;
  static const double s40 = 40;
  static const double s56 = 56;
  static const double s80 = 80;

  static const double hairline = 0.5;

  static const double contentMaxWidth = 600;
  static const double contentMinWidth = 320;
}

class SatevaTheme {
  const SatevaTheme._();

  static ThemeData light() => _build(palette: SatevaPalette.light, brightness: Brightness.light);
  static ThemeData dark() => _build(palette: SatevaPalette.dark, brightness: Brightness.dark);

  static ThemeData _build({
    required SatevaPalette palette,
    required Brightness brightness,
  }) {
    final colorScheme = ColorScheme(
      brightness: brightness,
      primary: palette.inverse,
      onPrimary: palette.onInverse,
      secondary: palette.inverse,
      onSecondary: palette.onInverse,
      error: palette.onSurface,
      onError: palette.background,
      surface: palette.background,
      onSurface: palette.onSurface,
      surfaceContainerHighest: palette.surface,
      outline: palette.border,
      outlineVariant: palette.border,
    );

    final hairline = BorderSide(color: palette.border, width: SatevaSpacing.hairline);

    return ThemeData(
      useMaterial3: true,
      brightness: brightness,
      colorScheme: colorScheme,
      scaffoldBackgroundColor: palette.background,
      canvasColor: palette.background,
      splashFactory: NoSplash.splashFactory,
      highlightColor: Colors.transparent,
      hoverColor: Colors.transparent,
      dividerColor: palette.border,
      dividerTheme: DividerThemeData(
        color: palette.border,
        thickness: SatevaSpacing.hairline,
        space: SatevaSpacing.hairline,
      ),
      textTheme: SatevaTypography.textTheme(palette.onSurface),
      iconTheme: IconThemeData(color: palette.onSurface, size: 20),
      appBarTheme: AppBarTheme(
        backgroundColor: palette.background,
        foregroundColor: palette.onSurface,
        elevation: 0,
        scrolledUnderElevation: 0,
        centerTitle: false,
        titleTextStyle: SatevaTypography.headingMd.copyWith(color: palette.onSurface),
        iconTheme: IconThemeData(color: palette.onSurface, size: 20),
        systemOverlayStyle: brightness == Brightness.light
            ? SystemUiOverlayStyle.dark.copyWith(
                statusBarColor: Colors.transparent,
                systemNavigationBarColor: palette.background,
                systemNavigationBarIconBrightness: Brightness.dark,
              )
            : SystemUiOverlayStyle.light.copyWith(
                statusBarColor: Colors.transparent,
                systemNavigationBarColor: palette.background,
                systemNavigationBarIconBrightness: Brightness.light,
              ),
      ),
      bottomSheetTheme: BottomSheetThemeData(
        backgroundColor: palette.background,
        modalBackgroundColor: palette.background,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        modalElevation: 0,
        showDragHandle: false,
        shape: const RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(top: Radius.circular(18)),
        ),
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: palette.background,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(SatevaRadius.card),
          side: hairline,
        ),
        titleTextStyle: SatevaTypography.headingMd.copyWith(color: palette.onSurface),
        contentTextStyle: SatevaTypography.body.copyWith(color: palette.onSurface),
      ),
      cardTheme: CardThemeData(
        color: palette.surface,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(SatevaRadius.card),
          side: brightness == Brightness.light ? hairline : BorderSide.none,
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: palette.surface,
        contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 14),
        hintStyle: SatevaTypography.body.copyWith(color: palette.onSurfaceMuted),
        labelStyle: SatevaTypography.bodySm.copyWith(color: palette.onSurfaceMuted),
        floatingLabelStyle: SatevaTypography.bodySm.copyWith(color: palette.onSurface),
        errorStyle: SatevaTypography.caption.copyWith(color: palette.onSurface),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(SatevaRadius.control),
          borderSide: hairline,
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(SatevaRadius.control),
          borderSide: hairline,
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(SatevaRadius.control),
          borderSide: BorderSide(color: palette.onSurface, width: SatevaSpacing.hairline),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(SatevaRadius.control),
          borderSide: BorderSide(color: palette.onSurface, width: SatevaSpacing.hairline),
        ),
        focusedErrorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(SatevaRadius.control),
          borderSide: BorderSide(color: palette.onSurface, width: SatevaSpacing.hairline),
        ),
        disabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(SatevaRadius.control),
          borderSide: hairline,
        ),
      ),
      checkboxTheme: CheckboxThemeData(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(4)),
        side: hairline,
        fillColor: WidgetStateProperty.resolveWith((states) {
          if (states.contains(WidgetState.selected)) return palette.inverse;
          return Colors.transparent;
        }),
        checkColor: WidgetStateProperty.all(palette.onInverse),
      ),
      progressIndicatorTheme: ProgressIndicatorThemeData(
        color: palette.onSurface,
        linearTrackColor: palette.border,
        circularTrackColor: palette.border,
        linearMinHeight: 2,
      ),
      snackBarTheme: SnackBarThemeData(
        backgroundColor: palette.inverse,
        contentTextStyle: SatevaTypography.bodySm.copyWith(color: palette.onInverse),
        actionTextColor: palette.onInverse,
        behavior: SnackBarBehavior.floating,
        elevation: 0,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(SatevaRadius.control)),
      ),
      extensions: <ThemeExtension<dynamic>>[palette],
    );
  }
}
