import 'package:flutter/material.dart';

import 'l10n/app_localizations.dart';

import 'app_state.dart';
import 'screens/root_router.dart';
import 'services/session_store.dart';
import 'services/tunnel_service.dart';
import 'theme/theme.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const SatevaApp());
}

class SatevaApp extends StatefulWidget {
  const SatevaApp({super.key});

  @override
  State<SatevaApp> createState() => _SatevaAppState();
}

class _SatevaAppState extends State<SatevaApp> {
  late final AppState _state;

  @override
  void initState() {
    super.initState();
    _state = AppState(
      sessionStore: SessionStore(),
      tunnel: TunnelService(),
    );
    _state.bootstrap();
  }

  @override
  void dispose() {
    _state.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AppStateScope(
      state: _state,
      child: AnimatedBuilder(
        animation: _state,
        builder: (context, _) {
          return MaterialApp(
            title: 'Sateva',
            debugShowCheckedModeBanner: false,
            themeMode: _state.themeModeEnum,
            theme: SatevaTheme.light(),
            darkTheme: SatevaTheme.dark(),
            locale: Locale(_state.locale),
            localizationsDelegates: AppLocalizations.localizationsDelegates,
            supportedLocales: AppLocalizations.supportedLocales,
            home: const RootRouter(),
            onGenerateRoute: (settings) {
              // If the app is opened via a deep link, Flutter will try to push that route.
              // Since we handle deep links manually with app_links in Shell, we just
              // ignore the Flutter route and return the RootRouter.
              return MaterialPageRoute(builder: (_) => const RootRouter());
            },
          );
        },
      ),
    );
  }
}
