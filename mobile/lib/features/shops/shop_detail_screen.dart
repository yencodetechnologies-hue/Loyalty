import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../providers/app_providers.dart';
import '../../theme/app_theme.dart';
import '../../widgets/app_widgets.dart';

class ShopDetailScreen extends ConsumerStatefulWidget {
  const ShopDetailScreen({super.key, required this.id});
  final String id;

  @override
  ConsumerState<ShopDetailScreen> createState() => _ShopDetailScreenState();
}

class _ShopDetailScreenState extends ConsumerState<ShopDetailScreen> {
  Map? data;
  String? error;

  @override
  void initState() {
    super.initState();
    load();
  }

  Future<void> load() async {
    try {
      final response = await ref.read(apiClientProvider).dio.get('/customer/shops/${widget.id}');
      setState(() => data = response.data['data'] as Map);
    } catch (err) {
      setState(() => error = ref.read(apiClientProvider).message(err));
    }
  }

  @override
  Widget build(BuildContext context) {
    final shop = data?['shop'] as Map?;
    final offers = (data?['offers'] as List?) ?? [];
    return Scaffold(
      appBar: AppBar(title: Text(shop?['name']?.toString() ?? 'Shop')),
      body: error != null
          ? Center(child: Text(error!))
          : shop == null
              ? const Center(child: CircularProgressIndicator())
              : ListView(
                  padding: const EdgeInsets.all(16),
                  children: [
                    Container(
                      padding: const EdgeInsets.all(20),
                      decoration: heroPanel(),
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text(shop['name']?.toString() ?? '', style: const TextStyle(color: Colors.white, fontSize: 24, fontWeight: FontWeight.w800)),
                        const SizedBox(height: 6),
                        Text('${shop['category'] ?? ''} · ${shop['city'] ?? ''}', style: TextStyle(color: Colors.white.withValues(alpha: 0.75))),
                      ]),
                    ),
                    const SizedBox(height: 14),
                    SurfaceCard(
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text(shop['description']?.toString() ?? '', style: const TextStyle(height: 1.45)),
                        const SizedBox(height: 12),
                        Text('${shop['address']}, ${shop['city']}, ${shop['state']}', style: const TextStyle(color: Color(0xFF5B6D6A))),
                        const SizedBox(height: 4),
                        Text('Contact: ${shop['mobile']}', style: const TextStyle(color: Color(0xFF5B6D6A))),
                        const SizedBox(height: 4),
                        Text('Category: ${shop['category']}', style: const TextStyle(color: Color(0xFF5B6D6A))),
                      ]),
                    ),
                    const SizedBox(height: 18),
                    const SectionTitle('Loyalty offers'),
                    ...offers.map((offer) => Padding(
                          padding: const EdgeInsets.only(bottom: 10),
                          child: SurfaceCard(
                            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                              Text(offer['title']?.toString() ?? '', style: const TextStyle(fontWeight: FontWeight.w700)),
                              const SizedBox(height: 4),
                              Text('${offer['rewardDescription'] ?? ''}', style: const TextStyle(color: AppTheme.teal, fontWeight: FontWeight.w600)),
                              if ((offer['terms'] ?? '').toString().isNotEmpty) ...[
                                const SizedBox(height: 6),
                                Text('${offer['terms']}', style: const TextStyle(color: Color(0xFF5B6D6A), height: 1.4)),
                              ],
                            ]),
                          ),
                        )),
                    if (offers.isEmpty) const EmptyPanel(title: 'No active offers at this shop.', body: 'Check back later for a new loyalty offer.', icon: Icons.local_offer_outlined),
                  ],
                ),
    );
  }
}
