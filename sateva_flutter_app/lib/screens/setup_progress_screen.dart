import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../api/api_client.dart';
import '../app_state.dart';
import '../models/purchase.dart';
import '../services/haptics.dart';
import '../services/motion.dart';
import '../services/purchase_flow.dart';
import '../theme/colors.dart';
import '../theme/theme.dart';
import '../theme/typography.dart';
import '../widgets/sateva_button.dart';
import '../widgets/sateva_scaffold.dart';
import '../l10n/app_localizations.dart';

enum SetupStep { capture, voucher, vpnProfile, activate, connect }
enum StepStatus { pending, running, done, failed }

class SetupProgressScreen extends StatefulWidget {
  const SetupProgressScreen({
    super.key,
    required this.pending,
    required this.onComplete,
    required this.onAbort,
  });

  final PendingPurchase pending;
  final VoidCallback onComplete;
  final VoidCallback onAbort;

  @override
  State<SetupProgressScreen> createState() => _SetupProgressScreenState();
}

class _SetupProgressScreenState extends State<SetupProgressScreen>
    with TickerProviderStateMixin {
  final Map<SetupStep, StepStatus> _statuses = {
    for (final s in SetupStep.values) s: StepStatus.pending,
  };
  String? _errorMessage;
  SetupStep? _failedAt;
  String? _orderId;
  String? _tunnelConfig;
  bool _completed = false;

  late final AnimationController _progressCtrl;
  late final AnimationController _pulseCtrl;

  static const _totalSteps = 5;

  @override
  void initState() {
    super.initState();
    _orderId = widget.pending.orderId;
    _progressCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 320),
    );
    _pulseCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 300),
    );
    WidgetsBinding.instance.addPostFrameCallback((_) => _runFrom(SetupStep.capture));
  }

  @override
  void dispose() {
    _progressCtrl.dispose();
    _pulseCtrl.dispose();
    super.dispose();
  }

  int get _doneCount =>
      _statuses.values.where((s) => s == StepStatus.done).length;

  bool _hasRun(SetupStep step) => _statuses[step] == StepStatus.done;

  Future<void> _runFrom(SetupStep step) async {
    final steps = SetupStep.values;
    final startIdx = steps.indexOf(step);
    setState(() {
      _errorMessage = null;
      _failedAt = null;
    });

    for (var i = startIdx; i < steps.length; i++) {
      final s = steps[i];
      if (_hasRun(s)) continue;
      setState(() => _statuses[s] = StepStatus.running);
      final ok = await _runStep(s);
      if (!mounted) return;
      if (!ok) {
        setState(() => _statuses[s] = StepStatus.failed);
        await Haptics.error(context);
        return;
      }
      setState(() => _statuses[s] = StepStatus.done);
      await _animateProgress();
      if (!mounted) return;
      await Haptics.tap(context);
    }
    await _celebrate();
    if (mounted) widget.onComplete();
  }

  Future<void> _animateProgress() async {
    final target = _doneCount / _totalSteps;
    if (target >= 1.0) return;
    _progressCtrl.duration = const Duration(milliseconds: 320);
    await _progressCtrl.animateTo(target, curve: Curves.easeOutCubic);
  }

  Future<void> _celebrate() async {
    if (_completed) return;
    _completed = true;
    _progressCtrl.duration = const Duration(milliseconds: 400);
    await _progressCtrl.animateTo(1.0, curve: Curves.easeOutBack);
    if (!mounted) return;
    await Haptics.success(context);
    if (!mounted) return;
    if (Motion.decorativeAllowed(context)) {
      await _pulseCtrl.forward(from: 0);
    }
    if (!mounted) return;
    await Future<void>.delayed(const Duration(milliseconds: 400));
  }

  Future<bool> _runStep(SetupStep step) async {
    final state = AppStateScope.read(context);
    final l10n = AppLocalizations.of(context)!;
    try {
      switch (step) {
        case SetupStep.capture:
          await state.payments.capturePaypalOrder(widget.pending.providerOrderId);
          await state.refreshPurchases();
          await state.sessionStore.clearPendingPaypalOrder();
          return true;
        case SetupStep.voucher:
          await state.refreshPurchases();
          final order = _findOrder(state, _orderId);
          if (order == null || order.voucherCode == null) {
            _errorMessage = l10n.voucherNotCreated;
            return false;
          }
          return true;
        case SetupStep.vpnProfile:
          final granted = await showDialog<bool>(
            context: context,
            barrierDismissible: false,
            builder: (ctx) => AlertDialog(
              title: Text(l10n.vpnDialogTitle),
              content: Text(l10n.vpnDialogContent),
              actions: [
                TextButton(
                  onPressed: () => Navigator.pop(ctx, false),
                  child: Text(l10n.dontAllow),
                ),
                TextButton(
                  onPressed: () => Navigator.pop(ctx, true),
                  child: Text(l10n.allow, style: const TextStyle(fontWeight: FontWeight.bold)),
                ),
              ],
            ),
          );
          if (granted != true) {
            _errorMessage = l10n.vpnPermissionDenied;
            return false;
          }

          final profile = await state.purchases.provisionVpnProfile(_orderId!);
          _tunnelConfig = profile.configContent;
          final (user, fresh) = await state.auth.me();
          final current = state.session;
          if (current != null) {
            final updated = current.copyWith(user: user, device: fresh);
            await state.sessionStore.saveSession(updated);
          }
          return true;
        case SetupStep.activate:
          final usage = await state.purchases.activate(_orderId!);
          await state.setActiveUsage(usage);
          await state.refreshPurchases();
          return true;
        case SetupStep.connect:
          final config = _tunnelConfig;
          if (config == null || config.isEmpty) {
            _errorMessage = l10n.tunnelConfigMissing;
            return false;
          }
          await state.tunnel.configure(config);
          await state.tunnel.connect();
          return true;
      }
    } on ApiException catch (e) {
      _errorMessage = e.message;
      _failedAt = step;
      return false;
    } catch (e) {
      _errorMessage = '${l10n.stepFailed}: $e';
      _failedAt = step;
      return false;
    }
  }

  Purchase? _findOrder(AppState state, String? orderId) {
    if (orderId == null) return null;
    for (final p in state.purchasesList) {
      if (p.id == orderId) return p;
    }
    return null;
  }

  String _labelFor(SetupStep step) {
    final l10n = AppLocalizations.of(context)!;
    switch (step) {
      case SetupStep.capture:
        return l10n.stepPaymentConfirmed;
      case SetupStep.voucher:
        return l10n.stepVoucherCreated;
      case SetupStep.vpnProfile:
        return l10n.stepConfiguringTunnel;
      case SetupStep.activate:
        return l10n.stepActivatingPlan;
      case SetupStep.connect:
        return l10n.stepConnecting;
    }
  }

  String get _title {
    final l10n = AppLocalizations.of(context)!;
    if (_failedAt != null) return l10n.setupPaused;
    if (_completed) return l10n.youAreOnline;
    final running = SetupStep.values.firstWhere(
      (s) => _statuses[s] == StepStatus.running,
      orElse: () => SetupStep.connect,
    );
    return _labelFor(running);
  }

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    final l10n = AppLocalizations.of(context)!;

    return SatevaScaffold(
      body: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const SizedBox(height: SatevaSpacing.xxl),
          Center(
            child: _ProgressRing(
              progress: _progressCtrl,
              doneCount: _doneCount,
              total: _totalSteps,
            ),
          ),
          const SizedBox(height: SatevaSpacing.xl),
          Center(
            child: AnimatedSwitcher(
              duration: const Duration(milliseconds: 200),
              transitionBuilder: (c, anim) => FadeTransition(opacity: anim, child: c),
              child: Text(
                _title,
                key: ValueKey(_title),
                textAlign: TextAlign.center,
                style: SatevaTypography.headingMd.copyWith(color: palette.onSurface),
              ),
            ),
          ),
          const SizedBox(height: SatevaSpacing.sm),
          Center(
            child: Text(
              _failedAt == null
                  ? l10n.gettingInternetReady
                  : l10n.tapRetryToContinue,
              textAlign: TextAlign.center,
              style: SatevaTypography.bodySm.copyWith(color: palette.onSurfaceMuted),
            ),
          ),
          const SizedBox(height: SatevaSpacing.xxl),
          ..._buildChecklist(palette),
          if (_failedAt != null) ...[
            const SizedBox(height: SatevaSpacing.lg),
            Container(
              padding: const EdgeInsets.all(SatevaSpacing.md),
              decoration: BoxDecoration(
                color: palette.surface,
                borderRadius: BorderRadius.circular(SatevaRadius.card),
                border: Border.all(color: palette.border, width: SatevaSpacing.hairline),
              ),
              child: Text(
                _errorMessage ?? l10n.setupInterrupted,
                style: SatevaTypography.bodySm.copyWith(color: palette.onSurface),
              ),
            ),
            const SizedBox(height: SatevaSpacing.lg),
            SatevaButton(
              label: l10n.cancel,
              variant: SatevaButtonVariant.ghost,
              onPressed: widget.onAbort,
            ),
          ],
          const Spacer(),
        ],
      ),
    );
  }

  List<Widget> _buildChecklist(SatevaPalette palette) {
    final rows = <Widget>[];
    final failed = _failedAt;
    for (var i = 0; i < SetupStep.values.length; i++) {
      final step = SetupStep.values[i];
      final status = _statuses[step]!;
      final fadeOthers = failed != null && step != failed;
      rows.add(Padding(
        padding: const EdgeInsets.only(bottom: SatevaSpacing.md),
        child: _StepRow(
          label: _labelFor(step),
          status: status,
          faded: fadeOthers,
          pulse: _pulseCtrl,
          showRetry: failed == step,
          onRetry: () => _runFrom(step),
        ),
      ));
    }
    return rows;
  }
}

class _ProgressRing extends StatelessWidget {
  const _ProgressRing({
    required this.progress,
    required this.doneCount,
    required this.total,
  });

  final Animation<double> progress;
  final int doneCount;
  final int total;

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    return RepaintBoundary(
      child: SizedBox(
        width: 80,
        height: 80,
        child: AnimatedBuilder(
          animation: progress,
          builder: (context, _) {
            return CustomPaint(
              painter: _ProgressRingPainter(
                progress: progress.value,
                track: palette.border,
                fill: palette.onSurface,
              ),
              child: Center(
                child: AnimatedSwitcher(
                  duration: const Duration(milliseconds: 220),
                  transitionBuilder: (c, anim) => FadeTransition(opacity: anim, child: c),
                  child: Text(
                    '$doneCount/$total',
                    key: ValueKey(doneCount),
                    style: SatevaTypography.bodyMedium.copyWith(color: palette.onSurface),
                  ),
                ),
              ),
            );
          },
        ),
      ),
    );
  }
}

class _ProgressRingPainter extends CustomPainter {
  _ProgressRingPainter({
    required this.progress,
    required this.track,
    required this.fill,
  });

  final double progress;
  final Color track;
  final Color fill;

  @override
  void paint(Canvas canvas, Size size) {
    const stroke = 2.0;
    final rect = Rect.fromCircle(
      center: Offset(size.width / 2, size.height / 2),
      radius: (size.width - stroke) / 2,
    );

    canvas.drawCircle(
      rect.center,
      rect.width / 2,
      Paint()
        ..color = track
        ..style = PaintingStyle.stroke
        ..strokeWidth = stroke,
    );

    canvas.drawArc(
      rect,
      -math.pi / 2,
      progress.clamp(0.0, 1.0) * 2 * math.pi,
      false,
      Paint()
        ..color = fill
        ..style = PaintingStyle.stroke
        ..strokeWidth = stroke
        ..strokeCap = StrokeCap.round,
    );
  }

  @override
  bool shouldRepaint(covariant _ProgressRingPainter old) =>
      old.progress != progress || old.track != track || old.fill != fill;
}

class _StepRow extends StatelessWidget {
  const _StepRow({
    required this.label,
    required this.status,
    required this.faded,
    required this.pulse,
    required this.showRetry,
    required this.onRetry,
  });

  final String label;
  final StepStatus status;
  final bool faded;
  final Animation<double> pulse;
  final bool showRetry;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    final labelColor = status == StepStatus.pending
        ? palette.onSurfaceMuted
        : palette.onSurface;

    return AnimatedOpacity(
      duration: const Duration(milliseconds: 200),
      opacity: faded ? 0.5 : 1.0,
      child: Padding(
        padding: const EdgeInsets.only(left: SatevaSpacing.md),
        child: Row(
          children: [
            _StepIndicator(status: status, pulse: pulse),
            const SizedBox(width: SatevaSpacing.md),
            Expanded(
              child: AnimatedDefaultTextStyle(
                duration: const Duration(milliseconds: 200),
                style: SatevaTypography.bodySm.copyWith(color: labelColor),
                child: Text(label),
              ),
            ),
            if (showRetry)
              _SlideInFromRight(
                child: SatevaButton(
                  label: AppLocalizations.of(context)!.retry,
                  onPressed: onRetry,
                  size: SatevaButtonSize.sm,
                  fullWidth: false,
                  variant: SatevaButtonVariant.ghost,
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _SlideInFromRight extends StatefulWidget {
  const _SlideInFromRight({required this.child});
  final Widget child;

  @override
  State<_SlideInFromRight> createState() => _SlideInFromRightState();
}

class _SlideInFromRightState extends State<_SlideInFromRight>
    with SingleTickerProviderStateMixin {
  late final AnimationController _ctrl;

  @override
  void initState() {
    super.initState();
    _ctrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 200),
    )..forward();
  }

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final curved = CurvedAnimation(parent: _ctrl, curve: Curves.easeOutCubic);
    return SlideTransition(
      position: Tween(begin: const Offset(0.4, 0), end: Offset.zero).animate(curved),
      child: FadeTransition(opacity: curved, child: widget.child),
    );
  }
}

class _StepIndicator extends StatefulWidget {
  const _StepIndicator({required this.status, required this.pulse});

  final StepStatus status;
  final Animation<double> pulse;

  @override
  State<_StepIndicator> createState() => _StepIndicatorState();
}

class _StepIndicatorState extends State<_StepIndicator>
    with TickerProviderStateMixin {
  late final AnimationController _drawCtrl;
  late final AnimationController _spinCtrl;

  @override
  void initState() {
    super.initState();
    _drawCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 300),
      value: widget.status == StepStatus.done || widget.status == StepStatus.failed
          ? 1.0
          : 0.0,
    );
    _spinCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1000),
    );
    _syncSpin();
  }

  void _syncSpin() {
    if (widget.status == StepStatus.running) {
      _spinCtrl.repeat();
    } else {
      _spinCtrl.stop();
    }
  }

  @override
  void didUpdateWidget(covariant _StepIndicator old) {
    super.didUpdateWidget(old);
    if (old.status != widget.status) {
      _syncSpin();
      if (widget.status == StepStatus.done || widget.status == StepStatus.failed) {
        _drawCtrl.forward(from: 0);
      } else {
        _drawCtrl.value = 0;
      }
    }
  }

  @override
  void dispose() {
    _drawCtrl.dispose();
    _spinCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);

    Widget core;
    switch (widget.status) {
      case StepStatus.pending:
        core = Container(
          width: 20,
          height: 20,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            border: Border.all(color: palette.border, width: SatevaSpacing.hairline),
          ),
        );
        break;
      case StepStatus.running:
        core = SizedBox(
          width: 20,
          height: 20,
          child: Stack(
            alignment: Alignment.center,
            children: [
              Container(
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  border: Border.all(color: palette.onSurface, width: SatevaSpacing.hairline),
                ),
              ),
              AnimatedBuilder(
                animation: _spinCtrl,
                builder: (context, _) => CustomPaint(
                  size: const Size(14, 14),
                  painter: _SpinPainter(
                    progress: _spinCtrl.value,
                    color: palette.onSurface,
                  ),
                ),
              ),
            ],
          ),
        );
        break;
      case StepStatus.done:
        core = AnimatedBuilder(
          animation: Listenable.merge([_drawCtrl, widget.pulse]),
          builder: (context, _) {
            final p = widget.pulse.value;
            final scale = p == 0
                ? 1.0
                : (p < 0.5 ? 1.0 + (0.15 * (p * 2)) : 1.15 - (0.15 * ((p - 0.5) * 2)));
            return Transform.scale(
              scale: scale,
              child: Container(
                width: 20,
                height: 20,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: palette.inverse,
                ),
                child: CustomPaint(
                  painter: _CheckmarkPainter(
                    progress: _drawCtrl.value,
                    color: palette.onInverse,
                  ),
                ),
              ),
            );
          },
        );
        break;
      case StepStatus.failed:
        core = AnimatedBuilder(
          animation: _drawCtrl,
          builder: (context, _) => Container(
            width: 20,
            height: 20,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: palette.inverse,
            ),
            child: CustomPaint(
              painter: _XmarkPainter(
                progress: _drawCtrl.value,
                color: palette.onInverse,
              ),
            ),
          ),
        );
        break;
    }

    return RepaintBoundary(child: core);
  }
}

class _SpinPainter extends CustomPainter {
  _SpinPainter({required this.progress, required this.color});
  final double progress;
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.5
      ..strokeCap = StrokeCap.round;
    final rect = Rect.fromCircle(
      center: Offset(size.width / 2, size.height / 2),
      radius: size.width / 2 - 1,
    );
    final start = -math.pi / 2 + progress * 2 * math.pi;
    canvas.drawArc(rect, start, math.pi * 0.5, false, paint);
  }

  @override
  bool shouldRepaint(covariant _SpinPainter old) =>
      old.progress != progress || old.color != color;
}

class _CheckmarkPainter extends CustomPainter {
  _CheckmarkPainter({required this.progress, required this.color});
  final double progress;
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    if (progress <= 0) return;
    final paint = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.6
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;

    final path = Path()
      ..moveTo(size.width * 0.26, size.height * 0.52)
      ..lineTo(size.width * 0.44, size.height * 0.70)
      ..lineTo(size.width * 0.74, size.height * 0.34);

    final out = Path();
    for (final metric in path.computeMetrics()) {
      out.addPath(metric.extractPath(0, metric.length * progress), Offset.zero);
    }
    canvas.drawPath(out, paint);
  }

  @override
  bool shouldRepaint(covariant _CheckmarkPainter old) =>
      old.progress != progress || old.color != color;
}

class _XmarkPainter extends CustomPainter {
  _XmarkPainter({required this.progress, required this.color});
  final double progress;
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    if (progress <= 0) return;
    final paint = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.6
      ..strokeCap = StrokeCap.round;

    final path1 = Path()
      ..moveTo(size.width * 0.32, size.height * 0.32)
      ..lineTo(size.width * 0.68, size.height * 0.68);
    final path2 = Path()
      ..moveTo(size.width * 0.68, size.height * 0.32)
      ..lineTo(size.width * 0.32, size.height * 0.68);

    final out = Path();
    final firstShare = (progress * 2).clamp(0.0, 1.0);
    final secondShare = ((progress - 0.5) * 2).clamp(0.0, 1.0);
    for (final m in path1.computeMetrics()) {
      out.addPath(m.extractPath(0, m.length * firstShare), Offset.zero);
    }
    for (final m in path2.computeMetrics()) {
      out.addPath(m.extractPath(0, m.length * secondShare), Offset.zero);
    }
    canvas.drawPath(out, paint);
  }

  @override
  bool shouldRepaint(covariant _XmarkPainter old) =>
      old.progress != progress || old.color != color;
}
