import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../providers/app_providers.dart';
import '../../theme/app_theme.dart';
import '../../widgets/app_widgets.dart';

class CardDetailScreen extends ConsumerStatefulWidget {
  const CardDetailScreen({super.key, required this.id});
  final String id;

  @override
  ConsumerState<CardDetailScreen> createState() => _CardDetailScreenState();
}

class _CardDetailScreenState extends ConsumerState<CardDetailScreen> {
  Map? data;
  String? error;

  @override
  void initState() {
    super.initState();
    load();
  }

  Future<void> load() async {
    try {
      final response = await ref.read(apiClientProvider).dio.get('/loyalty/my-cards/${widget.id}');
      setState(() => data = response.data['data'] as Map);
    } catch (err) {
      setState(() => error = ref.read(apiClientProvider).message(err));
    }
  }

  @override
  Widget build(BuildContext context) {
    final card = data?['card'] as Map?;
    final history = (data?['history'] as List?) ?? [];
    final current = (card?['current'] as num?)?.toInt() ?? 0;
    final required = (card?['required'] as num?)?.toInt() ?? 0;
    return Scaffold(
      appBar: AppBar(title: const Text('Card details')),
      body: error != null
          ? Center(child: Text(error!))
          : card == null
              ? const Center(child: CircularProgressIndicator())
              : ListView(
                  padding: const EdgeInsets.all(16),
                  children: [
                    Container(
                      padding: const EdgeInsets.all(20),
                      decoration: heroPanel(),
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text(card['shopName']?.toString() ?? '', style: const TextStyle(color: Colors.white, fontSize: 24, fontWeight: FontWeight.w800)),
                        const SizedBox(height: 4),
                        Text(card['offerTitle']?.toString() ?? '', style: TextStyle(color: Colors.white.withValues(alpha: 0.75))),
                        const SizedBox(height: 16),
                        StampRow(current: current, required: required),
                      ]),
                    ),
                    const SizedBox(height: 14),
                    SurfaceCard(
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text('Progress ${card['current']} / ${card['required']}', style: const TextStyle(fontWeight: FontWeight.w700)),
                        const SizedBox(height: 6),
                        Text('Remaining purchases: ${card['remaining']}', style: const TextStyle(color: Color(0xFF5B6D6A))),
                        const SizedBox(height: 4),
                        Text('Reward: ${card['rewardDescription']}', style: const TextStyle(color: Color(0xFF5B6D6A))),
                        const SizedBox(height: 8),
                        StatusChip(card['rewardAvailable'] == true ? 'Reward available' : 'Keep collecting to unlock the reward', tone: card['rewardAvailable'] == true ? 'teal' : 'amber'),
                        const SizedBox(height: 8),
                        Text('Expires: ${card['expiryDate'] ?? ''}', style: const TextStyle(color: Color(0xFF5B6D6A))),
                      ]),
                    ),
                    const SizedBox(height: 18),
                    const SectionTitle('Transaction history'),
                    if (history.isEmpty) const EmptyPanel(title: 'No history yet', body: 'Stamps for this card will appear here.', icon: Icons.history),
                    ...history.map((item) => Padding(
                          padding: const EdgeInsets.only(bottom: 8),
                          child: SurfaceCard(
                            child: Row(children: [
                              Expanded(
                                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                                  Text(item['type']?.toString() ?? '', style: const TextStyle(fontWeight: FontWeight.w700)),
                                  Text('${item['createdAt']} · ${item['status']}', style: const TextStyle(color: Color(0xFF5B6D6A), fontSize: 12)),
                                ]),
                              ),
                              Text('${item['stampsEarned'] ?? 0}', style: const TextStyle(fontWeight: FontWeight.w800, color: AppTheme.teal)),
                            ]),
                          ),
                        )),
                  ],
                ),
    );
  }
}
