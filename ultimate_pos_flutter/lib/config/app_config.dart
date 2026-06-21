import 'package:flutter/material.dart';

/// App configuration constants
class AppConfig {
  // App Information
  static const String appName = 'Ultimate POS';
  static const String appVersion = '1.0.0';
  static const String appBuildNumber = '1';

  // API Configuration
  // Using localhost with adb reverse port forwarding
  // Run: adb reverse tcp:8000 tcp:8000
  static const String baseUrl = 'http://localhost:8000'; // For Android Emulator with port forwarding
  // static const String baseUrl = 'http://10.0.2.2:8000'; // Alternative for emulator
  // static const String baseUrl = 'http://172.20.10.4:8000'; // For physical device
  // static const String baseUrl = 'https://pos.tomorrow.co.ke'; // For production
  
  static const String apiVersion = 'api';
  static const String apiBaseUrl = '$baseUrl/$apiVersion';
  
  static const Duration apiTimeout = Duration(seconds: 30);
  static const Duration apiRetryDelay = Duration(seconds: 2);
  static const int maxRetries = 3;

  // Barcode Scanner Configuration
  static const Duration barcodeScanTimeout = Duration(seconds: 10);
  static const List<String> supportedBarcodeFormats = [
    'EAN13',
    'EAN8',
    'CODE128',
    'CODE39',
    'QR_CODE',
    'UPC_A',
    'UPC_E',
  ];

  // Cart Configuration
  static const int maxCartItems = 999;
  static const int minCartItems = 1;
  static const Duration cartPersistenceTimeout = Duration(hours: 24);

  // Payment Configuration
  static const List<String> supportedPaymentMethods = [
    'CASH',
    'CARD',
    'MOBILE_MONEY',
    'CHECK',
    'BANK_TRANSFER',
  ];

  // TAX Configuration
  static const double taxRate = 0.075; // 7.5% VAT
  static const double discountLimit = 0.5; // Max 50% discount

  // UI Configuration
  static const BorderRadius defaultBorderRadius = BorderRadius.all(Radius.circular(12));
  static const EdgeInsets defaultPadding = EdgeInsets.all(16);
  static const Duration animationDuration = Duration(milliseconds: 300);

  // Storage Configuration
  static const String storageKeyToken = 'auth_token';
  static const String storageKeyRefreshToken = 'refresh_token';
  static const String storageKeyUserId = 'user_id';
  static const String storageKeyUserEmail = 'user_email';
  static const String storageKeyCart = 'cart_items';
  static const String storageKeyLastLogin = 'last_login';
}
