import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../providers/app_providers.dart';
import '../../theme/app_theme.dart';
import '../../widgets/app_widgets.dart';

class NotificationsScreen extends ConsumerStatefulWidget {
  const NotificationsScreen({super.key});

  @override
  ConsumerState<NotificationsScreen> createState() => _NotificationsScreenState();
}

class _NotificationsScreenState extends ConsumerState<NotificationsScreen> {
  List items = [];
  String? error;

  @override
  void initState() {
    super.initState();
    load();
  }

  Future<void> load() async {
    try {
      final response = await ref.read(apiClientProvider).dio.get('/customer/notifications', queryParameters: {'limit': 50});
      setState(() => items = response.data['data']['items'] as List);
    } catch (err) {
      setState(() => error = ref.read(apiClientProvider).message(err));
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Notifications')),
      body: error != null
          ? Center(child: Text(error!))
          : items.isEmpty
              ? const Padding(
                  padding: EdgeInsets.all(16),
                  child: EmptyPanel(title: 'No notifications yet.', body: 'Offers, stamps, and rewards will show up here.', icon: Icons.notifications_none),
                )
              : ListView.builder(
                  padding: const EdgeInsets.all(16),
                  itemCount: items.length,
                  itemBuilder: (context, index) {
                    final item = items[index] as Map;
                    final unread = item['read'] != true;
                    return Padding(
                      padding: const EdgeInsets.only(bottom: 10),
                      child: SurfaceCard(
                        onTap: () async {
                          await ref.read(apiClientProvider).dio.post('/customer/notifications/${item['_id']}/read');
                          load();
                        },
                        child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                          Container(
                            width: 40,
                            height: 40,
                            decoration: BoxDecoration(
                              gradient: LinearGradient(
                                begin: Alignment.topCenter,
                                end: Alignment.bottomCenter,
                                colors: unread ? const [Color(0xFFE6FFFB), Color(0xFF99F6E4)] : const [Colors.white, Color(0xFFF1F5F4)],
                              ),
                              borderRadius: BorderRadius.circular(14),
                              boxShadow: const [BoxShadow(color: Color(0x220F766E), blurRadius: 8, offset: Offset(0, 3))],
                            ),
                            child: Icon(Icons.notifications_outlined, color: unread ? AppTheme.teal : const Color(0xFF94A3B8)),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                              Text(item['title']?.toString() ?? '', style: TextStyle(fontWeight: unread ? FontWeight.w800 : FontWeight.w600)),
                              const SizedBox(height: 4),
                              Text(item['body']?.toString() ?? '', style: const TextStyle(color: Color(0xFF5B6D6A), height: 1.35)),
                            ]),
                          ),
                          if (unread) const Padding(padding: EdgeInsets.only(top: 6), child: Icon(Icons.circle, size: 10, color: AppTheme.teal)),
                        ]),
                      ),
                    );
                  },
                ),
    );
  }
}
