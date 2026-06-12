import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';

import '../app_state.dart';
import '../models/purchase.dart';
import '../models/usage.dart';
import '../services/motion.dart';
import '../services/purchase_flow.dart';
import '../services/tunnel_service.dart';
import '../theme/colors.dart';
import '../theme/theme.dart';
import '../theme/typography.dart';
import '../widgets/power_button.dart';
import '../widgets/quota_bar.dart';
import '../widgets/ripple_rings.dart';
import '../widgets/sateva_button.dart';
import '../widgets/sateva_logo.dart';
import '../widgets/sateva_refresh_indicator.dart';
import '../widgets/sateva_scaffold.dart';
import '../widgets/status_pill.dart';
import '../l10n/app_localizations.dart';
import 'device_status_screen.dart';
import 'setup_progress_screen.dart';

class HomeTab extends StatefulWidget {
  const HomeTab({
    super.key,
    required this.onBrowsePlans,
  });

  final VoidCallback onBrowsePlans;

  @override
  State<HomeTab> createState() => _HomeTabState();
}

class _HomeTabState extends State<HomeTab> {
  Timer? _usageTimer;
  bool _powerBusy = false;
  PendingPurchase? _pendingPurchase;
  bool _isRefreshing = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _checkPendingPurchase();
      AppStateScope.read(context).refreshUsage();
    });
    _restartUsageTimer();
  }

  // Hidden entry point: a long-press on the Sateva logo opens the Device Status
  // screen, but ONLY on an MDM-managed device. On every end-customer phone
  // isManagedDevice() returns false and this does nothing.
  Future<void> _openDeviceStatusIfManaged() async {
    final navigator = Navigator.of(context);
    final managed = await AppStateScope.read(context).mdm.isManagedDevice();
    if (!managed || !mounted) return;
    await navigator.push(
      PageRouteBuilder(
        pageBuilder: (context, anim, secondaryAnim) => const DeviceStatusScreen(),
        transitionDuration: const Duration(milliseconds: 250),
        reverseTransitionDuration: const Duration(milliseconds: 250),
        transitionsBuilder: (context, anim, secondaryAnim, child) {
          final curved = CurvedAnimation(parent: anim, curve: Curves.easeInOut);
          return FadeTransition(
            opacity: curved,
            child: SlideTransition(
              position: Tween(begin: const Offset(0, 0.04), end: Offset.zero).animate(curved),
              child: child,
            ),
          );
        },
      ),
    );
  }

  Future<void> _checkPendingPurchase() async {
    final flow = PurchaseFlow(AppStateScope.read(context));
    final pending = await flow.readPending();
    if (mounted) {
      setState(() {
        _pendingPurchase = pending;
      });
    }
  }

  Future<void> _resumeSetup(PendingPurchase pending) async {
    await Navigator.of(context).push(
      PageRouteBuilder(
        pageBuilder: (context, anim, _) {
          return SetupProgressScreen(
            pending: pending,
            onComplete: () {
              Navigator.of(context).pop();
            },
            onAbort: () => Navigator.of(context).pop(),
          );
        },
        transitionDuration: const Duration(milliseconds: 250),
        reverseTransitionDuration: const Duration(milliseconds: 250),
        transitionsBuilder: (_, anim, _, child) {
          final curved = CurvedAnimation(parent: anim, curve: Curves.easeInOut);
          return FadeTransition(
            opacity: curved,
            child: SlideTransition(
              position: Tween(begin: const Offset(0, 0.04), end: Offset.zero).animate(curved),
              child: child,
            ),
          );
        },
      ),
    );
    _checkPendingPurchase();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _restartUsageTimer();
  }

  void _restartUsageTimer() {
    _usageTimer?.cancel();
    _usageTimer = Timer.periodic(const Duration(seconds: 30), (_) {
      if (!mounted) return;
      final state = AppStateScope.read(context);
      if (state.activePurchase != null) state.refreshUsage();
    });
  }

  @override
  void dispose() {
    _usageTimer?.cancel();
    super.dispose();
  }

  Future<void> _togglePower() async {
    if (_powerBusy) return;
    final state = AppStateScope.read(context);
    final active = state.activePurchase;
    if (active == null) return;
    setState(() => _powerBusy = true);
    try {
      final tunnelState = state.tunnelState;
      if (tunnelState == TunnelState.connected) {
        await state.tunnel.disconnect();
      } else {
        await state.tunnel.connect();
      }
    } catch (_) {
      // Tunnel service handles state updates; surface errors briefly.
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Tunnel didn\'t respond. Try again.')),
        );
      }
    } finally {
      if (mounted) setState(() => _powerBusy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final state = AppStateScope.of(context);
    final palette = SatevaPalette.of(context);
    final active = state.activePurchase;
    final tunnel = state.tunnelState;
    final usage = state.currentUsage;
    final lifecycle = state.lifecycleState;

    return SatevaScaffold(
      body: SatevaRefreshIndicator(
        onRefresh: () async {
          await Future.wait([
            state.refreshPurchases(),
            state.refreshUsage(),
            _checkPendingPurchase(),
          ]);
        },
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          children: [
            const SizedBox(height: SatevaSpacing.lg),
            Row(
              children: [
                GestureDetector(
                  behavior: HitTestBehavior.opaque,
                  onLongPress: _openDeviceStatusIfManaged,
                  child: const SatevaLogo(height: SatevaLogo.appChrome),
                ),
                const Spacer(),
                if (active != null) ...[
                  _statusPillFor(tunnel, usage),
                  const SizedBox(width: 8),
                ],
                IconButton(
                  icon: _isRefreshing
                      ? SizedBox(
                          width: 20,
                          height: 20,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            valueColor: AlwaysStoppedAnimation<Color>(palette.onSurface),
                          ),
                        )
                      : Icon(Icons.refresh_rounded, color: palette.onSurface),
                  onPressed: _isRefreshing
                      ? null
                      : () async {
                          setState(() => _isRefreshing = true);
                          try {
                            final state = AppStateScope.read(context);
                            await Future.wait([
                              state.refreshPurchases(),
                              state.refreshUsage(),
                              _checkPendingPurchase(),
                            ]);
                          } finally {
                            if (mounted) setState(() => _isRefreshing = false);
                          }
                        },
                ),
              ],
            ),
            const SizedBox(height: SatevaSpacing.xxl),
            if (_pendingPurchase != null && lifecycle == PlanLifecycleState.none)
              _ResumeSetupCard(
                pending: _pendingPurchase!,
                onResume: () => _resumeSetup(_pendingPurchase!),
              ),
            if (lifecycle == PlanLifecycleState.none)
              _NoPlanBody(onBrowsePlans: widget.onBrowsePlans)
            else if (lifecycle == PlanLifecycleState.expired)
              _ExpiredBody(onBrowsePlans: widget.onBrowsePlans)
            else
              _ActiveBody(
                tunnel: tunnel,
                purchase: active ?? (state.purchasesList.isNotEmpty ? state.purchasesList.first : const Purchase(
                  id: '',
                  status: 'expired',
                  amount: 0,
                  currency: 'USD',
                  packageName: 'Plan Ended',
                  createdAt: '',
                )),
                usage: usage,
                powerBusy: _powerBusy,
                onTogglePower: _togglePower,
                palette: palette,
                l10n: AppLocalizations.of(context)!,
              ),
            const SizedBox(height: SatevaSpacing.xl),
          ],
        ),
      ),
    );
  }

  Widget _statusPillFor(TunnelState state, Usage? usage) {
    final expired = usage?.expiresAtDateTime?.isBefore(DateTime.now()) ?? false;
    if (expired) return const StatusPill(state: StatusPillState.expired);
    switch (state) {
      case TunnelState.connected:
        return const StatusPill(state: StatusPillState.connected);
      case TunnelState.disconnected:
      case TunnelState.unknown:
        return const StatusPill(state: StatusPillState.paused);
      case TunnelState.connecting:
      case TunnelState.disconnecting:
        return const StatusPill(state: StatusPillState.connecting);
    }
  }
}

class _ActiveBody extends StatelessWidget {
  const _ActiveBody({
    required this.tunnel,
    required this.purchase,
    required this.usage,
    required this.powerBusy,
    required this.onTogglePower,
    required this.palette,
    required this.l10n,
  });

  final TunnelState tunnel;
  final Purchase purchase;
  final Usage? usage;
  final bool powerBusy;
  final VoidCallback onTogglePower;
  final SatevaPalette palette;
  final AppLocalizations l10n;

  PowerState _powerState() {
    if (powerBusy) {
      return tunnel == TunnelState.connected
          ? PowerState.disconnecting
          : PowerState.connecting;
    }
    switch (tunnel) {
      case TunnelState.connected:
        return PowerState.on;
      case TunnelState.connecting:
        return PowerState.connecting;
      case TunnelState.disconnecting:
        return PowerState.disconnecting;
      case TunnelState.disconnected:
      case TunnelState.unknown:
        return PowerState.off;
    }
  }

  String _powerLabel() {
    switch (tunnel) {
      case TunnelState.connected:
        return l10n.tapToDisconnect;
      case TunnelState.connecting:
        return l10n.connectingEllipsis;
      case TunnelState.disconnecting:
        return l10n.disconnectingEllipsis;
      case TunnelState.disconnected:
      case TunnelState.unknown:
        return l10n.tunnelIsOffTapToConnect;
    }
  }

  String _formatTime(int seconds) {
    if (seconds <= 0) return '0m';
    final h = seconds ~/ 3600;
    final m = (seconds % 3600) ~/ 60;
    if (h <= 0) return '${m}m';
    if (h >= 24) {
      final days = h ~/ 24;
      final hours = h % 24;
      if (hours <= 0) return '${days}d';
      return '${days}d ${hours}h';
    }
    return '${h}h ${m}m';
  }

  String _formatBytes(int bytes) {
    if (bytes <= 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    var size = bytes.toDouble();
    var idx = 0;
    while (size >= 1024 && idx < units.length - 1) {
      size /= 1024;
      idx++;
    }
    final precision = size >= 100 ? 0 : (size >= 10 ? 1 : 2);
    return '${size.toStringAsFixed(precision)} ${units[idx]}';
  }

  @override
  Widget build(BuildContext context) {
    final remainingTime = usage?.remainingSeconds ?? 0;
    final quota = usage?.bytesQuota;
    final used = usage?.bytesUsed ?? 0;
    final fraction = usage?.bytesFraction;

    final connected = tunnel == TunnelState.connected;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Center(
          child: RippleRings(
            size: 120, // explicitly set for outer boundary
            enabled: connected && !powerBusy,
            child: PowerButton(
              size: 120,
              state: _powerState(),
              onTap: powerBusy ? null : onTogglePower,
            ),
          ),
        ),
        const SizedBox(height: SatevaSpacing.lg),
        Center(
          child: AnimatedSwitcher(
            duration: const Duration(milliseconds: 200),
            child: Text(
              _powerLabel(),
              key: ValueKey(_powerLabel()),
              style: SatevaTypography.bodySm.copyWith(
                color: palette.onSurfaceMuted,
              ),
              textAlign: TextAlign.center,
            ),
          ),
        ),
        const SizedBox(height: SatevaSpacing.lg),
        Container(
          padding: const EdgeInsets.all(SatevaSpacing.lg),
          decoration: BoxDecoration(
            color: palette.surface,
            borderRadius: BorderRadius.circular(SatevaRadius.card),
            border: Border.all(color: palette.border, width: SatevaSpacing.hairline),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Icon(Icons.vpn_key_rounded, size: 18, color: palette.inverse),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      purchase.packageName,
                      style: SatevaTypography.bodyMedium.copyWith(
                        color: palette.onSurface,
                        fontWeight: SatevaTypography.semiBold,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: SatevaSpacing.md),
              Divider(color: palette.border, height: 1),
              const SizedBox(height: SatevaSpacing.md),
              _buildDetailRow('Speed Limit', '${purchase.downMbps?.toStringAsFixed(0) ?? '—'}/${purchase.upMbps?.toStringAsFixed(0) ?? '—'} Mbps', palette),
              if (purchase.voucherCode != null && purchase.voucherCode!.isNotEmpty) ...[
                const SizedBox(height: SatevaSpacing.sm),
                _buildDetailRow('Voucher Code', purchase.voucherCode!, palette),
              ],
              if (purchase.wireguardIpCidr != null && purchase.wireguardIpCidr!.isNotEmpty) ...[
                const SizedBox(height: SatevaSpacing.sm),
                _buildDetailRow('IP Address', purchase.wireguardIpCidr!, palette),
              ],
              const SizedBox(height: SatevaSpacing.sm),
              _buildDetailRow('Price Paid', '${purchase.currency} ${purchase.amount.toStringAsFixed(2)}', palette),
            ],
          ),
        ),
        const SizedBox(height: SatevaSpacing.xxl),
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              child: _StatCard(
                palette: palette,
                title: l10n.dataBalance,
                value: quota == null ? l10n.unlimited : _formatBytes(quota - used),
                progress: fraction,
              ),
            ),
            const SizedBox(width: SatevaSpacing.md),
            Expanded(
              child: _StatCard(
                palette: palette,
                title: l10n.dataUsed,
                value: _formatBytes(used),
              ),
            ),
          ],
        ),
        const SizedBox(height: SatevaSpacing.md),
        _StatCard(
          palette: palette,
          title: l10n.timeLeft,
          value: _formatTime(remainingTime),
        ),
        if (tunnel != TunnelState.connected && tunnel != TunnelState.connecting) ...[
          const SizedBox(height: SatevaSpacing.xl),
          SatevaButton(
            label: l10n.reconnect,
            onPressed: powerBusy ? null : onTogglePower,
            busy: powerBusy,
          )
              .animate()
              .scaleXY(begin: 1.0, end: 1.03, duration: 200.ms, curve: Curves.easeOut)
              .then()
              .scaleXY(begin: 1.03, end: 1.0, duration: 200.ms, curve: Curves.easeOut),
        ],
      ],
    );
  }

  Widget _buildDetailRow(String label, String value, SatevaPalette palette) {
    return Row(
      children: [
        Text(
          label,
          style: SatevaTypography.bodySm.copyWith(color: palette.onSurfaceMuted),
        ),
        const Spacer(),
        Text(
          value,
          style: SatevaTypography.bodySm.copyWith(
            color: palette.onSurface,
            fontWeight: SatevaTypography.medium,
          ),
        ),
      ],
    );
  }
}

class _StatCard extends StatelessWidget {
  const _StatCard({
    required this.palette,
    required this.title,
    required this.value,
    this.progress,
  });

  final SatevaPalette palette;
  final String title;
  final String value;
  final double? progress;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(SatevaSpacing.lg),
      decoration: BoxDecoration(
        color: palette.surface,
        borderRadius: BorderRadius.circular(SatevaRadius.card),
        border: Border.all(color: palette.border, width: SatevaSpacing.hairline),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(
            title,
            style: SatevaTypography.captionSm.copyWith(color: palette.onSurfaceMuted),
          ),
          const SizedBox(height: SatevaSpacing.xs),
          Text(
            value,
            style: SatevaTypography.bodyMedium.copyWith(
              color: palette.onSurface,
              fontFeatures: SatevaTypography.tnum,
            ),
          ),
          if (progress != null) ...[
            const SizedBox(height: SatevaSpacing.md),
            QuotaBar(value: progress!),
          ],
        ],
      ),
    );
  }
}

class _NoPlanBody extends StatelessWidget {
  const _NoPlanBody({required this.onBrowsePlans});

  final VoidCallback onBrowsePlans;

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    final l10n = AppLocalizations.of(context)!;
    final reduce = Motion.reduceOf(context);
    final entrance = reduce ? 0.ms : 240.ms;

    Widget staged(Widget w, int delayMs) => w
        .animate(delay: Duration(milliseconds: delayMs))
        .fadeIn(duration: entrance, curve: Curves.easeOutCubic)
        .moveY(begin: reduce ? 0 : 10, end: 0, duration: entrance, curve: Curves.easeOutCubic);

    Widget icon = Icon(Icons.shield_outlined, size: 96, color: palette.onSurfaceMuted);
    if (!reduce) {
      icon = icon
          .animate(onPlay: (c) => c.repeat(reverse: true))
          .fadeIn(duration: 0.ms)
          .custom(
            duration: 2000.ms,
            builder: (_, value, child) => Opacity(
              opacity: 0.85 + (0.15 * value),
              child: child,
            ),
          );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const SizedBox(height: SatevaSpacing.xxl),
        staged(Center(child: RepaintBoundary(child: icon)), 0),
        const SizedBox(height: SatevaSpacing.xl),
        staged(
          Center(
            child: Text(
              l10n.noActivePlan,
              style: SatevaTypography.headingMd.copyWith(color: palette.onSurface),
            ),
          ),
          60,
        ),
        const SizedBox(height: SatevaSpacing.sm),
        staged(
          Center(
            child: Text(
              l10n.pickAPlanToGetOnline,
              style: SatevaTypography.bodySm.copyWith(color: palette.onSurfaceMuted),
            ),
          ),
          120,
        ),
        const SizedBox(height: SatevaSpacing.xxl),
        staged(SatevaButton(label: l10n.browsePlans, onPressed: onBrowsePlans), 180),
      ],
    );
  }
}

class _ExpiredBody extends StatelessWidget {
  const _ExpiredBody({required this.onBrowsePlans});

  final VoidCallback onBrowsePlans;

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    final l10n = AppLocalizations.of(context)!;
    final state = AppStateScope.of(context);
    final purchase = state.activePurchase;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (purchase != null) ...[
          Opacity(
            opacity: 0.5,
            child: Container(
              padding: const EdgeInsets.all(SatevaSpacing.lg),
              decoration: BoxDecoration(
                color: palette.surface,
                borderRadius: BorderRadius.circular(SatevaRadius.card),
                border: Border.all(color: palette.border, width: SatevaSpacing.hairline),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    purchase.packageName,
                    style: SatevaTypography.bodyMedium.copyWith(
                      color: palette.onSurface,
                      decoration: TextDecoration.lineThrough,
                    ),
                  ),
                  const SizedBox(height: SatevaSpacing.xs),
                  Text(
                    l10n.planEnded,
                    style: SatevaTypography.bodySm.copyWith(
                      color: palette.onSurfaceMuted,
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: SatevaSpacing.xxl),
        ],
        SatevaButton(
          label: l10n.renewThisPlan,
          onPressed: () {
            // Should theoretically repurchase this exact plan. 
            // For now, route to Browse plans
            onBrowsePlans();
          },
        ),
        const SizedBox(height: SatevaSpacing.md),
        SatevaButton(
          label: l10n.chooseNewPlan,
          variant: SatevaButtonVariant.ghost,
          onPressed: onBrowsePlans,
        ),
      ],
    );
  }
}

class _ResumeSetupCard extends StatelessWidget {
  const _ResumeSetupCard({
    required this.pending,
    required this.onResume,
  });

  final PendingPurchase pending;
  final VoidCallback onResume;

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    final l10n = AppLocalizations.of(context)!;

    return Container(
      margin: const EdgeInsets.only(bottom: SatevaSpacing.lg),
      padding: const EdgeInsets.all(SatevaSpacing.lg),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: [
            palette.surface,
            palette.surface.withValues(alpha: 0.8),
          ],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(SatevaRadius.card),
        border: Border.all(
          color: palette.inverse.withValues(alpha: 0.3),
          width: 1.5,
        ),
        boxShadow: [
          BoxShadow(
            color: palette.inverse.withValues(alpha: 0.08),
            blurRadius: 12,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: palette.inverse.withValues(alpha: 0.1),
                  shape: BoxShape.circle,
                ),
                child: Icon(
                  Icons.vpn_key_outlined,
                  color: palette.inverse,
                  size: 20,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      l10n.resumeSetup,
                      style: SatevaTypography.bodyMedium.copyWith(
                        color: palette.onSurface,
                        fontWeight: SatevaTypography.semiBold,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      l10n.resumeSetupDesc,
                      style: SatevaTypography.caption.copyWith(
                        color: palette.onSurfaceMuted,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: SatevaSpacing.md),
          SatevaButton(
            label: l10n.continueText,
            size: SatevaButtonSize.sm,
            onPressed: onResume,
          ),
        ],
      ),
    );
  }
}

