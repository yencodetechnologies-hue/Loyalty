import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../providers/app_providers.dart';
import '../../theme/app_theme.dart';
import '../../widgets/app_widgets.dart';
import '../../widgets/offer_expiry_countdown.dart';

final homeProvider = FutureProvider<Map<String, dynamic>>((ref) async {
  final response = await ref.read(apiClientProvider).dio.get('/customer/home');
  return Map<String, dynamic>.from(response.data['data'] as Map);
});

class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final home = ref.watch(homeProvider);
    return Scaffold(
      appBar: AppBar(
        title: const Text('Loyalty Rewards'),
        actions: [IconButton(onPressed: () => context.push('/notifications'), icon: const Icon(Icons.notifications_outlined))],
      ),
      body: home.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, _) => Center(child: Text(ref.read(apiClientProvider).message(error))),
        data: (data) {
          final offers = (data['activeOffers'] as List?) ?? [];
          final shops = (data['featuredShops'] as List?) ?? [];
          final recent = (data['recentActivity'] as List?) ?? [];
          return RefreshIndicator(
            onRefresh: () async => ref.invalidate(homeProvider),
            child: ListView(
              padding: const EdgeInsets.all(16),
              children: [
                Container(
                  padding: const EdgeInsets.all(20),
                  decoration: heroPanel(),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text('Hello, ${data['greetingName'] ?? ''}', style: const TextStyle(color: Colors.white, fontSize: 24, fontWeight: FontWeight.w800)),
                    const SizedBox(height: 6),
                    Text('Collect stamps and unlock rewards at participating shops.', style: TextStyle(color: Colors.white.withValues(alpha: 0.75), height: 1.4)),
                  ]),
                ),
                const SizedBox(height: 16),
                Row(children: [
                  Expanded(child: StatTile(label: 'Loyalty points', value: '${data['totalPoints'] ?? 0}', icon: Icons.stars_rounded)),
                  const SizedBox(width: 12),
                  Expanded(child: StatTile(label: 'Rewards ready', value: '${data['availableRewards'] ?? 0}', icon: Icons.card_giftcard)),
                ]),
                const SizedBox(height: 12),
                StatTile(label: 'Participating shops', value: '${data['participatingShops'] ?? 0}', icon: Icons.storefront_outlined),
                const SizedBox(height: 20),
                const SectionTitle('Active offers'),
                if (offers.isEmpty) const EmptyPanel(title: 'No active offers yet.', body: 'New shop offers will appear here.', icon: Icons.local_offer_outlined),
                ...offers.map((offer) => Padding(
                      padding: const EdgeInsets.only(bottom: 10),
                      child: SurfaceCard(
                        child: Row(children: [
                          Container(
                            width: 42,
                            height: 42,
                            decoration: BoxDecoration(
                              gradient: const LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0xFFE6FFFB), Color(0xFF99F6E4)]),
                              borderRadius: BorderRadius.circular(14),
                              boxShadow: const [BoxShadow(color: Color(0x330F766E), blurRadius: 8, offset: Offset(0, 4))],
                            ),
                            child: const Icon(Icons.local_offer_outlined, color: AppTheme.teal),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                              Text(offer['title']?.toString() ?? '', style: const TextStyle(fontWeight: FontWeight.w700)),
                              const SizedBox(height: 2),
                              Text(offer['rewardDescription']?.toString() ?? '', style: const TextStyle(color: Color(0xFF5B6D6A))),
                              const SizedBox(height: 4),
                              Text(_offerTiming(context, Map<String, dynamic>.from(offer as Map)), style: const TextStyle(color: Color(0xFF5B6D6A), fontSize: 12)),
                              if (offer['status'] == 'active' && DateTime.tryParse(offer['startDate']?.toString() ?? '')?.isBefore(DateTime.now()) == true && DateTime.tryParse(offer['expiryDate']?.toString() ?? '') != null)
                                OfferExpiryCountdown(expiryDate: DateTime.parse(offer['expiryDate'].toString())),
                            ]),
                          ),
                        ]),
                      ),
                    )),
                const SizedBox(height: 8),
                const SectionTitle('Featured shops'),
                ...shops.map((shop) => Padding(
                      padding: const EdgeInsets.only(bottom: 10),
                      child: SurfaceCard(
                        onTap: () => context.push('/shops/${shop['_id']}'),
                        child: Row(children: [
                          CircleAvatar(
                            backgroundColor: const Color(0xFFCCFBF1),
                            foregroundColor: AppTheme.teal,
                            child: Text((shop['name']?.toString() ?? 'S').substring(0, 1).toUpperCase()),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                              Text(shop['name']?.toString() ?? '', style: const TextStyle(fontWeight: FontWeight.w700)),
                              Text('${shop['category'] ?? ''} · ${shop['city'] ?? ''}', style: const TextStyle(color: Color(0xFF5B6D6A))),
                            ]),
                          ),
                          const Icon(Icons.chevron_right, color: Color(0xFF94A3B8)),
                        ]),
                      ),
                    )),
                const SizedBox(height: 8),
                const SectionTitle('Recent activity'),
                if (recent.isEmpty) const EmptyPanel(title: 'No activity yet', body: 'Stamps and rewards will show up here.', icon: Icons.history),
                ...recent.map((item) => Padding(
                      padding: const EdgeInsets.only(bottom: 8),
                      child: SurfaceCard(
                        child: Row(children: [
                          const Icon(Icons.bolt_outlined, color: AppTheme.teal),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                              Text(item['type']?.toString() ?? '', style: const TextStyle(fontWeight: FontWeight.w700)),
                              Text(item['createdAt']?.toString() ?? '', style: const TextStyle(color: Color(0xFF5B6D6A), fontSize: 12)),
                            ]),
                          ),
                        ]),
                      ),
                    )),
              ],
            ),
          );
        },
      ),
    );
  }
}

String _offerTiming(BuildContext context, Map<String, dynamic> offer) {
  final now = DateTime.now();
  final start = DateTime.tryParse(offer['startDate']?.toString() ?? '');
  final expiry = DateTime.tryParse(offer['expiryDate']?.toString() ?? '');
  final expired = offer['status'] == 'expired' || (expiry != null && expiry.isBefore(now));
  final date = expired ? expiry : (start != null && start.isAfter(now) ? start : expiry);
  if (date == null) return 'Offer timing unavailable';
  final label = expired ? 'Expired' : (start != null && start.isAfter(now) ? 'Starts' : 'Valid until');
  return '$label ${MaterialLocalizations.of(context).formatMediumDate(date)} ${MaterialLocalizations.of(context).formatTimeOfDay(TimeOfDay.fromDateTime(date))}';
}
