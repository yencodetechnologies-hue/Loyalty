import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../services/api_client.dart';
import '../services/session_store.dart';

final sessionStoreProvider = Provider((ref) => SessionStore());
final apiClientProvider = Provider((ref) => ApiClient(ref.read(sessionStoreProvider)));

class AuthState {
  const AuthState({this.loggedIn = false, this.name});
  final bool loggedIn;
  final String? name;
}

class AuthController extends Notifier<AuthState> {
  @override
  AuthState build() {
    Future.microtask(restore);
    return const AuthState();
  }

  Future<void> restore() async {
    final store = ref.read(sessionStoreProvider);
    final token = await store.accessToken();
    state = AuthState(loggedIn: token != null, name: await store.name());
  }

  Future<void> setSession(Map data) async {
    final store = ref.read(sessionStoreProvider);
    await store.save(
      accessToken: data['accessToken'] as String,
      refreshToken: data['refreshToken'] as String,
      name: data['user']?['name'] as String?,
    );
    state = AuthState(loggedIn: true, name: data['user']?['name'] as String?);
  }

  Future<void> logout() async {
    final api = ref.read(apiClientProvider);
    try {
      await api.dio.post('/auth/logout', data: {'refreshToken': await ref.read(sessionStoreProvider).refreshToken()});
    } catch (_) {}
    await ref.read(sessionStoreProvider).clear();
    state = const AuthState();
  }
}

final authProvider = NotifierProvider<AuthController, AuthState>(AuthController.new);
