import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../providers/app_providers.dart';
import '../../theme/app_theme.dart';
import '../../widgets/app_widgets.dart';
import '../../widgets/offer_expiry_countdown.dart';

class ShopDetailScreen extends ConsumerStatefulWidget {
  const ShopDetailScreen({super.key, required this.id});
  final String id;

  @override
  ConsumerState<ShopDetailScreen> createState() => _ShopDetailScreenState();
}

class _ShopDetailScreenState extends ConsumerState<ShopDetailScreen> {
  Map? data;
  String? error;

  Set<String> get activatedOfferIds => ((data?['activatedOfferIds'] as List?) ?? []).map((id) => id.toString()).toSet();

  Future<void> activateOffer(String id) async {
    try {
      await ref.read(apiClientProvider).dio.post('/customer/offers/$id/activate');
      await load();
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Offer activated. You can find its QR in My Loyalty Cards.')));
    } catch (err) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(ref.read(apiClientProvider).message(err))));
    }
  }

  String offerTiming(Map offer) {
    final now = DateTime.now();
    final expiry = DateTime.tryParse(offer['expiryDate']?.toString() ?? '');
    final start = DateTime.tryParse(offer['startDate']?.toString() ?? '');
    final expired = offer['status'] == 'expired' || (expiry != null && expiry.isBefore(now));
    final date = expired ? expiry : (start != null && start.isAfter(now) ? start : expiry);
    if (date == null) return 'Offer timing unavailable';
    final label = expired ? 'Expired' : (start != null && start.isAfter(now) ? 'Starts' : 'Valid until');
    return '$label ${MaterialLocalizations.of(context).formatMediumDate(date)} ${MaterialLocalizations.of(context).formatTimeOfDay(TimeOfDay.fromDateTime(date))}';
  }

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
                              const SizedBox(height: 5),
                              Text(offerTiming(Map<String, dynamic>.from(offer as Map)), style: const TextStyle(color: Color(0xFF5B6D6A), fontSize: 12)),
                              if (offer['status'] == 'active' && DateTime.tryParse(offer['startDate']?.toString() ?? '')?.isBefore(DateTime.now()) == true && DateTime.tryParse(offer['expiryDate']?.toString() ?? '') != null)
                                OfferExpiryCountdown(expiryDate: DateTime.parse(offer['expiryDate'].toString())),
                              if (offer['status'] == 'active' && DateTime.tryParse(offer['startDate']?.toString() ?? '')?.isBefore(DateTime.now()) == true && DateTime.tryParse(offer['expiryDate']?.toString() ?? '')?.isAfter(DateTime.now()) == true) ...[
                                const SizedBox(height: 10),
                                SizedBox(width: double.infinity, child: FilledButton(
                                  onPressed: activatedOfferIds.contains(offer['_id']?.toString()) ? null : () => activateOffer(offer['_id'].toString()),
                                  child: Text(activatedOfferIds.contains(offer['_id']?.toString()) ? 'Offer activated • Find its QR in My Loyalty Cards' : 'Activate offer'),
                                )),
                              ],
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
