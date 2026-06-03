import 'package:flutter/material.dart';

import '../theme/colors.dart';
import '../theme/theme.dart';
import '../theme/typography.dart';

/// Numbered stepper for the 6-step onboarding flow.
///
/// Each completed step's number becomes a filled check circle (pop animation).
/// The connector bar fills left→right.
class StepperBar extends StatelessWidget {
  const StepperBar({
    super.key,
    required this.currentIndex,
    required this.completedSteps,
    this.totalSteps = 6,
  });

  final int currentIndex;
  final Set<int> completedSteps;
  final int totalSteps;

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: SatevaSpacing.s24),
      child: Row(
        children: List.generate(totalSteps * 2 - 1, (i) {
          if (i.isOdd) {
            // Connector bar
            final beforeIdx = i ~/ 2;
            final filled = completedSteps.contains(beforeIdx);
            return Expanded(
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 320),
                curve: Curves.easeOutCubic,
                height: 2,
                decoration: BoxDecoration(
                  color: filled ? palette.inverse : palette.border,
                  borderRadius: BorderRadius.circular(1),
                ),
              ),
            );
          }

          // Node
          final nodeIdx = i ~/ 2;
          final isDone = completedSteps.contains(nodeIdx);
          final isCurrent = nodeIdx == currentIndex;

          return _StepNode(
            index: nodeIdx,
            isDone: isDone,
            isCurrent: isCurrent,
            palette: palette,
          );
        }),
      ),
    );
  }
}

class _StepNode extends StatefulWidget {
  const _StepNode({
    required this.index,
    required this.isDone,
    required this.isCurrent,
    required this.palette,
  });

  final int index;
  final bool isDone;
  final bool isCurrent;
  final SatevaPalette palette;

  @override
  State<_StepNode> createState() => _StepNodeState();
}

class _StepNodeState extends State<_StepNode> with SingleTickerProviderStateMixin {
  late final AnimationController _popCtrl;

  @override
  void initState() {
    super.initState();
    _popCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 300),
      value: widget.isDone ? 1.0 : 0.0,
    );
  }

  @override
  void didUpdateWidget(covariant _StepNode old) {
    super.didUpdateWidget(old);
    if (!old.isDone && widget.isDone) {
      _popCtrl.forward(from: 0);
    }
  }

  @override
  void dispose() {
    _popCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final p = widget.palette;
    const size = 26.0;

    if (widget.isDone) {
      return AnimatedBuilder(
        animation: _popCtrl,
        builder: (context, child) {
          // springOut pop: overshoot then settle
          final t = _popCtrl.value;
          final scale = t < 0.5
              ? 1.0 + 0.2 * (t * 2)
              : 1.2 - 0.2 * ((t - 0.5) * 2);
          return Transform.scale(scale: scale, child: child);
        },
        child: Container(
          width: size,
          height: size,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            color: p.inverse,
          ),
          child: Icon(
            Icons.check_rounded,
            size: 13,
            color: p.onInverse,
          ),
        ),
      );
    }

    final borderColor = widget.isCurrent ? p.onSurface : p.border;
    final textColor = widget.isCurrent ? p.onSurface : p.onSurfaceMuted;

    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        border: Border.all(
          color: borderColor,
          width: widget.isCurrent ? 1.5 : SatevaSpacing.hairline,
        ),
      ),
      alignment: Alignment.center,
      child: Text(
        '${widget.index + 1}',
        style: SatevaTypography.captionSm.copyWith(
          color: textColor,
          fontWeight: SatevaTypography.medium,
        ),
      ),
    );
  }
}
