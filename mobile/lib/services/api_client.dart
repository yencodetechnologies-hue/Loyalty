import 'package:dio/dio.dart';
import '../config/app_config.dart';
import 'session_store.dart';

class ApiClient {
  ApiClient(this.store) {
    dio = Dio(BaseOptions(baseUrl: '${AppConfig.apiBaseUrl}/api', connectTimeout: const Duration(seconds: 15)));
    dio.interceptors.add(InterceptorsWrapper(
      onRequest: (options, handler) async {
        final token = await store.accessToken();
        if (token != null) options.headers['Authorization'] = 'Bearer $token';
        handler.next(options);
      },
      onError: (error, handler) async {
        if (error.response?.statusCode == 401 && error.requestOptions.extra['retried'] != true) {
          final refresh = await store.refreshToken();
          if (refresh != null) {
            try {
              final response = await Dio(BaseOptions(baseUrl: '${AppConfig.apiBaseUrl}/api')).post('/auth/refresh-token', data: {'refreshToken': refresh});
              final data = response.data['data'];
              await store.save(accessToken: data['accessToken'], refreshToken: data['refreshToken']);
              final request = error.requestOptions;
              request.extra['retried'] = true;
              request.headers['Authorization'] = 'Bearer ${data['accessToken']}';
              final retry = await dio.fetch(request);
              return handler.resolve(retry);
            } catch (_) {
              await store.clear();
            }
          }
        }
        handler.next(error);
      },
    ));
  }

  final SessionStore store;
  late final Dio dio;

  String message(Object error) {
    if (error is DioException) {
      final data = error.response?.data;
      if (data is Map && data['error'] is Map) return data['error']['message']?.toString() ?? 'Request failed';
      return error.message ?? 'Request failed';
    }
    return error.toString();
  }
}
