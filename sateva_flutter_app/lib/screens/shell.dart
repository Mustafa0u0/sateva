import 'dart:async';

import 'package:app_links/app_links.dart';
import 'package:flutter/material.dart';
import '../l10n/app_localizations.dart';

import '../app_state.dart';
import '../constants.dart';
import '../models/plan.dart';
import '../services/purchase_flow.dart';
import '../theme/colors.dart';
import '../theme/theme.dart';
import '../theme/typography.dart';
import 'account_tab.dart';
import 'home_tab.dart';
import 'plans_tab.dart';
import 'setup_progress_screen.dart';
import 'sign_in_screen.dart';

enum ShellTab { home, plans, account }

class Shell extends StatefulWidget {
  const Shell({super.key, this.initialTab = ShellTab.home});

  final ShellTab initialTab;

  @override
  State<Shell> createState() => _ShellState();
}

class _ShellState extends State<Shell> {
  late ShellTab _tab;
  StreamSubscription<Uri>? _linkSub;
  final AppLinks _appLinks = AppLinks();
  bool _setupRunning = false;

  @override
  void initState() {
    super.initState();
    _tab = widget.initialTab;
    _attachDeepLinks();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _checkPendingPurchaseAtStartup();
    });
  }

  @override
  void dispose() {
    _linkSub?.cancel();
    super.dispose();
  }

  void _attachDeepLinks() {
    _linkSub = _appLinks.uriLinkStream.listen(_handleDeepLink);
  }

  void _handleDeepLink(Uri uri) {
    if (uri.scheme != DeepLinks.scheme) return;
    if (uri.host == 'payments' && uri.pathSegments.contains('paypal')) {
      final token = uri.queryParameters['token'];
      _runSetupIfPending(null, token);
    }
  }

  Future<void> _checkPendingPurchaseAtStartup() async {
    final flow = PurchaseFlow(AppStateScope.read(context));
    final pending = await flow.readPending();
    if (pending != null) _runSetupIfPending(pending);
  }

  Future<void> _runSetupIfPending([PendingPurchase? known, String? tokenFromUrl]) async {
    if (_setupRunning || !mounted) return;
    final flow = PurchaseFlow(AppStateScope.read(context));
    var pending = known ?? await flow.readPending();
    if (pending == null || !mounted) return;

    if (tokenFromUrl != null && tokenFromUrl.isNotEmpty) {
      pending = PendingPurchase(
        orderId: pending.orderId,
        providerOrderId: tokenFromUrl,
      );
    }

    setState(() => _setupRunning = true);
    await Navigator.of(context).push(
      _slideFadeRoute(SetupProgressScreen(
        pending: pending,
        onComplete: () {
          Navigator.of(context).pop();
          if (mounted) setState(() => _tab = ShellTab.home);
        },
        onAbort: () => Navigator.of(context).pop(),
      )),
    );
    if (mounted) setState(() => _setupRunning = false);
  }

  Route<T> _slideFadeRoute<T>(Widget page) {
    return PageRouteBuilder<T>(
      pageBuilder: (_, _, _) => page,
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
    );
  }

  Future<void> _purchaseStarted(Plan plan, PendingPurchase pending) async {
    await _runSetupIfPending(pending);
  }

  void _switchTo(ShellTab tab) {
    final state = AppStateScope.read(context);
    if (!state.isAuthenticated && tab != ShellTab.plans) {
      _openSignIn();
      return;
    }
    setState(() => _tab = tab);
  }

  void _openSignIn() {
    Navigator.of(context).push(
      _slideFadeRoute(SignInScreen(
        onBrowsePlans: () {
          Navigator.of(context).pop();
          _switchTo(ShellTab.plans);
        },
      )),
    );
  }

  @override
  Widget build(BuildContext context) {
    Widget body;
    switch (_tab) {
      case ShellTab.home:
        body = HomeTab(onBrowsePlans: () => _switchTo(ShellTab.plans));
        break;
      case ShellTab.plans:
        body = PlansTab(onPurchaseStarted: _purchaseStarted);
        break;
      case ShellTab.account:
        body = AccountTab(onSignedOut: () {
          _switchTo(ShellTab.plans);
        });
        break;
    }

    return AnimatedSwitcher(
      duration: const Duration(milliseconds: 160),
      child: KeyedSubtree(
        key: ValueKey(_tab),
        child: Scaffold(
          body: body,
          bottomNavigationBar: _BottomNav(
            current: _tab,
            onSelect: _switchTo,
          ),
        ),
      ),
    );
  }
}

class _BottomNav extends StatelessWidget {
  const _BottomNav({required this.current, required this.onSelect});

  final ShellTab current;
  final ValueChanged<ShellTab> onSelect;

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    final bottomPadding = MediaQuery.of(context).padding.bottom;
    // We want 8px top and 22px bottom padding (if safe area allows, else safe area + somewhat)
    final pb = bottomPadding > 22 ? bottomPadding : 22.0;
    final l10n = AppLocalizations.of(context)!;

    Widget item(ShellTab tab, IconData icon, String label) {
      final selected = tab == current;
      return Expanded(
        child: InkWell(
          onTap: () => onSelect(tab),
          splashFactory: NoSplash.splashFactory,
          highlightColor: palette.surface,
          child: Padding(
            padding: EdgeInsets.fromLTRB(0, 8, 0, pb),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(
                  icon,
                  size: 24,
                  color: selected ? palette.onSurface : palette.onSurfaceMuted,
                ),
                const SizedBox(height: 4),
                Text(
                  label,
                  style: TextStyle(
                    fontFamily: SatevaTypography.fontFamily,
                    fontSize: 11,
                    height: 1.2,
                    color: selected ? palette.onSurface : palette.onSurfaceMuted,
                    fontWeight: selected ? SatevaTypography.semiBold : SatevaTypography.medium,
                  ),
                ),
              ],
            ),
          ),
        ),
      );
    }

    return Container(
      decoration: BoxDecoration(
        color: palette.background,
        border: Border(
          top: BorderSide(color: palette.border, width: SatevaSpacing.hairline),
        ),
      ),
      child: Row(
        children: [
          item(ShellTab.home, Icons.power_settings_new_rounded, l10n.home),
          item(ShellTab.plans, Icons.layers_outlined, l10n.plans),
          item(ShellTab.account, Icons.person_outline, l10n.account),
        ],
      ),
    );
  }
}

