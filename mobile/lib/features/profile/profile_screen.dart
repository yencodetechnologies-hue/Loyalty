import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../providers/app_providers.dart';
import '../../theme/app_theme.dart';
import '../../widgets/app_widgets.dart';

class ProfileScreen extends ConsumerStatefulWidget {
  const ProfileScreen({super.key});

  @override
  ConsumerState<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends ConsumerState<ProfileScreen> {
  Map? profile;
  String? error;
  final mobile = TextEditingController();
  final otp = TextEditingController();
  String? devOtp;

  @override
  void initState() {
    super.initState();
    load();
  }

  Future<void> load() async {
    try {
      final response = await ref.read(apiClientProvider).dio.get('/customer/profile');
      setState(() => profile = response.data['data'] as Map);
    } catch (err) {
      setState(() => error = ref.read(apiClientProvider).message(err));
    }
  }

  Future<void> saveSettings(String key, bool value, {bool privacy = false}) async {
    await ref.read(apiClientProvider).dio.put('/customer/settings', data: {
      if (!privacy) 'notificationSettings': {key: value},
      if (privacy) 'privacySettings': {key: value},
    });
    await load();
  }

  @override
  Widget build(BuildContext context) {
    final notifications = profile?['notificationSettings'] as Map? ?? {};
    final privacy = profile?['privacySettings'] as Map? ?? {};
    return Scaffold(
      appBar: AppBar(title: const Text('Profile')),
      body: profile == null
          ? Center(child: error != null ? Text(error!) : const CircularProgressIndicator())
          : ListView(
              padding: const EdgeInsets.all(16),
              children: [
                Container(
                  padding: const EdgeInsets.all(18),
                  decoration: heroPanel(),
                  child: Row(children: [
                    CircleAvatar(
                      radius: 26,
                      backgroundColor: Colors.white.withValues(alpha: 0.15),
                      foregroundColor: Colors.white,
                      child: Text((profile?['name']?.toString() ?? 'U').substring(0, 1).toUpperCase(), style: const TextStyle(fontWeight: FontWeight.w800)),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text(profile?['name']?.toString() ?? '', style: const TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.w800)),
                        Text(profile?['mobile']?.toString() ?? '', style: TextStyle(color: Colors.white.withValues(alpha: 0.75))),
                        Text(profile?['email']?.toString() ?? '', style: TextStyle(color: Colors.white.withValues(alpha: 0.75))),
                      ]),
                    ),
                  ]),
                ),
                const SizedBox(height: 12),
                FilledButton.tonal(onPressed: () => context.push('/profile/edit'), child: const Text('Edit profile')),
                const SizedBox(height: 16),
                SurfaceCard(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    const Text('Change mobile number', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 16)),
                    const SizedBox(height: 12),
                    TextField(controller: mobile, decoration: const InputDecoration(labelText: 'New mobile number')),
                    const SizedBox(height: 10),
                    TextField(controller: otp, decoration: const InputDecoration(labelText: 'OTP')),
                    if (devOtp != null) Padding(padding: const EdgeInsets.only(top: 8), child: Text('Development OTP: $devOtp', style: const TextStyle(color: AppTheme.teal, fontWeight: FontWeight.w600))),
                    Row(children: [
                      TextButton(
                        onPressed: () async {
                          final response = await ref.read(apiClientProvider).dio.post('/customer/mobile/send-otp', data: {'mobile': mobile.text.trim()});
                          setState(() => devOtp = response.data['data']['devOtp']?.toString());
                        },
                        child: const Text('Send OTP'),
                      ),
                      TextButton(
                        onPressed: () async {
                          await ref.read(apiClientProvider).dio.post('/customer/mobile/verify', data: {'mobile': mobile.text.trim(), 'otp': otp.text.trim()});
                          await load();
                        },
                        child: const Text('Verify'),
                      ),
                    ]),
                  ]),
                ),
                const SizedBox(height: 12),
                SurfaceCard(
                  padding: const EdgeInsets.symmetric(vertical: 8),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    const Padding(padding: EdgeInsets.fromLTRB(16, 8, 16, 0), child: Text('Notification settings', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 16))),
                    for (final key in ['offers', 'stamps', 'rewards', 'expiry'])
                      SwitchListTile(
                        title: Text(key),
                        value: notifications[key] != false,
                        onChanged: (value) => saveSettings(key, value),
                      ),
                  ]),
                ),
                const SizedBox(height: 12),
                SurfaceCard(
                  padding: const EdgeInsets.symmetric(vertical: 8),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    const Padding(padding: EdgeInsets.fromLTRB(16, 8, 16, 0), child: Text('Privacy settings', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 16))),
                    SwitchListTile(
                      title: const Text('Show my name to shops'),
                      value: privacy['showNameToShops'] != false,
                      onChanged: (value) => saveSettings('showNameToShops', value, privacy: true),
                    ),
                    SwitchListTile(
                      title: const Text('Marketing messages'),
                      value: privacy['marketing'] == true,
                      onChanged: (value) => saveSettings('marketing', value, privacy: true),
                    ),
                  ]),
                ),
                const SizedBox(height: 12),
                OutlinedButton(
                  onPressed: () async {
                    await ref.read(apiClientProvider).dio.post('/customer/delete-request');
                    if (context.mounted) {
                      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Deletion request submitted')));
                    }
                  },
                  child: const Text('Request account deletion'),
                ),
                const SizedBox(height: 8),
                FilledButton(
                  onPressed: () => ref.read(authProvider.notifier).logout(),
                  child: const Text('Log out'),
                ),
              ],
            ),
    );
  }
}

class EditProfileScreen extends ConsumerStatefulWidget {
  const EditProfileScreen({super.key});

  @override
  ConsumerState<EditProfileScreen> createState() => _EditProfileScreenState();
}

class _EditProfileScreenState extends ConsumerState<EditProfileScreen> {
  final name = TextEditingController();
  final email = TextEditingController();
  String? error;

  Future<void> save() async {
    try {
      await ref.read(apiClientProvider).dio.put('/customer/profile', data: {'name': name.text.trim(), 'email': email.text.trim()});
      if (mounted) context.pop();
    } catch (err) {
      setState(() => error = ref.read(apiClientProvider).message(err));
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Edit profile')),
      body: Padding(
        padding: const EdgeInsets.all(16),
        child: SurfaceCard(
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            TextField(controller: name, decoration: const InputDecoration(labelText: 'Full name')),
            const SizedBox(height: 12),
            TextField(controller: email, decoration: const InputDecoration(labelText: 'Email')),
            if (error != null) Padding(padding: const EdgeInsets.only(top: 8), child: Text(error!, style: const TextStyle(color: Colors.red))),
            const SizedBox(height: 16),
            FilledButton(onPressed: save, child: const Text('Save')),
          ]),
        ),
      ),
    );
  }
}
