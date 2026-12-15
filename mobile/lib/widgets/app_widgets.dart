import 'package:flutter/material.dart';
import '../theme/app_theme.dart';

BoxDecoration heroPanel({BorderRadius? radius}) {
  return BoxDecoration(
    gradient: const LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [Color(0xFF14756E), Color(0xFF0B3F3C), Color(0xFF062826)]),
    borderRadius: radius ?? BorderRadius.circular(24),
    boxShadow: const [
      BoxShadow(color: Color(0x33062826), blurRadius: 0, offset: Offset(0, 8)),
      BoxShadow(color: Color(0x330B3F3C), blurRadius: 24, offset: Offset(0, 16)),
    ],
  );
}

class SectionTitle extends StatelessWidget {
  const SectionTitle(this.text, {super.key});
  final String text;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 10, top: 4),
      child: Text(text, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: Color(0xFF10211F))),
    );
  }
}

class StatTile extends StatelessWidget {
  const StatTile({super.key, required this.label, required this.value, this.icon = Icons.stars_rounded});
  final String label;
  final String value;
  final IconData icon;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        gradient: const LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Colors.white, Color(0xFFF4FAF8)]),
        borderRadius: BorderRadius.circular(22),
        border: Border.all(color: const Color(0x1F0F766E)),
        boxShadow: const [
          BoxShadow(color: Color(0x140B3F3C), blurRadius: 0, offset: Offset(0, 6)),
          BoxShadow(color: Color(0x240B3F3C), blurRadius: 22, offset: Offset(0, 14)),
        ],
      ),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Container(
          width: 36,
          height: 36,
          decoration: BoxDecoration(
            gradient: const LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0xFFE6FFFB), Color(0xFF99F6E4)]),
            borderRadius: BorderRadius.circular(12),
            boxShadow: const [BoxShadow(color: Color(0x330F766E), blurRadius: 8, offset: Offset(0, 4))],
          ),
          child: Icon(icon, size: 18, color: AppTheme.teal),
        ),
        const SizedBox(height: 12),
        Text(label, style: const TextStyle(fontSize: 12, color: Color(0xFF5B6D6A), fontWeight: FontWeight.w600)),
        const SizedBox(height: 4),
        Text(value, style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w800, color: Color(0xFF10211F))),
      ]),
    );
  }
}

class EmptyPanel extends StatelessWidget {
  const EmptyPanel({super.key, required this.title, required this.body, this.icon = Icons.inbox_outlined});
  final String title;
  final String body;
  final IconData icon;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 28),
      decoration: BoxDecoration(
        gradient: const LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Colors.white, Color(0xFFF4FAF8)]),
        borderRadius: BorderRadius.circular(22),
        border: Border.all(color: const Color(0x330F766E)),
        boxShadow: const [
          BoxShadow(color: Color(0x140B3F3C), blurRadius: 0, offset: Offset(0, 5)),
          BoxShadow(color: Color(0x1F0B3F3C), blurRadius: 20, offset: Offset(0, 12)),
        ],
      ),
      child: Column(children: [
        Icon(icon, color: AppTheme.teal, size: 28),
        const SizedBox(height: 10),
        Text(title, textAlign: TextAlign.center, style: const TextStyle(fontWeight: FontWeight.w700)),
        const SizedBox(height: 4),
        Text(body, textAlign: TextAlign.center, style: const TextStyle(color: Color(0xFF5B6D6A), height: 1.4)),
      ]),
    );
  }
}

class StatusChip extends StatelessWidget {
  const StatusChip(this.label, {super.key, this.tone = 'teal'});
  final String label;
  final String tone;

  @override
  Widget build(BuildContext context) {
    final colors = switch (tone) {
      'amber' => (const Color(0xFFFFF7ED), const Color(0xFFB45309)),
      'rose' => (const Color(0xFFFFF1F2), const Color(0xFFBE123C)),
      _ => (const Color(0xFFECFDF5), AppTheme.teal),
    };
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(color: colors.$1, borderRadius: BorderRadius.circular(999)),
      child: Text(label, style: TextStyle(color: colors.$2, fontSize: 12, fontWeight: FontWeight.w700)),
    );
  }
}

class SurfaceCard extends StatelessWidget {
  const SurfaceCard({super.key, required this.child, this.onTap, this.padding = const EdgeInsets.all(16)});
  final Widget child;
  final VoidCallback? onTap;
  final EdgeInsets padding;

  @override
  Widget build(BuildContext context) {
    final card = Container(
      width: double.infinity,
      padding: padding,
      decoration: BoxDecoration(
        gradient: const LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Colors.white, Color(0xFFF7FBFA)]),
        borderRadius: BorderRadius.circular(22),
        border: Border.all(color: const Color(0x1F0F766E)),
        boxShadow: const [
          BoxShadow(color: Color(0x140B3F3C), blurRadius: 0, offset: Offset(0, 6)),
          BoxShadow(color: Color(0x220B3F3C), blurRadius: 22, offset: Offset(0, 14)),
        ],
      ),
      child: child,
    );
    if (onTap == null) return card;
    return Material(
      color: Colors.transparent,
      child: InkWell(borderRadius: BorderRadius.circular(20), onTap: onTap, child: card),
    );
  }
}

class StampRow extends StatelessWidget {
  const StampRow({super.key, required this.current, required this.required});
  final int current;
  final int required;

  @override
  Widget build(BuildContext context) {
    final slots = required.clamp(0, 12);
    return Wrap(
      spacing: 8,
      runSpacing: 8,
      children: List.generate(slots, (slot) {
        final done = slot < current;
        return Container(
          width: 30,
          height: 30,
          decoration: BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topCenter,
              end: Alignment.bottomCenter,
              colors: done ? const [Color(0xFF14B8A6), Color(0xFF0F766E)] : const [Colors.white, Color(0xFFE6EEEC)],
            ),
            shape: BoxShape.circle,
            boxShadow: [
              BoxShadow(color: done ? const Color(0x440B3F3C) : const Color(0x140F172A), blurRadius: 0, offset: const Offset(0, 3)),
            ],
          ),
          child: Icon(done ? Icons.check_rounded : Icons.circle_outlined, size: 14, color: done ? Colors.white : const Color(0xFF94A3B8)),
        );
      }),
    );
  }
}
