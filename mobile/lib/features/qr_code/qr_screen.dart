import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:qr_flutter/qr_flutter.dart';
import '../../providers/app_providers.dart';
import '../../theme/app_theme.dart';

class QrScreen extends ConsumerStatefulWidget {
  const QrScreen({super.key});

  @override
  ConsumerState<QrScreen> createState() => _QrScreenState();
}

class _QrScreenState extends ConsumerState<QrScreen> {
  String? token;
  String? accessCode;
  DateTime? expiresAt;
  String? error;
  Timer? timer;
  int remaining = 0;
  bool refreshing = false;

  @override
  void initState() {
    super.initState();
    refresh();
  }

  @override
  void dispose() {
    timer?.cancel();
    super.dispose();
  }

  Future<void> refresh() async {
    if (refreshing) return;
    refreshing = true;
    try {
      final response = await ref.read(apiClientProvider).dio.post('/qr/generate');
      final data = response.data['data'];
      setState(() {
        token = data['token'] as String;
        accessCode = data['accessCode'] as String;
        expiresAt = DateTime.tryParse(data['expiresAt'].toString());
        remaining = expiresAt?.difference(DateTime.now()).inSeconds ?? 0;
        error = null;
      });
      timer?.cancel();
      timer = Timer.periodic(const Duration(seconds: 1), (_) {
        if (expiresAt == null) return;
        final left = expiresAt!.difference(DateTime.now()).inSeconds;
        if (left <= 0) {
          if (mounted) setState(() => remaining = 0);
          refresh();
        } else if (mounted) {
          setState(() => remaining = left);
        }
      });
    } catch (err) {
      if (mounted) setState(() => error = ref.read(apiClientProvider).message(err));
    } finally {
      refreshing = false;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('My QR code')),
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Container(
                width: double.infinity,
                padding: const EdgeInsets.fromLTRB(20, 22, 20, 20),
                decoration: BoxDecoration(
                  gradient: const LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Colors.white, Color(0xFFF4FAF8)]),
                  borderRadius: BorderRadius.circular(28),
                  border: Border.all(color: const Color(0x1F0F766E)),
                  boxShadow: const [
                    BoxShadow(color: Color(0x180B3F3C), blurRadius: 0, offset: Offset(0, 8)),
                    BoxShadow(color: Color(0x280B3F3C), blurRadius: 28, offset: Offset(0, 16)),
                  ],
                ),
                child: Column(children: [
                  const Text('Show this code at a participating shop. It expires quickly and does not contain your mobile number.', textAlign: TextAlign.center, style: TextStyle(color: Color(0xFF5B6D6A), height: 1.4)),
                  const SizedBox(height: 20),
                  if (error != null) Text(error!, style: const TextStyle(color: Colors.red)),
                  if (token != null && remaining > 0)
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: const Color(0xFFF3F7F6),
                        borderRadius: BorderRadius.circular(20),
                        boxShadow: const [BoxShadow(color: Color(0x140B3F3C), blurRadius: 0, offset: Offset(0, 4))],
                      ),
                      child: QrImageView(data: token!, size: 230, backgroundColor: Colors.white),
                    ),
                  if (token != null && remaining == 0) const Text('QR and code expired. Refreshing...', style: TextStyle(color: Colors.red)),
                  if (accessCode != null && remaining > 0) ...[
                    const SizedBox(height: 14),
                    const Text('If scanning fails, ask the shop staff to enter this code:', textAlign: TextAlign.center, style: TextStyle(color: Color(0xFF5B6D6A))),
                    const SizedBox(height: 5),
                    Text(accessCode!, style: const TextStyle(fontSize: 25, fontWeight: FontWeight.w800, letterSpacing: 5, color: AppTheme.teal)),
                  ],
                  const SizedBox(height: 16),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                    decoration: BoxDecoration(color: const Color(0xFFCCFBF1), borderRadius: BorderRadius.circular(999)),
                    child: Text(remaining > 0 ? 'Refreshes in $remaining s' : 'Preparing code', style: const TextStyle(color: AppTheme.teal, fontWeight: FontWeight.w700)),
                  ),
                ]),
              ),
              const SizedBox(height: 16),
              FilledButton.icon(onPressed: refresh, icon: const Icon(Icons.refresh), label: const Text('Refresh QR')),
            ],
          ),
        ),
      ),
    );
  }
}
