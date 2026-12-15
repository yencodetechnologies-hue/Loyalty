import 'package:flutter/material.dart';
import '../home/home_screen.dart';
import '../shops/shops_screen.dart';
import '../qr_code/qr_screen.dart';
import '../loyalty/cards_screen.dart';
import '../rewards/rewards_screen.dart';
import '../profile/profile_screen.dart';

class HomeShell extends StatefulWidget {
  const HomeShell({super.key});

  @override
  State<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends State<HomeShell> {
  int index = 0;

  @override
  Widget build(BuildContext context) {
    final pages = const [
      HomeScreen(),
      ShopsScreen(),
      QrScreen(),
      CardsScreen(),
      RewardsScreen(),
      ProfileScreen(),
    ];
    return Scaffold(
      body: pages[index],
      bottomNavigationBar: DecoratedBox(
        decoration: const BoxDecoration(
          color: Colors.white,
          border: Border(top: BorderSide(color: Color(0x1A0F766E))),
          boxShadow: [BoxShadow(color: Color(0x1A0B3F3C), blurRadius: 18, offset: Offset(0, -6))],
        ),
        child: NavigationBar(
          selectedIndex: index,
          onDestinationSelected: (value) => setState(() => index = value),
          destinations: const [
            NavigationDestination(icon: Icon(Icons.home_outlined), selectedIcon: Icon(Icons.home), label: 'Home'),
            NavigationDestination(icon: Icon(Icons.storefront_outlined), selectedIcon: Icon(Icons.storefront), label: 'Shops'),
            NavigationDestination(icon: Icon(Icons.qr_code_2), label: 'QR'),
            NavigationDestination(icon: Icon(Icons.loyalty_outlined), selectedIcon: Icon(Icons.loyalty), label: 'Cards'),
            NavigationDestination(icon: Icon(Icons.card_giftcard_outlined), selectedIcon: Icon(Icons.card_giftcard), label: 'Rewards'),
            NavigationDestination(icon: Icon(Icons.person_outline), selectedIcon: Icon(Icons.person), label: 'Profile'),
          ],
        ),
      ),
    );
  }
}
