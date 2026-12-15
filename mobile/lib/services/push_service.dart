import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'api_client.dart';

class PushService {
  static Future<void> register(ApiClient api) async {
    try {
      await Firebase.initializeApp();
      final messaging = FirebaseMessaging.instance;
      await messaging.requestPermission();
      // ignore: deprecated_member_use
      final token = await messaging.getToken();
      if (token != null) {
        await api.dio.post('/customer/device-token', data: {'token': token});
      }
    } catch (_) {
      // Firebase options are optional. In-app notifications still load from the API.
    }
  }
}
