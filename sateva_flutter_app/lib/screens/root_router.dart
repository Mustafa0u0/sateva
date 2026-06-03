import 'package:flutter/material.dart';

import '../app_state.dart';
import 'onboarding/onboarding_router.dart';
import 'shell.dart';
import 'splash_screen.dart';

class RootRouter extends StatefulWidget {
  const RootRouter({super.key});

  @override
  State<RootRouter> createState() => _RootRouterState();
}

class _RootRouterState extends State<RootRouter> {
  bool _splashDone = false;

  @override
  Widget build(BuildContext context) {
    final state = AppStateScope.of(context);

    if (!state.bootstrapped) {
      return const Scaffold(body: SizedBox.shrink());
    }

    if (!_splashDone) {
      return SplashScreen(onDone: () => setState(() => _splashDone = true));
    }

    if (!state.onboardingDone) {
      return const OnboardingRouter();
    }

    return Shell(
      initialTab: state.isAuthenticated ? ShellTab.home : ShellTab.plans,
    );
  }
}
