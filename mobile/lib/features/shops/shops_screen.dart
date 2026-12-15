import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../providers/app_providers.dart';
import '../../theme/app_theme.dart';
import '../../widgets/app_widgets.dart';

class ShopsScreen extends ConsumerStatefulWidget {
  const ShopsScreen({super.key});

  @override
  ConsumerState<ShopsScreen> createState() => _ShopsScreenState();
}

class _ShopsScreenState extends ConsumerState<ShopsScreen> {
  String search = '';
  String category = '';
  List items = [];
  List categories = [];
  String? error;
  bool loading = true;

  @override
  void initState() {
    super.initState();
    load();
  }

  Future<void> load() async {
    setState(() => loading = true);
    try {
      final response = await ref.read(apiClientProvider).dio.get('/customer/shops', queryParameters: {
        if (search.isNotEmpty) 'search': search,
        if (category.isNotEmpty) 'category': category,
        'limit': 50,
      });
      setState(() {
        items = response.data['data']['items'] as List;
        categories = response.data['data']['categories'] as List? ?? [];
        error = null;
      });
    } catch (err) {
      setState(() => error = ref.read(apiClientProvider).message(err));
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Explore shops')),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
            child: TextField(
              decoration: const InputDecoration(prefixIcon: Icon(Icons.search), hintText: 'Search shops'),
              onSubmitted: (value) {
                search = value;
                load();
              },
            ),
          ),
          SizedBox(
            height: 42,
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 16),
              children: [
                Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: ChoiceChip(label: const Text('All'), selected: category.isEmpty, onSelected: (_) { category = ''; load(); }),
                ),
                ...categories.map((item) => Padding(
                      padding: const EdgeInsets.only(right: 8),
                      child: ChoiceChip(
                        label: Text(item.toString()),
                        selected: category == item.toString(),
                        onSelected: (_) {
                          category = item.toString();
                          load();
                        },
                      ),
                    )),
              ],
            ),
          ),
          if (error != null) Padding(padding: const EdgeInsets.all(16), child: Text(error!)),
          Expanded(
            child: loading
                ? const Center(child: CircularProgressIndicator())
                : items.isEmpty
                    ? const Padding(
                        padding: EdgeInsets.all(16),
                        child: EmptyPanel(title: 'No shops match this search.', body: 'Try another name or category.', icon: Icons.storefront_outlined),
                      )
                    : ListView.builder(
                        padding: const EdgeInsets.fromLTRB(16, 12, 16, 16),
                        itemCount: items.length,
                        itemBuilder: (context, index) {
                          final shop = items[index] as Map;
                          return Padding(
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
                          );
                        },
                      ),
          ),
        ],
      ),
    );
  }
}
