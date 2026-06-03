import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';

import '../../app_state.dart';
import '../../models/plan.dart';
import '../../theme/colors.dart';
import '../../theme/theme.dart';
import '../../theme/typography.dart';
import '../../widgets/plan_card.dart';
import '../../widgets/sateva_refresh_indicator.dart';
import '../../widgets/sateva_scaffold.dart';
import '../../widgets/skeleton.dart';

enum _DurationFilter { all, daily, weekly, monthly }

extension on _DurationFilter {
  String get label => switch (this) {
        _DurationFilter.all => 'All',
        _DurationFilter.daily => 'Daily',
        _DurationFilter.weekly => 'Weekly',
        _DurationFilter.monthly => 'Monthly',
      };

  bool matches(int validitySeconds) {
    switch (this) {
      case _DurationFilter.all:
        return true;
      case _DurationFilter.daily:
        return validitySeconds > 0 && validitySeconds <= 86400;
      case _DurationFilter.weekly:
        return validitySeconds > 86400 && validitySeconds <= 7 * 86400;
      case _DurationFilter.monthly:
        return validitySeconds > 7 * 86400;
    }
  }
}

class ChoosePackageStep extends StatefulWidget {
  const ChoosePackageStep({
    super.key,
    required this.onPlanSelected,
    required this.onBack,
  });

  final ValueChanged<String> onPlanSelected;
  final VoidCallback onBack;

  @override
  State<ChoosePackageStep> createState() => _ChoosePackageStepState();
}

class _ChoosePackageStepState extends State<ChoosePackageStep> {
  List<Plan>? _plans;
  String? _error;
  bool _refreshing = false;
  int _loadTick = 0;
  final TextEditingController _searchController = TextEditingController();
  String _searchQuery = '';
  _DurationFilter _filter = _DurationFilter.all;

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  void initState() {
    super.initState();
    _load(force: false);
  }

  Future<void> _load({required bool force}) async {
    final cache = AppStateScope.read(context).catalogCache;
    setState(() => _refreshing = true);
    try {
      final plans = await cache.getPlans(force: force);
      if (!mounted) return;
      setState(() {
        _plans = plans;
        _error = null;
        _loadTick++;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = 'Could not load plans.');
    } finally {
      if (mounted) setState(() => _refreshing = false);
    }
  }

  String _formatDuration(int seconds) {
    if (seconds <= 0) return '';
    final h = seconds ~/ 3600;
    if (h >= 24) return '${h ~/ 24}d';
    if (h > 0) return '${h}h';
    return '${seconds ~/ 60}m';
  }

  String _formatBytes(int? bytes) {
    if (bytes == null || bytes <= 0) return '';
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

  List<Plan> _applyFilters(List<Plan> plans) {
    final q = _searchQuery.trim().toLowerCase();
    return plans.where((p) {
      if (!_filter.matches(p.validitySeconds)) return false;
      if (q.isEmpty) return true;
      return p.name.toLowerCase().contains(q) ||
          p.code.toLowerCase().contains(q);
    }).toList();
  }

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    final all = _plans;
    final filtered = all == null ? const <Plan>[] : _applyFilters(all);

    return SatevaScaffold(
      body: SatevaRefreshIndicator(
        onRefresh: () => _load(force: true),
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          children: [
            const SizedBox(height: SatevaSpacing.md),
            Row(
              children: [
                IconButton(
                  icon: Icon(Icons.arrow_back_rounded, color: palette.onSurface),
                  onPressed: widget.onBack,
                ),
              ],
            ),
            const SizedBox(height: SatevaSpacing.sm),
            Text(
              'Choose a plan',
              style: SatevaTypography.headingLg.copyWith(color: palette.onSurface),
            ),
            const SizedBox(height: SatevaSpacing.lg),
            _SearchField(
              controller: _searchController,
              onChanged: (v) => setState(() => _searchQuery = v),
              enabled: all != null,
            ),
            const SizedBox(height: SatevaSpacing.md),
            _FilterChips(
              selected: _filter,
              onSelect: (f) => setState(() => _filter = f),
            ),
            const SizedBox(height: SatevaSpacing.lg),
            _buildBody(palette, all, filtered),
            const SizedBox(height: SatevaSpacing.xl),
          ],
        ),
      ),
    );
  }

  Widget _buildBody(SatevaPalette palette, List<Plan>? all, List<Plan> filtered) {
    if (all == null && _refreshing) {
      return Column(
        children: List.generate(
          3,
          (i) => Padding(
            padding: EdgeInsets.only(bottom: i == 2 ? 0 : SatevaSpacing.md),
            child: const SkeletonBox(height: 96),
          ),
        ),
      );
    }
    if (all == null && _error != null) {
      return Column(
        children: [
          Text(_error!, style: SatevaTypography.bodySm.copyWith(color: palette.onSurface)),
          const SizedBox(height: SatevaSpacing.md),
          TextButton(onPressed: () => _load(force: true), child: const Text('Try again')),
        ],
      );
    }
    if (all == null || all.isEmpty) {
      return Padding(
        padding: const EdgeInsets.symmetric(vertical: SatevaSpacing.xl),
        child: Text(
          'No plans available right now.',
          style: SatevaTypography.bodySm.copyWith(color: palette.onSurfaceMuted),
        ),
      );
    }
    if (filtered.isEmpty) {
      return Padding(
        padding: const EdgeInsets.symmetric(vertical: SatevaSpacing.xl),
        child: Column(
          children: [
            Text(
              'No plans match your filter.',
              style: SatevaTypography.bodySm.copyWith(color: palette.onSurfaceMuted),
            ),
            const SizedBox(height: SatevaSpacing.sm),
            TextButton(
              onPressed: () {
                _searchController.clear();
                setState(() {
                  _searchQuery = '';
                  _filter = _DurationFilter.all;
                });
              },
              child: const Text('Clear filters'),
            ),
          ],
        ),
      );
    }
    return Column(
      key: ValueKey('$_loadTick-${filtered.length}'),
      children: List.generate(filtered.length, (i) {
        final p = filtered[i];
        final bytes = _formatBytes(p.bytesQuota);
        final dur = _formatDuration(p.validitySeconds);
        final priceLabel = '${p.currency} ${p.price.toStringAsFixed(2)}';
        return Padding(
          padding: EdgeInsets.only(bottom: i == filtered.length - 1 ? 0 : SatevaSpacing.md),
          child: PlanCard(
            data: PlanCardData(
              name: p.name,
              validityLabel: dur.isEmpty ? '—' : dur,
              priceLabel: priceLabel,
              speedLabel: '${p.downMbps.toStringAsFixed(0)}/${p.upMbps.toStringAsFixed(0)} Mbps',
              bytesLabel: bytes,
            ),
            compact: true,
            onTap: () => widget.onPlanSelected(p.id),
          )
              .animate(delay: Duration(milliseconds: i * 60))
              .fadeIn(duration: 250.ms, curve: Curves.easeOutCubic)
              .moveY(begin: 16, end: 0, duration: 250.ms, curve: Curves.easeOutCubic),
        );
      }),
    );
  }
}

class _SearchField extends StatelessWidget {
  const _SearchField({
    required this.controller,
    required this.onChanged,
    this.enabled = true,
  });

  final TextEditingController controller;
  final ValueChanged<String> onChanged;
  final bool enabled;

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    return TextField(
      controller: controller,
      enabled: enabled,
      onChanged: onChanged,
      textInputAction: TextInputAction.search,
      style: SatevaTypography.body.copyWith(color: palette.onSurface),
      cursorColor: palette.onSurface,
      cursorWidth: 1,
      decoration: InputDecoration(
        hintText: 'Search plans',
        prefixIcon: Icon(Icons.search_rounded, size: 18, color: palette.onSurfaceMuted),
        suffixIcon: controller.text.isEmpty
            ? null
            : IconButton(
                icon: Icon(Icons.close_rounded, size: 18, color: palette.onSurfaceMuted),
                onPressed: () {
                  controller.clear();
                  onChanged('');
                },
              ),
        isDense: true,
        contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
      ),
    );
  }
}

class _FilterChips extends StatelessWidget {
  const _FilterChips({required this.selected, required this.onSelect});

  final _DurationFilter selected;
  final ValueChanged<_DurationFilter> onSelect;

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);

    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      physics: const ClampingScrollPhysics(),
      child: Row(
        children: List.generate(_DurationFilter.values.length, (i) {
          final f = _DurationFilter.values[i];
          final isSelected = f == selected;
          return Padding(
            padding: EdgeInsets.only(
              right: i == _DurationFilter.values.length - 1 ? 0 : SatevaSpacing.sm,
            ),
            child: Material(
              color: isSelected ? palette.inverse : Colors.transparent,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(SatevaRadius.pill),
                side: BorderSide(
                  color: isSelected ? palette.inverse : palette.border,
                  width: SatevaSpacing.hairline,
                ),
              ),
              child: InkWell(
                borderRadius: BorderRadius.circular(SatevaRadius.pill),
                onTap: () => onSelect(f),
                splashFactory: NoSplash.splashFactory,
                highlightColor: palette.surface,
                child: Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: SatevaSpacing.md,
                    vertical: 6,
                  ),
                  child: AnimatedDefaultTextStyle(
                    duration: const Duration(milliseconds: 160),
                    style: SatevaTypography.captionMedium.copyWith(
                      color: isSelected ? palette.onInverse : palette.onSurface,
                    ),
                    child: Text(f.label),
                  ),
                ),
              ),
            ),
          );
        }),
      ),
    );
  }
}
