import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../services/haptics.dart';
import '../services/motion.dart';
import '../theme/colors.dart';
import '../theme/theme.dart';
import '../theme/typography.dart';

class PinInput extends StatefulWidget {
  const PinInput({
    super.key,
    required this.length,
    required this.onChanged,
    this.onSubmitted,
    this.errorText,
    this.autofocus = false,
    this.enabled = true,
  });

  final int length;
  final ValueChanged<String> onChanged;
  final ValueChanged<String>? onSubmitted;
  final String? errorText;
  final bool autofocus;
  final bool enabled;

  @override
  State<PinInput> createState() => _PinInputState();
}

class _PinInputState extends State<PinInput> with TickerProviderStateMixin {
  late final List<TextEditingController> _controllers;
  late final List<FocusNode> _focusNodes;
  late final List<AnimationController> _pulseCtrls;
  late final AnimationController _shakeCtrl;
  String? _lastErrorText;

  @override
  void initState() {
    super.initState();
    _controllers = List.generate(widget.length, (_) => TextEditingController());
    _focusNodes = List.generate(widget.length, (_) => FocusNode());
    _pulseCtrls = List.generate(
      widget.length,
      (_) => AnimationController(
        vsync: this,
        duration: const Duration(milliseconds: 180),
      ),
    );
    _shakeCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 300),
    );
    _lastErrorText = widget.errorText;
  }

  @override
  void didUpdateWidget(covariant PinInput old) {
    super.didUpdateWidget(old);
    final next = widget.errorText;
    final fresh = next != null &&
        next.isNotEmpty &&
        next != _lastErrorText;
    if (fresh) {
      _shake();
      _clear();
    }
    _lastErrorText = next;
  }

  @override
  void dispose() {
    for (final c in _controllers) {
      c.dispose();
    }
    for (final f in _focusNodes) {
      f.dispose();
    }
    for (final p in _pulseCtrls) {
      p.dispose();
    }
    _shakeCtrl.dispose();
    super.dispose();
  }

  String get _value => _controllers.map((c) => c.text).join();

  void _emit() {
    widget.onChanged(_value);
    if (_value.length == widget.length) {
      widget.onSubmitted?.call(_value);
    }
  }

  String _digitsOnly(String input) {
    final buf = StringBuffer();
    for (final c in input.codeUnits) {
      if (c >= 0x30 && c <= 0x39) buf.writeCharCode(c);
    }
    return buf.toString();
  }

  Future<void> _shake() async {
    final allowMotion = Motion.decorativeAllowed(context);
    await Haptics.error(context);
    if (!mounted || !allowMotion) return;
    await _shakeCtrl.forward(from: 0);
  }

  void _clear() {
    for (final c in _controllers) {
      c.clear();
    }
    if (_focusNodes.isNotEmpty) _focusNodes.first.requestFocus();
    _emit();
  }

  void _pulse(int index) {
    if (!Motion.decorativeAllowed(context)) return;
    _pulseCtrls[index].forward(from: 0);
  }

  void _handleInput(int index, String raw) {
    final digits = _digitsOnly(raw);

    if (digits.length > 1) {
      final remaining = digits.substring(0, (widget.length - index).clamp(0, digits.length));
      for (var i = 0; i < remaining.length; i++) {
        _controllers[index + i].text = remaining[i];
        _pulse(index + i);
      }
      Haptics.tick(context);
      final next = (index + remaining.length).clamp(0, widget.length - 1);
      _focusNodes[next].requestFocus();
      _emit();
      return;
    }

    if (digits.isEmpty) {
      _controllers[index].text = '';
      _emit();
      return;
    }

    _controllers[index].text = digits;
    Haptics.tick(context);
    _pulse(index);
    if (index < widget.length - 1) {
      _focusNodes[index + 1].requestFocus();
    } else {
      _focusNodes[index].unfocus();
    }
    _emit();
  }

  void _handleBackspace(int index) {
    if (_controllers[index].text.isEmpty && index > 0) {
      _controllers[index - 1].text = '';
      _focusNodes[index - 1].requestFocus();
      _emit();
    }
  }

  double _shakeOffset() {
    final v = _shakeCtrl.value;
    if (v == 0) return 0;
    // 3 full oscillations across 0..1, amplitude 6
    return 6.0 *
        ((v < 0.16 ? 1 : (v < 0.5 ? -1 : (v < 0.83 ? 1 : -1))) *
            (1 - v));
  }

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    final hasError = widget.errorText != null && widget.errorText!.isNotEmpty;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        AnimatedBuilder(
          animation: _shakeCtrl,
          builder: (context, child) =>
              Transform.translate(offset: Offset(_shakeOffset(), 0), child: child),
          child: Row(
            children: List.generate(widget.length, (i) {
              return Padding(
                padding: EdgeInsets.only(right: i == widget.length - 1 ? 0 : SatevaSpacing.sm),
                child: _PinBox(
                  controller: _controllers[i],
                  focusNode: _focusNodes[i],
                  pulse: _pulseCtrls[i],
                  hasError: hasError,
                  autofocus: widget.autofocus && i == 0,
                  enabled: widget.enabled,
                  onChanged: (v) => _handleInput(i, v),
                  onBackspace: () => _handleBackspace(i),
                  palette: palette,
                ),
              );
            }),
          ),
        ),
        if (hasError) ...[
          const SizedBox(height: SatevaSpacing.xs),
          Text(
            widget.errorText!,
            style: SatevaTypography.caption.copyWith(color: palette.onSurface),
          ),
        ],
      ],
    );
  }
}

class _PinBox extends StatelessWidget {
  const _PinBox({
    required this.controller,
    required this.focusNode,
    required this.pulse,
    required this.hasError,
    required this.autofocus,
    required this.enabled,
    required this.onChanged,
    required this.onBackspace,
    required this.palette,
  });

  final TextEditingController controller;
  final FocusNode focusNode;
  final AnimationController pulse;
  final bool hasError;
  final bool autofocus;
  final bool enabled;
  final ValueChanged<String> onChanged;
  final VoidCallback onBackspace;
  final SatevaPalette palette;

  @override
  Widget build(BuildContext context) {
    final filled = controller.text.isNotEmpty;
    final borderColor = hasError || filled ? palette.onSurface : palette.border;

    return SizedBox(
      width: 52,
      height: 56,
      child: AnimatedBuilder(
        animation: pulse,
        builder: (context, child) {
          final v = pulse.value;
          // 0→0.5: 1.0→1.06; 0.5→1.0: 1.06→1.0
          final scale = v == 0
              ? 1.0
              : (v < 0.5 ? 1.0 + (0.06 * (v * 2)) : 1.06 - (0.06 * ((v - 0.5) * 2)));
          return Transform.scale(scale: scale, child: child);
        },
        child: KeyboardListener(
          focusNode: FocusNode(skipTraversal: true),
          onKeyEvent: (event) {
            if (event is KeyDownEvent &&
                event.logicalKey == LogicalKeyboardKey.backspace) {
              onBackspace();
            }
          },
          child: TextField(
            controller: controller,
            focusNode: focusNode,
            autofocus: autofocus,
            enabled: enabled,
            keyboardType: TextInputType.number,
            textAlign: TextAlign.center,
            maxLength: 1,
            inputFormatters: const [],
            style: SatevaTypography.headingMd.copyWith(color: palette.onSurface),
            cursorColor: palette.onSurface,
            onChanged: onChanged,
            decoration: InputDecoration(
              counterText: '',
              contentPadding: EdgeInsets.zero,
              filled: true,
              fillColor: palette.surface,
              enabledBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(SatevaRadius.control),
                borderSide: BorderSide(
                  color: borderColor,
                  width: SatevaSpacing.hairline,
                ),
              ),
              focusedBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(SatevaRadius.control),
                borderSide: BorderSide(color: palette.onSurface, width: SatevaSpacing.hairline),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
