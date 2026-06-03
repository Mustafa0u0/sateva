import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../services/motion.dart';
import '../theme/colors.dart';
import '../theme/typography.dart';
import '../l10n/app_localizations.dart';

/// Animated splash screen with:
/// - Colorful globe with radial halo
/// - Two 3D orbital rings with node dots
/// - Monochrome ambient (glow, ripple rings, drifting motes)
/// - Letter-by-letter "SATEVA" wordmark reveal
/// - Three pulsing loader dots
/// - Auto-advance after 3600ms, tap to skip
class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key, required this.onDone});

  final VoidCallback onDone;

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen>
    with TickerProviderStateMixin {
  late final AnimationController _globeIn;
  late final AnimationController _globeFloat;
  late final AnimationController _orbitA;
  late final AnimationController _orbitB;
  late final AnimationController _ripple;
  late final AnimationController _letterReveal;
  late final AnimationController _loaderDots;
  bool _done = false;

  @override
  void initState() {
    super.initState();

    _globeIn = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1100),
    );
    _globeFloat = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 6),
    );
    _orbitA = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 11),
    );
    _orbitB = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 14),
    );
    _ripple = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 4),
    );
    _letterReveal = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1800),
    );
    _loaderDots = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1200),
    );

    _startSequence();
  }

  void _startSequence() {
    _globeIn.forward();
    _globeFloat.repeat(reverse: true);
    _orbitA.repeat();
    _orbitB.repeat();
    _ripple.repeat();
    _loaderDots.repeat();

    // Start letter reveal after 1000ms
    Future<void>.delayed(const Duration(milliseconds: 1000), () {
      if (mounted) _letterReveal.forward();
    });

    // Auto-advance after 3600ms
    Future<void>.delayed(const Duration(milliseconds: 3600), () {
      _finish();
    });
  }

  void _finish() {
    if (_done) return;
    _done = true;
    if (mounted) widget.onDone();
  }

  @override
  void dispose() {
    _globeIn.dispose();
    _globeFloat.dispose();
    _orbitA.dispose();
    _orbitB.dispose();
    _ripple.dispose();
    _letterReveal.dispose();
    _loaderDots.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    final reduce = Motion.reduceOf(context);

    return GestureDetector(
      onTap: _finish,
      behavior: HitTestBehavior.opaque,
      child: Scaffold(
        backgroundColor: palette.background,
        body: Stack(
          children: [
            // Ambient background
            if (!reduce) _AmbientBackground(ripple: _ripple, palette: palette),

            // Hero stage
            Center(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  // Globe with orbital rings
                  AnimatedBuilder(
                    animation: Listenable.merge([_globeIn, _globeFloat]),
                    builder: (context, child) {
                      final inT = Curves.easeInOutCubic.transform(
                        _globeIn.value.clamp(0.0, 1.0),
                      );
                      final scale = reduce ? 1.0 : 0.55 + 0.45 * inT;
                      final opacity = reduce ? 1.0 : inT;
                      final floatY = reduce
                          ? 0.0
                          : math.sin(_globeFloat.value * math.pi) * 9;

                      return Transform.translate(
                        offset: Offset(0, floatY),
                        child: Transform.scale(
                          scale: scale,
                          child: Opacity(opacity: opacity, child: child),
                        ),
                      );
                    },
                    child: SizedBox(
                      width: 200,
                      height: 200,
                      child: Stack(
                        alignment: Alignment.center,
                        children: [
                          // Halo
                          Container(
                            width: 180,
                            height: 180,
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              gradient: RadialGradient(
                                colors: [
                                  palette.onSurface.withValues(alpha: 0.06),
                                  palette.onSurface.withValues(alpha: 0.0),
                                ],
                              ),
                            ),
                          ),
                          // Orbital rings
                          if (!reduce) ...[
                            _OrbitalRing(
                              animation: _orbitA,
                              tiltX: 65,
                              ringSize: 185,
                              palette: palette,
                            ),
                            _OrbitalRing(
                              animation: _orbitB,
                              tiltX: 50,
                              ringSize: 175,
                              palette: palette,
                              reverse: true,
                            ),
                          ],
                          // Globe image
                          Image.asset(
                            'assets/sateva-globe.png',
                            width: 152,
                            height: 152,
                            fit: BoxFit.contain,
                            filterQuality: FilterQuality.high,
                            errorBuilder: (_, _, _) => Icon(
                              Icons.public_outlined,
                              size: 96,
                              color: palette.onSurface,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),

                  const SizedBox(height: 24),

                  // Wordmark "SATEVA" letter-by-letter reveal
                  _LetterReveal(
                    animation: _letterReveal,
                    palette: palette,
                    reduce: reduce,
                  ),

                  const SizedBox(height: 12),

                  // Tagline
                  AnimatedBuilder(
                    animation: _letterReveal,
                    builder: (context, _) {
                      final op = reduce
                          ? 1.0
                          : (_letterReveal.value > 0.6
                              ? ((_letterReveal.value - 0.6) / 0.4).clamp(0.0, 1.0)
                              : 0.0);
                      return Opacity(
                        opacity: op,
                        child: Text(
                          AppLocalizations.of(context)?.fastInternet ?? 'Fast internet, anywhere you go',
                          style: SatevaTypography.caption.copyWith(
                            color: palette.onSurfaceMuted,
                          ),
                        ),
                      );
                    },
                  ),
                ],
              ),
            ),

            // Loader dots at bottom
            Positioned(
              bottom: 46,
              left: 0,
              right: 0,
              child: _LoaderDots(animation: _loaderDots, palette: palette),
            ),
          ],
        ),
      ),
    );
  }
}

/// Letter-by-letter "SATEVA" wordmark reveal.
class _LetterReveal extends StatelessWidget {
  const _LetterReveal({
    required this.animation,
    required this.palette,
    required this.reduce,
  });

  final Animation<double> animation;
  final SatevaPalette palette;
  final bool reduce;

  @override
  Widget build(BuildContext context) {
    const word = 'SATEVA';
    const stagger = 0.12; // per letter fraction

    return AnimatedBuilder(
      animation: animation,
      builder: (context, _) {
        return Row(
          mainAxisSize: MainAxisSize.min,
          children: List.generate(word.length, (i) {
            final start = i * stagger;
            final end = start + 0.4;
            final t = reduce
                ? 1.0
                : ((animation.value - start) / (end - start)).clamp(0.0, 1.0);
            final opacity = t;
            final offsetY = reduce ? 0.0 : (1 - t) * 12;

            return Transform.translate(
              offset: Offset(0, offsetY),
              child: Opacity(
                opacity: opacity,
                child: Text(
                  word[i],
                  style: SatevaTypography.wordmarkHero.copyWith(
                    color: palette.onSurface,
                  ),
                ),
              ),
            );
          }),
        );
      },
    );
  }
}

/// Three pulsing loader dots.
class _LoaderDots extends StatelessWidget {
  const _LoaderDots({required this.animation, required this.palette});

  final Animation<double> animation;
  final SatevaPalette palette;

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: animation,
      builder: (context, _) {
        return Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: List.generate(3, (i) {
            final phase = (animation.value + i * 0.25) % 1.0;
            final scale = 0.6 + 0.4 * math.sin(phase * math.pi);
            final opacity = 0.3 + 0.7 * math.sin(phase * math.pi);
            return Padding(
              padding: const EdgeInsets.symmetric(horizontal: 4),
              child: Transform.scale(
                scale: scale,
                child: Opacity(
                  opacity: opacity,
                  child: Container(
                    width: 6,
                    height: 6,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: palette.onSurfaceMuted,
                    ),
                  ),
                ),
              ),
            );
          }),
        );
      },
    );
  }
}

/// Orbital ring with a small node dot, rotating around the globe.
class _OrbitalRing extends StatelessWidget {
  const _OrbitalRing({
    required this.animation,
    required this.tiltX,
    required this.ringSize,
    required this.palette,
    this.reverse = false,
  });

  final Animation<double> animation;
  final double tiltX;
  final double ringSize;
  final SatevaPalette palette;
  final bool reverse;

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: animation,
      builder: (context, _) {
        final angle = (reverse ? -1 : 1) * animation.value * 2 * math.pi;
        return Transform(
          alignment: Alignment.center,
          transform: Matrix4.identity()
            ..setEntry(3, 2, 0.001) // perspective
            ..rotateX(tiltX * math.pi / 180)
            ..rotateZ(angle),
          child: SizedBox(
            width: ringSize,
            height: ringSize,
            child: CustomPaint(
              painter: _OrbitalRingPainter(
                color: palette.onSurface.withValues(alpha: 0.12),
                nodeColor: palette.onSurface.withValues(alpha: 0.4),
              ),
            ),
          ),
        );
      },
    );
  }
}

class _OrbitalRingPainter extends CustomPainter {
  _OrbitalRingPainter({required this.color, required this.nodeColor});
  final Color color;
  final Color nodeColor;

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);
    final radius = size.width / 2 - 4;

    // Ring
    canvas.drawCircle(
      center,
      radius,
      Paint()
        ..color = color
        ..style = PaintingStyle.stroke
        ..strokeWidth = 0.8,
    );

    // Node dot at the top
    canvas.drawCircle(
      Offset(center.dx, center.dy - radius),
      3,
      Paint()..color = nodeColor,
    );
  }

  @override
  bool shouldRepaint(covariant _OrbitalRingPainter old) =>
      old.color != color || old.nodeColor != nodeColor;
}

/// Monochrome ambient background with radial glow and expanding ripple rings.
class _AmbientBackground extends StatelessWidget {
  const _AmbientBackground({required this.ripple, required this.palette});

  final Animation<double> ripple;
  final SatevaPalette palette;

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: ripple,
      builder: (context, _) {
        return Stack(
          children: [
            // Radial glow
            Center(
              child: Container(
                width: 300,
                height: 300,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  gradient: RadialGradient(
                    colors: [
                      palette.onSurface.withValues(alpha: 0.03),
                      palette.onSurface.withValues(alpha: 0.0),
                    ],
                  ),
                ),
              ),
            ),
            // 3 expanding ripple rings
            ...List.generate(3, (i) {
              final phase = (ripple.value + i * 0.33) % 1.0;
              final scale = 1.0 + phase * 0.6;
              final opacity = (1.0 - phase) * 0.1;
              return Center(
                child: Transform.scale(
                  scale: scale,
                  child: Opacity(
                    opacity: opacity,
                    child: Container(
                      width: 200,
                      height: 200,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        border: Border.all(
                          color: palette.onSurface,
                          width: 0.5,
                        ),
                      ),
                    ),
                  ),
                ),
              );
            }),
          ],
        );
      },
    );
  }
}
