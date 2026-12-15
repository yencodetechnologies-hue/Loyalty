import 'package:shared_preferences/shared_preferences.dart';

class SessionStore {
  static const _access = 'accessToken';
  static const _refresh = 'refreshToken';
  static const _name = 'userName';

  Future<void> save({required String accessToken, required String refreshToken, String? name}) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_access, accessToken);
    await prefs.setString(_refresh, refreshToken);
    if (name != null) await prefs.setString(_name, name);
  }

  Future<String?> accessToken() async => (await SharedPreferences.getInstance()).getString(_access);
  Future<String?> refreshToken() async => (await SharedPreferences.getInstance()).getString(_refresh);
  Future<String?> name() async => (await SharedPreferences.getInstance()).getString(_name);

  Future<void> clear() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_access);
    await prefs.remove(_refresh);
    await prefs.remove(_name);
  }
}
