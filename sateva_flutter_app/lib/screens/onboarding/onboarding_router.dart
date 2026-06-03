import 'package:flutter/material.dart';

import '../../app_state.dart';
import '../../l10n/app_localizations.dart';
import '../../models/plan.dart';
import '../../theme/colors.dart';
import '../../theme/theme.dart';
import '../../theme/typography.dart';
import '../../widgets/phone_field.dart';
import '../../widgets/sateva_button.dart';
import '../../widgets/sateva_scaffold.dart';
import '../../widgets/stepper_bar.dart';

import '../sign_in_screen.dart';
import 'details_step.dart';
import 'language_step.dart';
import 'permission_step.dart';
import 'plan_step.dart';
import 'registering_screen.dart';
import 'review_step.dart';

class OnboardingRouter extends StatefulWidget {
  const OnboardingRouter({super.key});

  @override
  State<OnboardingRouter> createState() => _OnboardingRouterState();
}

class _OnboardingRouterState extends State<OnboardingRouter> {
  int _step = 0;
  final Set<int> _completed = {};

  // State
  String _language = 'en';
  String? _planId;
  Plan? _plan; // resolved at step 1
  Country _country = kCountries.first; // US default
  final _nameCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _passwordCtrl = TextEditingController();

  PermissionState _locState = PermissionState.idle;
  PermissionState _vpnState = PermissionState.idle;

  bool _isRegistering = false;
  bool _isLoginMode = false;
  bool _isLoggingIn = false;
  bool _termsAccepted = false;
  bool _gdprAccepted = false;

  @override
  void dispose() {
    _nameCtrl.dispose();
    _phoneCtrl.dispose();
    _emailCtrl.dispose();
    _passwordCtrl.dispose();
    super.dispose();
  }

  void _next() {
    setState(() {
      _completed.add(_step);
      _step++;
    });
  }

  void _back() {
    if (_step > 0) {
      setState(() {
        _step--;
        _completed.remove(_step);
      });
    }
  }

  Future<void> _requestLocation() async {
    setState(() => _locState = PermissionState.requesting);

    // Use the real LocationService to trigger the native permission dialog.
    final state = AppStateScope.read(context);
    final granted = await state.location.requestPermission();

    if (!mounted) return;
    setState(() => _locState =
        granted ? PermissionState.granted : PermissionState.idle);

    if (granted) {
      await Future<void>.delayed(const Duration(milliseconds: 850));
      if (mounted) _next();
    }
  }

  Future<void> _requestVpn() async {
    setState(() => _vpnState = PermissionState.requesting);

    final state = AppStateScope.read(context);
    final granted = await state.tunnel.requestPermission();

    if (!mounted) return;
    setState(() => _vpnState =
        granted ? PermissionState.granted : PermissionState.idle);

    if (granted) {
      await Future<void>.delayed(const Duration(milliseconds: 850));
      if (mounted) _next();
    }
  }

  Future<void> _handleDetailsStepContinue() async {
    if (!_isLoginMode) {
      _next();
      return;
    }

    setState(() {
      _isLoggingIn = true;
    });

    try {
      final phone = _phoneCtrl.text.trim();
      final pw = _passwordCtrl.text;
      final state = AppStateScope.read(context);
      final payload = await state.devicePayload.build();
      final loc = await state.location.getPayload();

      final session = await state.auth.login({
        'phone': '${_country.dial}$phone',
        'pin': pw,
        'device': payload,
        if (loc != null) 'location': loc,
      });

      await state.signIn(session);

      if (mounted) {
        setState(() {
          _nameCtrl.text = session.user.fullName;
          _emailCtrl.text = session.user.email ?? '';
          _isLoggingIn = false;
        });
        _next();
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _isLoggingIn = false;
        });
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              AppLocalizations.of(context)?.incorrectPassword ?? 'Login failed. Please check your credentials.',
              style: SatevaTypography.bodySm.copyWith(color: Colors.white),
            ),
            backgroundColor: Colors.redAccent,
          ),
        );
      }
    }
  }

  bool get _canContinue {
    switch (_step) {
      case 0: // Language
        return true;
      case 1: // Plan
        return _planId != null;
      case 2: // Details
        if (_isLoginMode) {
          return _phoneCtrl.text.replaceAll(' ', '').length >= 6 &&
              _passwordCtrl.text.length >= 6;
        }
        // Simple validation: phone >= 6, email contains @, password >= 6
        return _nameCtrl.text.trim().isNotEmpty &&
            _phoneCtrl.text.replaceAll(' ', '').length >= 6 &&
            _emailCtrl.text.contains('@') &&
            _passwordCtrl.text.length >= 6 &&
            _termsAccepted &&
            _gdprAccepted;
      case 3: // Location
        return _locState == PermissionState.granted;
      case 4: // VPN
        return _vpnState == PermissionState.granted;
      case 5: // Review
        return true;
      default:
        return false;
    }
  }

  Widget _buildContent() {
    final l10n = AppLocalizations.of(context)!;
    switch (_step) {
      case 0:
        return LanguageStep(
          selectedCode: _language,
          onSelected: (code) => setState(() => _language = code),
        );
      case 1:
        return PlanStep(
          selectedPlanId: _planId,
          onSelected: (id) async {
            setState(() => _planId = id);
            // Pre-resolve plan for review
            final state = AppStateScope.read(context);
            final plans = await state.catalogCache.getPlans();
            _plan = plans.firstWhere((p) => p.id == id);
          },
        );
      case 2:
        return DetailsStep(
          fullNameCtrl: _nameCtrl,
          phoneCtrl: _phoneCtrl,
          emailCtrl: _emailCtrl,
          passwordCtrl: _passwordCtrl,
          country: _country,
          onCountryChanged: (c) => setState(() => _country = c),
          isLoginMode: _isLoginMode,
          onLoginModeChanged: (val) => setState(() => _isLoginMode = val),
          termsAccepted: _termsAccepted,
          gdprAccepted: _gdprAccepted,
          onTermsChanged: (val) => setState(() => _termsAccepted = val),
          onGdprChanged: (val) => setState(() => _gdprAccepted = val),
        );
      case 3:
        return PermissionStep(
          icon: Icons.public_outlined,
          title: l10n.allowLocation,
          description: l10n.locationPermissionDesc,
          state: _locState,
        );
      case 4:
        return PermissionStep(
          icon: Icons.shield_outlined,
          title: l10n.allowVpn,
          description: l10n.vpnPermissionDesc,
          state: _vpnState,
        );
      case 5:
        if (_plan == null) return const SizedBox.shrink();
        return ReviewStep(
          plan: _plan!,
          fullName: _nameCtrl.text.trim(),
          country: _country,
          phone: _phoneCtrl.text,
          email: _emailCtrl.text,
        );
      default:
        return const SizedBox.shrink();
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;

    if (_isRegistering && _plan != null) {
      return RegisteringScreen(
        plan: _plan!,
        fullName: _nameCtrl.text.trim(),
        phone: '${_country.dial}${_phoneCtrl.text.trim()}',
        email: _emailCtrl.text.trim(),
        password: _passwordCtrl.text,
        language: _language,
        locationGranted: _locState == PermissionState.granted,
        onFinish: () {
          AppStateScope.read(context).markOnboardingDone();
        },
      );
    }

    final palette = SatevaPalette.of(context);

    return SatevaScaffold(
      appBar: AppBar(
        leading: _step > 0
            ? IconButton(
                icon: Icon(Icons.arrow_back_rounded, color: palette.onSurface),
                onPressed: _back,
              )
            : IconButton(
                icon: Icon(Icons.close_rounded, color: palette.onSurface),
                onPressed: () {
                  final nav = Navigator.of(context);
                  AppStateScope.read(context).markOnboardingDone();
                  nav.push(
                    PageRouteBuilder(
                      pageBuilder: (_, _, _) => SignInScreen(
                        onBrowsePlans: () => nav.pop(),
                      ),
                      transitionDuration: const Duration(milliseconds: 250),
                      transitionsBuilder: (_, anim, _, child) {
                        return SlideTransition(
                          position: Tween(begin: const Offset(0, 1), end: Offset.zero)
                              .animate(CurvedAnimation(parent: anim, curve: Curves.easeOut)),
                          child: child,
                        );
                      },
                    ),
                  );
                },
              ),
        title: Text(
          l10n.stepXOfY(_step + 1, 6),
          style: SatevaTypography.captionSm.copyWith(
            color: palette.onSurfaceMuted,
            fontWeight: SatevaTypography.medium,
            letterSpacing: 0.5,
          ),
        ),
        centerTitle: true,
      ),
      body: Column(
        children: [
          const SizedBox(height: 12),
          StepperBar(
            currentIndex: _step,
            completedSteps: _completed,
          ),
          const SizedBox(height: 32),
          Expanded(
            child: AnimatedSwitcher(
              duration: const Duration(milliseconds: 280),
              switchInCurve: Curves.easeOutCubic,
              switchOutCurve: Curves.easeInCubic,
              child: Container(
                key: ValueKey(_step),
                padding: const EdgeInsets.symmetric(horizontal: SatevaSpacing.s24),
                child: _buildContent(),
              ),
            ),
          ),
          Padding(
            padding: EdgeInsets.fromLTRB(24, 16, 24, 24 + MediaQuery.of(context).padding.bottom),
            child: AnimatedBuilder(
              animation: Listenable.merge([_nameCtrl, _phoneCtrl, _emailCtrl, _passwordCtrl]),
              builder: (context, _) {
                String label = l10n.continueButton;
                VoidCallback? onPressed = _canContinue ? _next : null;
                bool busy = false;

                if (_step == 2) {
                  if (_isLoggingIn) {
                    busy = true;
                    onPressed = null;
                  } else {
                    onPressed = _canContinue ? _handleDetailsStepContinue : null;
                  }
                } else if (_step == 3) {
                  label = l10n.allowLocation;
                  if (_locState == PermissionState.requesting) {
                    label = l10n.requesting;
                    busy = true;
                    onPressed = null;
                  } else if (_locState == PermissionState.granted) {
                    label = l10n.allowed;
                    onPressed = null;
                  } else {
                    onPressed = _requestLocation;
                  }
                } else if (_step == 4) {
                  label = l10n.allowVpn;
                  if (_vpnState == PermissionState.requesting) {
                    label = l10n.requesting;
                    busy = true;
                    onPressed = null;
                  } else if (_vpnState == PermissionState.granted) {
                    label = l10n.allowed;
                    onPressed = null;
                  } else {
                    onPressed = _requestVpn;
                  }
                } else if (_step == 5) {
                  label = l10n.start;
                  onPressed = () => setState(() => _isRegistering = true);
                }

                return SatevaButton(
                  label: label,
                  onPressed: onPressed,
                  busy: busy,
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}
