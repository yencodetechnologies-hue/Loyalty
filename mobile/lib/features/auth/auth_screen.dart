import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../config/app_config.dart';
import '../../providers/app_providers.dart';
import '../../services/push_service.dart';
import '../../theme/app_theme.dart';
import '../../widgets/app_widgets.dart';

class AuthScreen extends ConsumerStatefulWidget {
  const AuthScreen({super.key});

  @override
  ConsumerState<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends ConsumerState<AuthScreen> {
  final name = TextEditingController();
  final mobile = TextEditingController(text: '9666661193');
  final email = TextEditingController();
  final otp = TextEditingController();
  bool register = false;
  bool otpSent = false;
  String purpose = 'login';
  String? devOtp;
  String? error;
  bool loading = false;

  Future<void> submit() async {
    setState(() {
      loading = true;
      error = null;
    });
    final api = ref.read(apiClientProvider);
    try {
      if (!otpSent) {
        if (register) {
          final response = await api.dio.post('/auth/customer/register', data: {
            'fullName': name.text.trim(),
            'mobile': mobile.text.trim(),
            if (email.text.trim().isNotEmpty) 'email': email.text.trim(),
          });
          purpose = 'register';
          devOtp = response.data['data']['devOtp']?.toString();
        } else {
          final response = await api.dio.post('/auth/customer/send-otp', data: {
            'mobile': mobile.text.trim(),
            'purpose': 'login',
          });
          purpose = 'login';
          devOtp = response.data['data']['devOtp']?.toString();
        }
        if (devOtp != null && devOtp!.isNotEmpty) otp.text = devOtp!;
        setState(() => otpSent = true);
      } else {
        final response = await api.dio.post('/auth/customer/verify-otp', data: {
          'mobile': mobile.text.trim(),
          'otp': otp.text.trim(),
          'purpose': purpose,
        });
        await ref.read(authProvider.notifier).setSession(Map<String, dynamic>.from(response.data['data'] as Map));
        await PushService.register(api);
      }
    } catch (err) {
      setState(() => error = api.message(err));
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(24),
          children: [
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.all(22),
              decoration: heroPanel(radius: BorderRadius.circular(28)),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Container(
                  width: 46,
                  height: 46,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Colors.white.withValues(alpha: 0.28), Colors.white.withValues(alpha: 0.08)]),
                    borderRadius: BorderRadius.circular(16),
                    boxShadow: const [BoxShadow(color: Color(0x33000000), blurRadius: 8, offset: Offset(0, 4))],
                  ),
                  child: const Text('LR', style: TextStyle(color: Colors.white, fontWeight: FontWeight.w800)),
                ),
                const SizedBox(height: 18),
                Text(AppConfig.appName, style: const TextStyle(color: Colors.white, fontSize: 28, fontWeight: FontWeight.w800)),
                const SizedBox(height: 8),
                Text(
                  register ? 'Create your loyalty account' : 'Sign in with your mobile number',
                  style: TextStyle(color: Colors.white.withValues(alpha: 0.78), fontSize: 15, height: 1.4),
                ),
              ]),
            ),
            const SizedBox(height: 20),
            Container(
              padding: const EdgeInsets.all(18),
              decoration: BoxDecoration(
                gradient: const LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Colors.white, Color(0xFFF4FAF8)]),
                borderRadius: BorderRadius.circular(24),
                border: Border.all(color: const Color(0x1F0F766E)),
                boxShadow: const [
                  BoxShadow(color: Color(0x140B3F3C), blurRadius: 0, offset: Offset(0, 7)),
                  BoxShadow(color: Color(0x240B3F3C), blurRadius: 24, offset: Offset(0, 16)),
                ],
              ),
              child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                if (register && !otpSent) ...[
                  TextField(controller: name, decoration: const InputDecoration(labelText: 'Full name')),
                  const SizedBox(height: 12),
                  TextField(controller: email, decoration: const InputDecoration(labelText: 'Email (optional)')),
                  const SizedBox(height: 12),
                ],
                TextField(controller: mobile, keyboardType: TextInputType.phone, decoration: const InputDecoration(labelText: 'Mobile number')),
                if (otpSent) ...[
                  const SizedBox(height: 12),
                  TextField(controller: otp, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'OTP')),
                  if (devOtp != null)
                    Padding(
                      padding: const EdgeInsets.only(top: 8),
                      child: Text('Development OTP: $devOtp', style: const TextStyle(color: AppTheme.teal, fontWeight: FontWeight.w600)),
                    ),
                ],
                if (error != null) Padding(padding: const EdgeInsets.only(top: 12), child: Text(error!, style: const TextStyle(color: Colors.red))),
                const SizedBox(height: 16),
                FilledButton(onPressed: loading ? null : submit, child: Text(loading ? 'Please wait' : otpSent ? 'Verify OTP' : 'Continue')),
                TextButton(
                  onPressed: () => setState(() {
                    register = !register;
                    otpSent = false;
                    error = null;
                  }),
                  child: Text(register ? 'Already have an account? Sign in' : 'New here? Create an account'),
                ),
              ]),
            ),
          ],
        ),
      ),
    );
  }
}
