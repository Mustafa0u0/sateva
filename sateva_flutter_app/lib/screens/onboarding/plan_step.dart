import 'package:flutter/material.dart';

import '../../app_state.dart';
import '../../models/plan.dart';
import '../../theme/colors.dart';
import '../../theme/theme.dart';
import '../../theme/typography.dart';
import '../../widgets/sateva_button.dart';
import '../../widgets/skeleton.dart';

class PlanStep extends StatefulWidget {
  const PlanStep({
    super.key,
    required this.selectedPlanId,
    required this.onSelected,
  });

  final String? selectedPlanId;
  final ValueChanged<String> onSelected;

  @override
  State<PlanStep> createState() => _PlanStepState();
}

class _PlanStepState extends State<PlanStep> {
  final _searchCtrl = TextEditingController();
  String _query = '';
  String _cat = 'all';

  List<Plan>? _plans;
  String? _error;

  @override
  void initState() {
    super.initState();
    _loadPlans();
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadPlans() async {
    setState(() {
      _plans = null;
      _error = null;
    });
    try {
      final state = AppStateScope.read(context);
      final list = await state.catalogCache.getPlans(force: true);
      if (!mounted) return;
      setState(() => _plans = list);
    } catch (_) {
      if (!mounted) return;
      setState(() => _error = "Couldn't load plans");
    }
  }

  String _formatDuration(int seconds) {
    if (seconds <= 0) return '';
    final hours = seconds ~/ 3600;
    if (hours >= 24) {
      final days = hours ~/ 24;
      return '$days ${days == 1 ? "day" : "days"}';
    }
    if (hours > 0) return '$hours ${hours == 1 ? "hour" : "hours"}';
    final minutes = (seconds ~/ 60);
    return '$minutes mins';
  }

  String _formatBytes(int? bytes) {
    if (bytes == null || bytes <= 0) return '';
    var size = bytes.toDouble();
    var idx = 0;
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    while (size >= 1024 && idx < units.length - 1) {
      size /= 1024;
      idx++;
    }
    final p = size >= 100 ? 0 : (size >= 10 ? 1 : 2);
    return '${size.toStringAsFixed(p)} ${units[idx]}';
  }

  List<Plan>? get _filtered {
    if (_plans == null) return null;
    return _plans!.where((p) {
      final dataStr = _formatBytes(p.bytesQuota);
      final durStr = _formatDuration(p.validitySeconds);
      
      // Category filter
      if (_cat == 'hours' && !durStr.contains('hour')) return false;
      if (_cat == 'days' && !durStr.contains('day')) return false;

      // Query filter
      final q = _query.trim().toLowerCase();
      if (q.isEmpty) return true;
      final searchable = '$dataStr $durStr ${p.currency} ${p.price}'.toLowerCase();
      return searchable.contains(q);
    }).toList();
  }

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    final list = _filtered;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(
          'Choose a plan',
          style: SatevaTypography.headingMd.copyWith(color: palette.onSurface),
        ),
        const SizedBox(height: 6),
        Text(
          'Pay only for what you need',
          style: SatevaTypography.caption.copyWith(color: palette.onSurfaceMuted),
        ),
        const SizedBox(height: 16),
        // Search
        Container(
          height: 44,
          decoration: BoxDecoration(
            color: palette.surface,
            borderRadius: BorderRadius.circular(SatevaRadius.control),
          ),
          child: Row(
            children: [
              const SizedBox(width: 12),
              Icon(Icons.search_rounded, size: 16, color: palette.onSurfaceMuted),
              const SizedBox(width: 8),
              Expanded(
                child: TextField(
                  controller: _searchCtrl,
                  onChanged: (v) => setState(() => _query = v),
                  style: SatevaTypography.body.copyWith(color: palette.onSurface),
                  cursorColor: palette.onSurface,
                  cursorWidth: 1,
                  decoration: InputDecoration(
                    hintText: 'Search data or duration',
                    border: InputBorder.none,
                    enabledBorder: InputBorder.none,
                    focusedBorder: InputBorder.none,
                    isDense: true,
                    contentPadding: const EdgeInsets.symmetric(vertical: 12),
                    filled: false,
                  ),
                ),
              ),
              if (_query.isNotEmpty)
                GestureDetector(
                  onTap: () {
                    _searchCtrl.clear();
                    setState(() => _query = '');
                  },
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 8),
                    child: Icon(Icons.close_rounded, size: 14, color: palette.onSurfaceMuted),
                  ),
                ),
              const SizedBox(width: 4),
            ],
          ),
        ),
        const SizedBox(height: 10),
        // Filter chips
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            children: [
              _FilterChip(
                label: 'All',
                active: _cat == 'all',
                onTap: () => setState(() => _cat = 'all'),
              ),
              const SizedBox(width: 8),
              _FilterChip(
                label: 'Hourly',
                active: _cat == 'hours',
                onTap: () => setState(() => _cat = 'hours'),
              ),
              const SizedBox(width: 8),
              _FilterChip(
                label: 'Daily +',
                active: _cat == 'days',
                onTap: () => setState(() => _cat = 'days'),
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),
        // List
        Expanded(
          child: _error != null
              ? Center(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(Icons.cloud_off_rounded, size: 56, color: palette.onSurface),
                      const SizedBox(height: 8),
                      Text(
                        _error!,
                        style: SatevaTypography.headingMd.copyWith(color: palette.onSurface),
                      ),
                      const SizedBox(height: 16),
                      SatevaButton(
                        label: 'Retry',
                        size: SatevaButtonSize.sm,
                        fullWidth: false,
                        variant: SatevaButtonVariant.ghost,
                        onPressed: _loadPlans,
                      ),
                    ],
                  ),
                )
              : list == null
                  ? ListView.separated(
                      padding: const EdgeInsets.only(bottom: 24),
                      itemCount: 4,
                      separatorBuilder: (_, _) => const SizedBox(height: 10),
                      itemBuilder: (_, _) => const Skeleton(width: double.infinity, height: 70),
                    )
                  : list.isEmpty
                      ? Center(
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(Icons.search_rounded, size: 30, color: palette.onSurface),
                              const SizedBox(height: 10),
                              Text(
                                'No plans match your search',
                                style: SatevaTypography.caption.copyWith(color: palette.onSurfaceMuted),
                              ),
                            ],
                          ),
                        )
                      : ListView.separated(
                          padding: const EdgeInsets.only(bottom: 24),
                          itemCount: list.length,
                          separatorBuilder: (_, _) => const SizedBox(height: 10),
                          itemBuilder: (_, i) {
                            final p = list[i];
                            final selected = p.id == widget.selectedPlanId;
                            final dataStr = _formatBytes(p.bytesQuota);
                            final durStr = _formatDuration(p.validitySeconds);
                            final priceStr = '${p.currency} ${p.price.toStringAsFixed(2)}';
                            
                            return GestureDetector(
                              onTap: () => widget.onSelected(p.id),
                              behavior: HitTestBehavior.opaque,
                              child: Container(
                                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                                decoration: BoxDecoration(
                                  color: selected ? palette.surface : Colors.transparent,
                                  borderRadius: BorderRadius.circular(SatevaRadius.card),
                                  border: Border.all(
                                    color: selected ? palette.border : Colors.transparent,
                                    width: SatevaSpacing.hairline,
                                  ),
                                ),
                                child: Row(
                                  children: [
                                    Expanded(
                                      child: Column(
                                        crossAxisAlignment: CrossAxisAlignment.start,
                                        children: [
                                          Text(
                                            '$dataStr · $durStr',
                                            style: SatevaTypography.bodyMedium.copyWith(
                                              color: palette.onSurface,
                                              fontFeatures: SatevaTypography.tnum,
                                            ),
                                          ),
                                          const SizedBox(height: 2),
                                          Text(
                                            priceStr,
                                            style: SatevaTypography.caption.copyWith(
                                              color: palette.onSurfaceMuted,
                                              fontFeatures: SatevaTypography.tnum,
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                    Container(
                                      width: 20,
                                      height: 20,
                                      decoration: BoxDecoration(
                                        shape: BoxShape.circle,
                                        border: Border.all(
                                          color: selected ? Colors.transparent : palette.border,
                                          width: SatevaSpacing.hairline,
                                        ),
                                        color: selected ? palette.inverse : Colors.transparent,
                                      ),
                                      child: selected
                                          ? Icon(Icons.check_rounded, size: 14, color: palette.onInverse)
                                          : null,
                                    ),
                                  ],
                                ),
                              ),
                            );
                          },
                        ),
        ),
      ],
    );
  }
}

class _FilterChip extends StatelessWidget {
  const _FilterChip({
    required this.label,
    required this.active,
    required this.onTap,
  });

  final String label;
  final bool active;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    return GestureDetector(
      onTap: onTap,
      behavior: HitTestBehavior.opaque,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        decoration: BoxDecoration(
          color: active ? palette.onSurface : palette.surface,
          borderRadius: BorderRadius.circular(100),
          border: Border.all(
            color: active ? Colors.transparent : palette.border,
            width: SatevaSpacing.hairline,
          ),
        ),
        child: Text(
          label,
          style: SatevaTypography.bodySm.copyWith(
            color: active ? palette.onInverse : palette.onSurface,
            fontWeight: SatevaTypography.medium,
          ),
        ),
      ),
    );
  }
}
