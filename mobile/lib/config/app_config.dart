class AppConfig {
  static const String appName = String.fromEnvironment('APP_NAME', defaultValue: 'Loyalty Rewards');
  static const String apiBaseUrl = String.fromEnvironment('API_BASE_URL', defaultValue: 'http://localhost:4000');
}
