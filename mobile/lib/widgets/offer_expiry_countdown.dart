import 'dart:async';
import 'package:flutter/material.dart';

class OfferExpiryCountdown extends StatefulWidget {
  const OfferExpiryCountdown({super.key, required this.expiryDate});
  final DateTime expiryDate;

  @override
  State<OfferExpiryCountdown> createState() => _OfferExpiryCountdownState();
}

class _OfferExpiryCountdownState extends State<OfferExpiryCountdown> {
  Timer? timer;
  DateTime now = DateTime.now();

  @override
  void initState() {
    super.initState();
    timer = Timer.periodic(const Duration(seconds: 1), (_) {
      if (mounted) setState(() => now = DateTime.now());
    });
  }

  @override
  void dispose() {
    timer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final remaining = widget.expiryDate.difference(now);
    if (remaining.isNegative || remaining > const Duration(hours: 24)) return const SizedBox.shrink();
    final seconds = remaining.inSeconds;
    final hours = seconds ~/ 3600;
    final minutes = (seconds % 3600) ~/ 60;
    final tail = seconds % 60;
    return Text('Expires in ${hours}h ${minutes}m ${tail}s', style: const TextStyle(color: Color(0xFFE11D48), fontWeight: FontWeight.w700, fontSize: 12));
  }
}
