import 'package:flutter/material.dart';

import '../app_state.dart';
import '../theme/colors.dart';
import '../theme/theme.dart';
import '../theme/typography.dart';
import '../widgets/sateva_button.dart';
import '../widgets/sateva_refresh_indicator.dart';
import '../widgets/sateva_scaffold.dart';

/// Hidden operations screen for an MDM-managed Sateva broadcast device.
///
/// Reached ONLY via a long-press on the Sateva logo in the Home tab, and ONLY
/// when MdmService.isManagedDevice() is true. End customers never see this — for
/// them the long-press is inert and the normal app runs unchanged.
class DeviceStatusScreen extends StatefulWidget {
  const DeviceStatusScreen({super.key});

  @override
  State<DeviceStatusScreen> createState() => _DeviceStatusScreenState();
}

class _DeviceStatusScreenState extends State<DeviceStatusScreen> {
  Map<String, dynamic> _status = const {};
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _refresh());
  }

  Future<void> _refresh() async {
    final mdm = AppStateScope.read(context).mdm;
    final status = await mdm.getDeviceStatus();
    if (mounted) {
      setState(() {
        _status = status;
        _loading = false;
      });
    }
  }

  bool _flag(String key) => _status[key] == true;
  String _text(String key, {String fallback = '—'}) {
    final value = _status[key];
    return value == null || '$value'.isEmpty ? fallback : '$value';
  }

  int _int(String key) {
    final value = _status[key];
    if (value is int) return value;
    if (value is num) return value.toInt();
    return int.tryParse('$value') ?? 0;
  }

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);

    return SatevaScaffold(
      appBar: AppBar(
        title: Text('Device Status', style: SatevaTypography.headingMd.copyWith(color: palette.onSurface)),
        leading: IconButton(
          icon: Icon(Icons.arrow_back_rounded, color: palette.onSurface),
          onPressed: () => Navigator.of(context).pop(),
        ),
      ),
      body: SatevaRefreshIndicator(
        onRefresh: _refresh,
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          children: [
            const SizedBox(height: SatevaSpacing.lg),
            _StatusCard(
              palette: palette,
              icon: Icons.wifi_rounded,
              title: 'Upstream WiFi',
              rows: [
                _Row('SSID', _text('wifi_ssid')),
                _Row('Signal', _text('wifi_signal')),
              ],
              indicatorOn: _flag('wifi_connected'),
              indicatorLabel: _flag('wifi_connected') ? 'Connected' : 'Disconnected',
            ),
            const SizedBox(height: SatevaSpacing.md),
            _StatusCard(
              palette: palette,
              icon: Icons.vpn_lock_rounded,
              title: 'WireGuard tunnel',
              rows: [
                _Row('Uptime', _text('vpn_uptime')),
              ],
              indicatorOn: _flag('vpn_active'),
              indicatorLabel: _flag('vpn_active') ? 'Active' : 'Inactive',
            ),
            const SizedBox(height: SatevaSpacing.md),
            _StatusCard(
              palette: palette,
              icon: Icons.cell_tower_rounded,
              title: 'Hotspot broadcast',
              rows: [
                _Row('Broadcast SSID', _text('hotspot_ssid')),
                _Row('Connected users', '${_int('current_users')}'),
              ],
              indicatorOn: _flag('hotspot_broadcasting'),
              indicatorLabel: _flag('hotspot_broadcasting') ? 'Broadcasting' : 'Off',
            ),
            const SizedBox(height: SatevaSpacing.md),
            _StatusCard(
              palette: palette,
              icon: Icons.insights_rounded,
              title: "Today's stats",
              rows: [
                _Row('Data delivered', '${_int('data_used_today_mb')} MB'),
                _Row('Users served', '${_int('current_users')}'),
                _Row('Revenue', '\$${(_int('revenue_today_cents') / 100).toStringAsFixed(2)}'),
              ],
            ),
            const SizedBox(height: SatevaSpacing.xl),
            SatevaButton(
              label: 'Restart WiFi',
              leadingIcon: Icons.wifi_rounded,
              variant: SatevaButtonVariant.ghost,
              onPressed: () async {
                await AppStateScope.read(context).mdm.restartWifi();
                await _refresh();
              },
            ),
            const SizedBox(height: SatevaSpacing.sm),
            SatevaButton(
              label: 'Restart VPN',
              leadingIcon: Icons.vpn_lock_rounded,
              variant: SatevaButtonVariant.ghost,
              onPressed: () async {
                await AppStateScope.read(context).mdm.restartVpn();
                await _refresh();
              },
            ),
            const SizedBox(height: SatevaSpacing.sm),
            SatevaButton(
              label: 'View logs',
              leadingIcon: Icons.receipt_long_rounded,
              variant: SatevaButtonVariant.ghost,
              onPressed: () => _showLogs(context, palette),
            ),
            if (_loading) ...[
              const SizedBox(height: SatevaSpacing.lg),
              Center(
                child: Text(
                  'Reading device status…',
                  style: SatevaTypography.bodySm.copyWith(color: palette.onSurfaceMuted),
                ),
              ),
            ],
            const SizedBox(height: SatevaSpacing.xl),
          ],
        ),
      ),
    );
  }

  void _showLogs(BuildContext context, SatevaPalette palette) {
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: palette.surface,
      builder: (_) => Padding(
        padding: const EdgeInsets.all(SatevaSpacing.lg),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Recent events', style: SatevaTypography.headingMd.copyWith(color: palette.onSurface)),
            const SizedBox(height: SatevaSpacing.md),
            Text(
              _text('logs', fallback: 'No recent events reported by this device.'),
              style: SatevaTypography.bodySm.copyWith(color: palette.onSurfaceMuted),
            ),
          ],
        ),
      ),
    );
  }
}

class _Row {
  const _Row(this.label, this.value);
  final String label;
  final String value;
}

class _StatusCard extends StatelessWidget {
  const _StatusCard({
    required this.palette,
    required this.icon,
    required this.title,
    required this.rows,
    this.indicatorOn,
    this.indicatorLabel,
  });

  final SatevaPalette palette;
  final IconData icon;
  final String title;
  final List<_Row> rows;
  final bool? indicatorOn;
  final String? indicatorLabel;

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
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(icon, size: 20, color: palette.onSurface),
              const SizedBox(width: SatevaSpacing.sm),
              Text(title, style: SatevaTypography.bodyMedium.copyWith(color: palette.onSurface)),
              const Spacer(),
              if (indicatorOn != null)
                Row(
                  children: [
                    Container(
                      width: 8,
                      height: 8,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: indicatorOn! ? const Color(0xFF31786B) : palette.onSurfaceMuted,
                      ),
                    ),
                    const SizedBox(width: SatevaSpacing.xs),
                    Text(
                      indicatorLabel ?? '',
                      style: SatevaTypography.captionMedium.copyWith(color: palette.onSurfaceMuted),
                    ),
                  ],
                ),
            ],
          ),
          if (rows.isNotEmpty) const SizedBox(height: SatevaSpacing.md),
          for (final row in rows) ...[
            Padding(
              padding: const EdgeInsets.symmetric(vertical: SatevaSpacing.xs),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(row.label, style: SatevaTypography.bodySm.copyWith(color: palette.onSurfaceMuted)),
                  Text(row.value, style: SatevaTypography.bodySmMedium.copyWith(color: palette.onSurface)),
                ],
              ),
            ),
          ],
        ],
      ),
    );
  }
}
