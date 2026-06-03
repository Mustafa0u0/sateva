import 'package:flutter/material.dart';

import '../../l10n/app_localizations.dart';

import '../../theme/colors.dart';
import '../../theme/theme.dart';
import '../../theme/typography.dart';

enum PermissionState { idle, requesting, granted }

class PermissionStep extends StatelessWidget {
  const PermissionStep({
    super.key,
    required this.icon,
    required this.title,
    required this.description,
    required this.state,
  });

  final IconData icon;
  final String title;
  final String description;
  final PermissionState state;

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    final isGranted = state == PermissionState.granted;

    return Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          // Icon area
          Container(
            width: 96,
            height: 96,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              border: Border.all(
                color: isGranted ? Colors.transparent : palette.border,
                width: SatevaSpacing.hairline,
              ),
              color: isGranted ? palette.inverse : Colors.transparent,
            ),
            child: AnimatedSwitcher(
              duration: const Duration(milliseconds: 300),
              switchInCurve: Curves.easeOutBack,
              transitionBuilder: (c, anim) => ScaleTransition(scale: anim, child: c),
              child: isGranted
                  ? Icon(
                      Icons.check_rounded,
                      key: const ValueKey('check'),
                      size: 40,
                      color: palette.onInverse,
                    )
                  : Icon(
                      icon,
                      key: ValueKey(icon.codePoint),
                      size: 56,
                      color: palette.onSurface,
                    ),
            ),
          ),
          const SizedBox(height: 24),
          // Title
          Text(
            isGranted ? AppLocalizations.of(context)!.allowed : title,
            style: SatevaTypography.headingMd.copyWith(color: palette.onSurface),
          ),
          const SizedBox(height: 8),
          // Description
          SizedBox(
            width: 230,
            child: Text(
              description,
              textAlign: TextAlign.center,
              style: SatevaTypography.caption.copyWith(
                color: palette.onSurfaceMuted,
                height: 1.5,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
