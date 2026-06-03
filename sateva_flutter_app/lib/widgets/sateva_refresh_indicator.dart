import 'package:flutter/material.dart';

import '../theme/colors.dart';

class SatevaRefreshIndicator extends StatefulWidget {
  const SatevaRefreshIndicator({
    super.key,
    required this.onRefresh,
    required this.child,
  });

  final Future<void> Function() onRefresh;
  final Widget child;

  @override
  State<SatevaRefreshIndicator> createState() => _SatevaRefreshIndicatorState();
}

class _SatevaRefreshIndicatorState extends State<SatevaRefreshIndicator> with SingleTickerProviderStateMixin {
  static const double _maxDragOffset = 100.0;
  double _dragOffset = 0.0;
  bool _isRefreshing = false;
  late final AnimationController _spinCtrl;

  @override
  void initState() {
    super.initState();
    _spinCtrl = AnimationController(vsync: this, duration: const Duration(milliseconds: 1000));
  }

  @override
  void dispose() {
    _spinCtrl.dispose();
    super.dispose();
  }

  bool _handleScrollNotification(ScrollNotification notification) {
    if (_isRefreshing) return false;

    if (notification is ScrollUpdateNotification) {
      if (notification.metrics.pixels < 0) {
        setState(() {
          _dragOffset = -notification.metrics.pixels;
        });
      } else {
        if (_dragOffset != 0) {
          setState(() => _dragOffset = 0);
        }
      }
    } else if (notification is ScrollEndNotification) {
      if (_dragOffset > _maxDragOffset * 0.8 && !_isRefreshing) {
        _startRefresh();
      } else {
        setState(() => _dragOffset = 0);
      }
    }
    return false;
  }

  Future<void> _startRefresh() async {
    setState(() {
      _isRefreshing = true;
      _dragOffset = _maxDragOffset;
    });
    _spinCtrl.repeat();
    await widget.onRefresh();
    if (mounted) {
      _spinCtrl.stop();
      setState(() {
        _isRefreshing = false;
        _dragOffset = 0;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    final width = MediaQuery.of(context).size.width;
    
    final progress = (_dragOffset / _maxDragOffset).clamp(0.0, 1.0);
    
    return Stack(
      children: [
        NotificationListener<ScrollNotification>(
          onNotification: _handleScrollNotification,
          child: ScrollConfiguration(
            behavior: ScrollConfiguration.of(context).copyWith(
              physics: const BouncingScrollPhysics(parent: AlwaysScrollableScrollPhysics()),
            ),
            child: widget.child,
          ),
        ),
        if (progress > 0 || _isRefreshing)
          Positioned(
            top: 0,
            left: 0,
            right: 0,
            height: 2,
            child: AnimatedBuilder(
              animation: _spinCtrl,
              builder: (context, _) {
                if (_isRefreshing) {
                   final offset = (_spinCtrl.value * width * 1.5) - (width * 0.25);
                   return Stack(
                     children: [
                       Container(color: Colors.transparent),
                       Positioned(
                         left: offset,
                         width: width * 0.25,
                         top: 0,
                         bottom: 0,
                         child: Container(color: palette.onSurface),
                       ),
                     ],
                   );
                } else {
                  return Stack(
                    children: [
                      Container(color: Colors.transparent),
                      Container(
                        width: width * progress,
                        color: palette.onSurface,
                      ),
                    ],
                  );
                }
              }
            ),
          ),
      ],
    );
  }
}
