import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../providers/app_providers.dart';
import '../../widgets/app_widgets.dart';

final cardsProvider = FutureProvider<List>((ref) async {
  final response = await ref.read(apiClientProvider).dio.get('/loyalty/my-cards');
  return response.data['data'] as List;
});

class CardsScreen extends ConsumerWidget {
  const CardsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final cards = ref.watch(cardsProvider);
    return Scaffold(
      appBar: AppBar(title: const Text('My loyalty cards')),
      body: cards.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, _) => Center(child: Text(ref.read(apiClientProvider).message(error))),
        data: (items) {
          if (items.isEmpty) {
            return const Padding(
              padding: EdgeInsets.all(16),
              child: EmptyPanel(title: 'Visit a shop and collect your first stamp.', body: 'Your loyalty cards will appear here.', icon: Icons.loyalty_outlined),
            );
          }
          return ListView.builder(
            padding: const EdgeInsets.all(16),
            itemCount: items.length,
            itemBuilder: (context, index) {
              final card = items[index] as Map;
              final required = (card['required'] as num?)?.toInt() ?? 0;
              final current = (card['current'] as num?)?.toInt() ?? 0;
              return Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: SurfaceCard(
                  onTap: () => context.push('/cards/${card['id']}'),
                  padding: EdgeInsets.zero,
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(16),
                      decoration: heroPanel(radius: const BorderRadius.vertical(top: Radius.circular(22))),
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text(card['shopName']?.toString() ?? '', style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w800, fontSize: 16)),
                        const SizedBox(height: 2),
                        Text(card['offerTitle']?.toString() ?? '', style: TextStyle(color: Colors.white.withValues(alpha: 0.75))),
                      ]),
                    ),
                    Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        StampRow(current: current, required: required),
                        const SizedBox(height: 10),
                        Text('$current / $required · ${card['remaining']} remaining', style: const TextStyle(color: Color(0xFF5B6D6A), fontWeight: FontWeight.w600)),
                        if (card['rewardAvailable'] == true) ...[
                          const SizedBox(height: 8),
                          const StatusChip('Reward available'),
                        ],
                      ]),
                    ),
                  ]),
                ),
              );
            },
          );
        },
      ),
    );
  }
}
