import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../providers/app_providers.dart';
import '../../theme/app_theme.dart';
import '../../widgets/app_widgets.dart';

class RewardsScreen extends ConsumerStatefulWidget {
  const RewardsScreen({super.key});

  @override
  ConsumerState<RewardsScreen> createState() => _RewardsScreenState();
}

class _RewardsScreenState extends ConsumerState<RewardsScreen> {
  String status = 'available';
  List items = [];
  List history = [];
  String? error;

  @override
  void initState() {
    super.initState();
    load();
  }

  Future<void> load() async {
    try {
      final api = ref.read(apiClientProvider);
      final rewards = await api.dio.get('/loyalty/my-rewards', queryParameters: {'status': status});
      final tx = await api.dio.get('/loyalty/history', queryParameters: {'limit': 30});
      setState(() {
        items = rewards.data['data'] as List;
        history = tx.data['data']['items'] as List;
        error = null;
      });
    } catch (err) {
      setState(() => error = ref.read(apiClientProvider).message(err));
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('My rewards')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Wrap(spacing: 8, children: [
            for (final value in ['available', 'redeemed', 'expired'])
              ChoiceChip(
                label: Text(value),
                selected: status == value,
                onSelected: (_) {
                  status = value;
                  load();
                },
              ),
          ]),
          const SizedBox(height: 12),
          if (error != null) Text(error!),
          if (items.isEmpty) const EmptyPanel(title: 'No rewards in this list.', body: 'Unlocked rewards appear here when a card is complete.', icon: Icons.card_giftcard_outlined),
          ...items.map((item) => Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: SurfaceCard(
                  child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Container(
                      width: 42,
                      height: 42,
                      decoration: BoxDecoration(
                        gradient: const LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0xFFE6FFFB), Color(0xFF99F6E4)]),
                        borderRadius: BorderRadius.circular(14),
                        boxShadow: const [BoxShadow(color: Color(0x330F766E), blurRadius: 8, offset: Offset(0, 4))],
                      ),
                      child: const Icon(Icons.card_giftcard, color: AppTheme.teal),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text(item['title']?.toString() ?? '', style: const TextStyle(fontWeight: FontWeight.w700)),
                        const SizedBox(height: 4),
                        Text('${item['description'] ?? ''}', style: const TextStyle(color: Color(0xFF5B6D6A))),
                        const SizedBox(height: 8),
                        StatusChip('${item['status']}', tone: item['status'] == 'expired' ? 'rose' : 'teal'),
                      ]),
                    ),
                  ]),
                ),
              )),
          const SizedBox(height: 16),
          const SectionTitle('Transaction history'),
          if (history.isEmpty) const EmptyPanel(title: 'No transactions yet', body: 'Stamp and redemption history will appear here.', icon: Icons.receipt_long_outlined),
          ...history.map((item) => Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: SurfaceCard(
                  child: Row(children: [
                    Expanded(
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text('${item['shopId'] is Map ? item['shopId']['name'] : ''} · ${item['type']}', style: const TextStyle(fontWeight: FontWeight.w700)),
                        const SizedBox(height: 2),
                        Text('${item['offerId'] is Map ? item['offerId']['title'] : ''}', style: const TextStyle(color: Color(0xFF5B6D6A))),
                        Text('${item['createdAt']} · ${item['status']}', style: const TextStyle(color: Color(0xFF5B6D6A), fontSize: 12)),
                      ]),
                    ),
                    Text(item['type'] == 'redemption' ? 'Redeemed' : '+${item['stampsEarned'] ?? 0}', style: const TextStyle(fontWeight: FontWeight.w800, color: AppTheme.teal)),
                  ]),
                ),
              )),
        ],
      ),
    );
  }
}
