import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:package_info_plus/package_info_plus.dart';

import '../api/api_client.dart';
import '../app_state.dart';
import '../theme/colors.dart';
import '../theme/theme.dart';
import '../theme/typography.dart';
import '../widgets/sateva_bottom_sheet.dart';
import '../widgets/sateva_button.dart';
import '../widgets/sateva_logo.dart';
import '../widgets/sateva_scaffold.dart';
import '../widgets/sateva_text_field.dart';
import '../l10n/app_localizations.dart';
import 'terms_screen.dart';

class AccountTab extends StatefulWidget {
  const AccountTab({super.key, required this.onSignedOut});

  final VoidCallback onSignedOut;

  @override
  State<AccountTab> createState() => _AccountTabState();
}

class _AccountTabState extends State<AccountTab> {
  String _versionLabel = '';

  static const _languages = <_Lang>[
    _Lang('en', 'English'),
    _Lang('fr', 'Français'),
    _Lang('es', 'Español'),
    _Lang('de', 'Deutsch'),
    _Lang('it', 'Italiano'),
    _Lang('pt', 'Português'),
    _Lang('ar', 'العربية'),
  ];

  @override
  void initState() {
    super.initState();
    _loadVersion();
  }

  Future<void> _loadVersion() async {
    final info = await PackageInfo.fromPlatform();
    if (!mounted) return;
    setState(() => _versionLabel = 'v${info.version}+${info.buildNumber}');
  }

  String _initialsFrom(String name) {
    final trimmed = name.trim();
    if (trimmed.isEmpty) return 'S';
    final parts = trimmed.split(' ').where((p) => p.isNotEmpty).toList();
    if (parts.length == 1) return parts.first.substring(0, 1).toUpperCase();
    return (parts.first.substring(0, 1) + parts.last.substring(0, 1)).toUpperCase();
  }

  Future<void> _editLanguage() async {
    final state = AppStateScope.read(context);
    final l10n = AppLocalizations.of(context)!;
    final current = state.user?.preferredLanguage ?? state.locale;
    final chosen = await SatevaBottomSheet.show<String>(
      context: context,
      builder: (_) => SatevaBottomSheet(
        title: l10n.language,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: _languages.map((lang) {
            final selected = lang.code == current;
            return _LangRow(
              lang: lang,
              selected: selected,
              onTap: () => Navigator.of(context).pop(lang.code),
            );
          }).toList(),
        ),
      ),
    );
    if (chosen == null || !mounted) return;
    await state.setLocale(chosen);
    if (!mounted) return;
    await _patchProfile({'preferred_language': chosen});
  }

  Future<void> _patchProfile(Map<String, dynamic> payload) async {
    final state = AppStateScope.read(context);
    try {
      final user = await state.auth.updateProfile(payload);
      final current = state.session;
      if (current != null) {
        final updated = current.copyWith(user: user);
        await state.sessionStore.saveSession(updated);
        await state.signIn(updated);
      }
    } on ApiException catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
    }
  }

  Future<void> _confirmLogout() async {
    final palette = SatevaPalette.of(context);
    final l10n = AppLocalizations.of(context)!;
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(l10n.signOutQuestion),
        content: Text(
          l10n.signOutWarning,
          style: SatevaTypography.bodySm.copyWith(color: palette.onSurfaceMuted),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: Text(l10n.cancel),
          ),
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(true),
            child: Text(l10n.signOut),
          ),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;
    
    // Full-screen fade to black
    if (mounted) {
      showGeneralDialog(
        context: context,
        barrierColor: Colors.black, // Fade to black
        barrierDismissible: false,
        transitionDuration: const Duration(milliseconds: 200),
        pageBuilder: (context, animation, secondaryAnimation) => const SizedBox.expand(),
      );
      
      await Future<void>.delayed(const Duration(milliseconds: 200));
    }
    
    if (!mounted) return;
    final state = AppStateScope.read(context);
    await state.signOut();
    if (!mounted) return;
    
    Navigator.of(context, rootNavigator: true).pop(); // Remove the black screen overlay
    widget.onSignedOut();
  }

  Future<void> _showAboutBottomSheet() async {
    final palette = SatevaPalette.of(context);
    final l10n = AppLocalizations.of(context)!;
    
    await SatevaBottomSheet.show(
      context: context,
      builder: (ctx) => SatevaBottomSheet(
        title: l10n.aboutSateva,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const SizedBox(height: SatevaSpacing.md),
            const Center(
              child: SatevaLogo(height: 64),
            ),
            const SizedBox(height: SatevaSpacing.lg),
            Center(
              child: Text(
                'Sateva',
                style: SatevaTypography.headingMd.copyWith(color: palette.onSurface),
              ),
            ),
            const SizedBox(height: SatevaSpacing.sm),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: SatevaSpacing.md),
              child: Text(
                'Sateva is a secure, fast, and reliable VPN application built to keep your connection private and unrestricted.',
                style: SatevaTypography.bodySm.copyWith(color: palette.onSurfaceMuted),
                textAlign: TextAlign.center,
              ),
            ),
            const SizedBox(height: SatevaSpacing.xl),
            Container(
              padding: const EdgeInsets.all(SatevaSpacing.lg),
              decoration: BoxDecoration(
                color: palette.surface,
                borderRadius: BorderRadius.circular(SatevaRadius.card),
                border: Border.all(color: palette.border, width: SatevaSpacing.hairline),
              ),
              child: Column(
                children: [
                  _buildAboutRow('Version', _versionLabel, palette),
                  const SizedBox(height: SatevaSpacing.md),
                  Divider(color: palette.border, height: 1),
                  const SizedBox(height: SatevaSpacing.md),
                  _buildAboutRow('Developer', 'Sateva Team', palette),
                  const SizedBox(height: SatevaSpacing.md),
                  Divider(color: palette.border, height: 1),
                  const SizedBox(height: SatevaSpacing.md),
                  _buildAboutRow('Protocol', 'WireGuard', palette),
                  const SizedBox(height: SatevaSpacing.md),
                  Divider(color: palette.border, height: 1),
                  const SizedBox(height: SatevaSpacing.md),
                  _buildAboutRow('Website', 'sateva.app', palette),
                ],
              ),
            ),
            const SizedBox(height: SatevaSpacing.xl),
          ],
        ),
      ),
    );
  }

  Widget _buildAboutRow(String label, String value, SatevaPalette palette) {
    return Row(
      children: [
        Text(
          label,
          style: SatevaTypography.bodySm.copyWith(color: palette.onSurfaceMuted),
        ),
        const Spacer(),
        Text(
          value,
          style: SatevaTypography.bodySm.copyWith(
            color: palette.onSurface,
            fontWeight: SatevaTypography.medium,
          ),
        ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final state = AppStateScope.of(context);
    final palette = SatevaPalette.of(context);
    final l10n = AppLocalizations.of(context)!;
    final user = state.user;

    if (user == null) {
      return SatevaScaffold(
        body: Center(
          child: Text(
            l10n.signInToViewAccount,
            style: SatevaTypography.bodySm.copyWith(color: palette.onSurfaceMuted),
          ),
        ),
      );
    }

    return SatevaScaffold(
      body: ListView(
        children: [
          const SizedBox(height: SatevaSpacing.lg),
          const Row(
            children: [
              SatevaLogo(height: SatevaLogo.appChrome),
            ],
          ),
          const SizedBox(height: SatevaSpacing.xl),
          Text(
            l10n.account,
            style: SatevaTypography.headingLg.copyWith(color: palette.onSurface),
          ),
          const SizedBox(height: SatevaSpacing.xl),
          Row(
            children: [
              Container(
                width: 64,
                height: 64,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: palette.inverse,
                ),
                alignment: Alignment.center,
                child: Text(
                  _initialsFrom(user.fullName),
                  style: SatevaTypography.headingMd.copyWith(
                    color: palette.onInverse,
                  ),
                ),
              )
                  .animate()
                  .scaleXY(begin: 0.8, end: 1.0, duration: 320.ms, curve: Curves.easeOutBack)
                  .fadeIn(duration: 240.ms),
              const SizedBox(width: SatevaSpacing.md),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      user.fullName.isEmpty ? l10n.satevaUser : user.fullName,
                      style: SatevaTypography.bodyMedium.copyWith(color: palette.onSurface),
                    ),
                    const SizedBox(height: SatevaSpacing.xs),
                    Text(
                      user.phone,
                      style: SatevaTypography.bodySm.copyWith(color: palette.onSurfaceMuted),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: SatevaSpacing.xxl),
          _SectionHeader(title: l10n.profile),
          const SizedBox(height: SatevaSpacing.sm),
          _EditableRow(
            label: l10n.name,
            value: user.fullName.isEmpty ? l10n.addYourName : user.fullName,
            keyboard: TextInputType.name,
            onSave: (val) async {
              await _patchProfile({'full_name': val});
            },
          ),
          _EditableRow(
            label: l10n.email,
            value: (user.email ?? '').isEmpty ? l10n.addYourEmail : user.email!,
            keyboard: TextInputType.emailAddress,
            onSave: (val) async {
              await _patchProfile({'email': val});
            },
          ),
          _SettingRow(
            label: l10n.language,
            value: _languageLabel(user.preferredLanguage),
            onTap: _editLanguage,
          ),
          _SwitchRow(
            label: l10n.darkMode,
            value: state.themeMode == 'dark',
            onChanged: (val) {
              state.setThemeMode(val ? 'dark' : 'light');
            },
          ),
          const SizedBox(height: SatevaSpacing.xl),
          _SectionHeader(title: l10n.support),
          const SizedBox(height: SatevaSpacing.sm),
          _SettingRow(
            label: l10n.help,
            value: 'support@sateva.app',
            onTap: () {
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(content: Text(l10n.supportText)),
              );
            },
          ),
          _SettingRow(
            label: l10n.termsAndPrivacy,
            value: l10n.view,
            onTap: () {
              Navigator.of(context).push(
                MaterialPageRoute(builder: (_) => const TermsScreen()),
              );
            },
          ),
          _SettingRow(
            label: l10n.aboutSateva,
            value: l10n.view,
            onTap: _showAboutBottomSheet,
          ),
          const SizedBox(height: SatevaSpacing.xl),
          SatevaButton(
            label: l10n.signOut,
            variant: SatevaButtonVariant.ghost,
            onPressed: _confirmLogout,
          ),
          const SizedBox(height: SatevaSpacing.lg),
          Center(
            child: Text(
              'Sateva $_versionLabel',
              style: SatevaTypography.captionSm.copyWith(color: palette.onSurfaceMuted),
            ),
          ),
          const SizedBox(height: SatevaSpacing.xl),
        ],
      ),
    );
  }

  String _languageLabel(String code) {
    for (final l in _languages) {
      if (l.code == code) return l.label;
    }
    return code;
  }
}

class _SectionHeader extends StatelessWidget {
  const _SectionHeader({required this.title});
  final String title;

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    return Text(
      title,
      style: SatevaTypography.captionSm.copyWith(
        color: palette.onSurfaceMuted,
        fontWeight: SatevaTypography.semiBold,
        letterSpacing: 1.2,
      ),
    );
  }
}

class _Lang {
  const _Lang(this.code, this.label);
  final String code;
  final String label;
}

class _SettingRow extends StatelessWidget {
  const _SettingRow({
    required this.label,
    required this.value,
    required this.onTap,
  });

  final String label;
  final String value;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: onTap,
        splashFactory: NoSplash.splashFactory,
        highlightColor: palette.surface,
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: SatevaSpacing.md),
          decoration: BoxDecoration(
            border: Border(
              bottom: BorderSide(color: palette.border, width: SatevaSpacing.hairline),
            ),
          ),
          child: Row(
            children: [
              Text(
                label,
                style: SatevaTypography.bodySm.copyWith(color: palette.onSurfaceMuted),
              ),
              const Spacer(),
              Flexible(
                child: Text(
                  value,
                  textAlign: TextAlign.right,
                  overflow: TextOverflow.ellipsis,
                  style: SatevaTypography.bodySm.copyWith(color: palette.onSurface),
                ),
              ),
              const SizedBox(width: SatevaSpacing.sm),
              Icon(Icons.chevron_right_rounded, size: 16, color: palette.onSurfaceMuted),
            ],
          ),
        ),
      ),
    );
  }
}

class _SwitchRow extends StatelessWidget {
  const _SwitchRow({
    required this.label,
    required this.value,
    required this.onChanged,
  });

  final String label;
  final bool value;
  final ValueChanged<bool> onChanged;

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 6),
      decoration: BoxDecoration(
        border: Border(
          bottom: BorderSide(color: palette.border, width: SatevaSpacing.hairline),
        ),
      ),
      child: Row(
        children: [
          Text(
            label,
            style: SatevaTypography.bodySm.copyWith(color: palette.onSurfaceMuted),
          ),
          const Spacer(),
          Switch.adaptive(
            value: value,
            onChanged: onChanged,
            activeThumbColor: palette.inverse,
            activeTrackColor: palette.inverse.withValues(alpha: 0.3),
            inactiveThumbColor: palette.onSurfaceMuted,
            inactiveTrackColor: palette.surface,
          ),
        ],
      ),
    );
  }
}

class _EditableRow extends StatefulWidget {
  const _EditableRow({
    required this.label,
    required this.value,
    required this.keyboard,
    required this.onSave,
  });

  final String label;
  final String value;
  final TextInputType keyboard;
  final Future<void> Function(String) onSave;

  @override
  State<_EditableRow> createState() => _EditableRowState();
}

class _EditableRowState extends State<_EditableRow> {
  bool _isEditing = false;
  late final TextEditingController _controller;
  final FocusNode _focusNode = FocusNode();
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    _controller = TextEditingController(text: widget.value);
  }

  @override
  void didUpdateWidget(covariant _EditableRow old) {
    super.didUpdateWidget(old);
    if (!_isEditing && widget.value != old.value) {
      _controller.text = widget.value;
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    _focusNode.dispose();
    super.dispose();
  }

  void _toggleEdit() {
    if (_busy) return;
    setState(() {
      _isEditing = !_isEditing;
      if (_isEditing) {
        _controller.text = widget.value;
        _focusNode.requestFocus();
      } else {
        _focusNode.unfocus();
      }
    });
  }

  Future<void> _save() async {
    final val = _controller.text.trim();
    if (val == widget.value) {
      _toggleEdit();
      return;
    }
    setState(() => _busy = true);
    await widget.onSave(val);
    if (!mounted) return;
    setState(() {
      _busy = false;
      _isEditing = false;
    });
    _focusNode.unfocus();
  }

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    
    return Column(
      children: [
        Material(
          color: Colors.transparent,
          child: InkWell(
            onTap: _toggleEdit,
            splashFactory: NoSplash.splashFactory,
            highlightColor: palette.surface,
            child: Container(
              padding: const EdgeInsets.symmetric(vertical: SatevaSpacing.md),
              decoration: BoxDecoration(
                border: Border(
                  bottom: BorderSide(color: palette.border, width: SatevaSpacing.hairline),
                ),
              ),
              child: Row(
                children: [
                  Text(
                    widget.label,
                    style: SatevaTypography.bodySm.copyWith(color: palette.onSurfaceMuted),
                  ),
                  const Spacer(),
                  Flexible(
                    child: AnimatedSwitcher(
                      duration: const Duration(milliseconds: 200),
                      child: Text(
                        widget.value,
                        key: ValueKey(widget.value),
                        textAlign: TextAlign.right,
                        overflow: TextOverflow.ellipsis,
                        style: SatevaTypography.bodySm.copyWith(color: palette.onSurface),
                      ),
                    ),
                  ),
                  const SizedBox(width: SatevaSpacing.sm),
                  Icon(
                    _isEditing ? Icons.keyboard_arrow_up_rounded : Icons.edit_rounded,
                    size: 16,
                    color: palette.onSurfaceMuted,
                  ),
                ],
              ),
            ),
          ),
        ),
        AnimatedSize(
          duration: const Duration(milliseconds: 200),
          curve: Curves.easeOutCubic,
          alignment: Alignment.topCenter,
          child: !_isEditing
              ? const SizedBox.shrink()
              : Padding(
                  padding: const EdgeInsets.only(top: SatevaSpacing.md, bottom: SatevaSpacing.lg),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      SatevaTextField(
                        controller: _controller,
                        keyboardType: widget.keyboard,
                        autofocus: false,
                        enabled: !_busy,
                        textInputAction: TextInputAction.done,
                        onSubmitted: (_) => _save(),
                      ),
                      const SizedBox(height: SatevaSpacing.md),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.end,
                        children: [
                          TextButton(
                            onPressed: _busy ? null : _toggleEdit,
                            child: Text(AppLocalizations.of(context)!.cancel),
                          ),
                          const SizedBox(width: SatevaSpacing.sm),
                          SatevaButton(
                            label: AppLocalizations.of(context)!.save,
                            onPressed: _busy ? null : _save,
                            busy: _busy,
                            size: SatevaButtonSize.sm,
                            fullWidth: false,
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
        ),
      ],
    );
  }
}

class _LangRow extends StatelessWidget {
  const _LangRow({
    required this.lang,
    required this.selected,
    required this.onTap,
  });

  final _Lang lang;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    return InkWell(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: SatevaSpacing.md),
        child: Row(
          children: [
            Expanded(
              child: Text(
                lang.label,
                style: SatevaTypography.body.copyWith(color: palette.onSurface),
              ),
            ),
            if (selected) Icon(Icons.check_rounded, size: 18, color: palette.onSurface),
          ],
        ),
      ),
    );
  }
}
