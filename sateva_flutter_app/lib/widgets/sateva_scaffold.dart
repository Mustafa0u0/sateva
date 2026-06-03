import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/colors.dart';
import '../theme/theme.dart';

class SatevaScaffold extends StatelessWidget {
  const SatevaScaffold({
    super.key,
    required this.body,
    this.appBar,
    this.bottomNavigationBar,
    this.padding = const EdgeInsets.symmetric(horizontal: SatevaSpacing.lg),
    this.safeAreaTop = true,
    this.safeAreaBottom = true,
    this.constrainWidth = true,
  });

  final Widget body;
  final PreferredSizeWidget? appBar;
  final Widget? bottomNavigationBar;
  final EdgeInsetsGeometry padding;
  final bool safeAreaTop;
  final bool safeAreaBottom;
  final bool constrainWidth;

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    final brightness = Theme.of(context).brightness;

    final overlay = brightness == Brightness.light
        ? SystemUiOverlayStyle.dark.copyWith(
            statusBarColor: Colors.transparent,
            systemNavigationBarColor: palette.background,
            systemNavigationBarIconBrightness: Brightness.dark,
          )
        : SystemUiOverlayStyle.light.copyWith(
            statusBarColor: Colors.transparent,
            systemNavigationBarColor: palette.background,
            systemNavigationBarIconBrightness: Brightness.light,
          );

    final content = Padding(padding: padding, child: body);

    final centered = constrainWidth
        ? Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: SatevaSpacing.contentMaxWidth),
              child: content,
            ),
          )
        : content;

    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: overlay,
      child: Scaffold(
        appBar: appBar,
        backgroundColor: palette.background,
        bottomNavigationBar: bottomNavigationBar,
        body: SafeArea(
          top: safeAreaTop,
          bottom: safeAreaBottom,
          child: centered,
        ),
      ),
    );
  }
}
