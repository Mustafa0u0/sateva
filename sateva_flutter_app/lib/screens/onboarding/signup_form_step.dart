import 'package:flutter/material.dart';

import '../../theme/colors.dart';
import '../../theme/theme.dart';
import '../../theme/typography.dart';
import '../../widgets/sateva_button.dart';
import '../../widgets/sateva_scaffold.dart';

class SignupFormStep extends StatefulWidget {
  const SignupFormStep({
    super.key,
    required this.onDataSubmitted,
    required this.onBack,
  });

  final ValueChanged<Map<String, dynamic>> onDataSubmitted;
  final VoidCallback onBack;

  @override
  State<SignupFormStep> createState() => _SignupFormStepState();
}

class _SignupFormStepState extends State<SignupFormStep> {
  final _nameController = TextEditingController();
  final _phoneController = TextEditingController();
  final _emailController = TextEditingController();

  bool _agreePrivacy = false;
  bool _locationGranted = false;

  bool get _canSubmit =>
      _nameController.text.isNotEmpty &&
      _phoneController.text.isNotEmpty &&
      _agreePrivacy &&
      _locationGranted;

  @override
  void dispose() {
    _nameController.dispose();
    _phoneController.dispose();
    _emailController.dispose();
    super.dispose();
  }

  Future<void> _requestLocation() async {
    // Mock location permission request
    final granted = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Allow "Sateva" to use your location?'),
        content: const Text('We need your location to configure the best nearby VPN server.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text("Don't Allow"),
          ),
          TextButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Allow While Using App'),
          ),
        ],
      ),
    );
    if (granted == true) {
      setState(() => _locationGranted = true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);

    return SatevaScaffold(
      body: CustomScrollView(
        slivers: [
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.only(top: SatevaSpacing.md, bottom: SatevaSpacing.sm),
              child: Row(
                children: [
                  IconButton(
                    icon: Icon(Icons.arrow_back_rounded, color: palette.onSurface),
                    onPressed: widget.onBack,
                  ),
                ],
              ),
            ),
          ),
          SliverToBoxAdapter(
            child: Text(
              'Your information',
              style: SatevaTypography.headingLg.copyWith(color: palette.onSurface),
            ),
          ),
          const SliverToBoxAdapter(child: SizedBox(height: SatevaSpacing.lg)),
          SliverToBoxAdapter(
            child: _TextField(
              controller: _nameController,
              label: 'Full Name',
              hint: 'John Doe',
              onChanged: (_) => setState(() {}),
            ),
          ),
          const SliverToBoxAdapter(child: SizedBox(height: SatevaSpacing.md)),
          SliverToBoxAdapter(
            child: _TextField(
              controller: _phoneController,
              label: 'Phone Number',
              hint: '+1 234 567 8900',
              keyboardType: TextInputType.phone,
              onChanged: (_) => setState(() {}),
            ),
          ),
          const SliverToBoxAdapter(child: SizedBox(height: SatevaSpacing.md)),
          SliverToBoxAdapter(
            child: _TextField(
              controller: _emailController,
              label: 'Email (Optional)',
              hint: 'john@example.com',
              keyboardType: TextInputType.emailAddress,
              onChanged: (_) => setState(() {}),
            ),
          ),
          const SliverToBoxAdapter(child: SizedBox(height: SatevaSpacing.xl)),
          SliverToBoxAdapter(
            child: Text(
              'Permissions',
              style: SatevaTypography.headingMd.copyWith(color: palette.onSurface),
            ),
          ),
          const SliverToBoxAdapter(child: SizedBox(height: SatevaSpacing.md)),
          SliverToBoxAdapter(
            child: _PermissionRow(
              icon: Icons.location_on_outlined,
              title: 'Location access',
              subtitle: 'Required to find the best VPN server.',
              granted: _locationGranted,
              onTap: _locationGranted ? null : _requestLocation,
            ),
          ),
          const SliverToBoxAdapter(child: SizedBox(height: SatevaSpacing.lg)),
          SliverToBoxAdapter(
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.center,
              children: [
                Checkbox(
                  value: _agreePrivacy,
                  onChanged: (v) => setState(() => _agreePrivacy = v ?? false),
                  activeColor: palette.onSurface,
                  checkColor: palette.surface,
                ),
                Expanded(
                  child: Text(
                    'I agree to the privacy policy and terms of service.',
                    style: SatevaTypography.bodySm.copyWith(color: palette.onSurfaceMuted),
                  ),
                ),
              ],
            ),
          ),
          const SliverToBoxAdapter(child: SizedBox(height: SatevaSpacing.xxl)),
          SliverFillRemaining(
            hasScrollBody: false,
            child: Align(
              alignment: Alignment.bottomCenter,
              child: Padding(
                padding: const EdgeInsets.only(bottom: SatevaSpacing.xl),
                child: SatevaButton(
                  label: 'Next',
                  onPressed: _canSubmit
                      ? () => widget.onDataSubmitted({
                            'fullName': _nameController.text,
                            'phone': _phoneController.text,
                            'email': _emailController.text,
                          })
                      : null,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _TextField extends StatelessWidget {
  const _TextField({
    required this.controller,
    required this.label,
    required this.hint,
    this.keyboardType,
    required this.onChanged,
  });

  final TextEditingController controller;
  final String label;
  final String hint;
  final TextInputType? keyboardType;
  final ValueChanged<String> onChanged;

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: SatevaTypography.bodySm.copyWith(color: palette.onSurface)),
        const SizedBox(height: SatevaSpacing.sm),
        TextField(
          controller: controller,
          keyboardType: keyboardType,
          onChanged: onChanged,
          style: SatevaTypography.body.copyWith(color: palette.onSurface),
          decoration: InputDecoration(
            hintText: hint,
            isDense: true,
            contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
          ),
        ),
      ],
    );
  }
}

class _PermissionRow extends StatelessWidget {
  const _PermissionRow({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.granted,
    required this.onTap,
  });

  final IconData icon;
  final String title;
  final String subtitle;
  final bool granted;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final palette = SatevaPalette.of(context);
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(SatevaRadius.card),
      child: Container(
        padding: const EdgeInsets.all(SatevaSpacing.md),
        decoration: BoxDecoration(
          border: Border.all(color: palette.border, width: SatevaSpacing.hairline),
          borderRadius: BorderRadius.circular(SatevaRadius.card),
        ),
        child: Row(
          children: [
            Icon(icon, color: granted ? Colors.green : palette.onSurface, size: 24),
            const SizedBox(width: SatevaSpacing.md),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(title, style: SatevaTypography.bodyMedium.copyWith(color: palette.onSurface)),
                  const SizedBox(height: 2),
                  Text(subtitle, style: SatevaTypography.caption.copyWith(color: palette.onSurfaceMuted)),
                ],
              ),
            ),
            if (granted)
              const Icon(Icons.check_circle_rounded, color: Colors.green)
            else
              Text('Allow', style: SatevaTypography.bodySmMedium.copyWith(color: palette.onSurface)),
          ],
        ),
      ),
    );
  }
}
