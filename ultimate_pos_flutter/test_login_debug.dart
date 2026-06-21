import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;

/// Debug script to test login connectivity
void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  
  print('=== Ultimate POS Login Debug ===\n');
  
  // Test configurations
  final configs = [
    {'name': 'Emulator', 'url': 'http://10.0.2.2:8000'},
    {'name': 'Localhost', 'url': 'http://127.0.0.1:8000'},
    {'name': 'Local Network', 'url': 'http://192.168.1.100:8000'},
  ];
  
  for (var config in configs) {
    print('\n--- Testing ${config['name']}: ${config['url']} ---');
    await testConnection(config['url'] as String);
  }
  
  print('\n=== Debug Complete ===');
}

Future<void> testConnection(String baseUrl) async {
  try {
    // Test 1: Check if server is reachable
    print('1. Testing server connectivity...');
    final pingResponse = await http.get(
      Uri.parse('$baseUrl/api/products/'),
    ).timeout(Duration(seconds: 5));
    
    if (pingResponse.statusCode == 200 || pingResponse.statusCode == 401) {
      print('   ✅ Server is reachable');
    } else {
      print('   ❌ Server responded with: ${pingResponse.statusCode}');
      return;
    }
    
    // Test 2: Check login endpoint
    print('2. Testing login endpoint...');
    final loginResponse = await http.post(
      Uri.parse('$baseUrl/api/auth/token/'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({
        'username': 'admin',
        'password': 'admin123',
      }),
    ).timeout(Duration(seconds: 5));
    
    if (loginResponse.statusCode == 200) {
      final data = jsonDecode(loginResponse.body);
      if (data.containsKey('access') && data.containsKey('refresh')) {
        print('   ✅ Login successful!');
        print('   Access Token: ${data['access'].substring(0, 20)}...');
        
        // Test 3: Check profile endpoint with token
        print('3. Testing profile endpoint...');
        final profileResponse = await http.get(
          Uri.parse('$baseUrl/api/auth/profile/'),
          headers: {
            'Authorization': 'Bearer ${data['access']}',
            'Content-Type': 'application/json',
          },
        ).timeout(Duration(seconds: 5));
        
        if (profileResponse.statusCode == 200) {
          final profile = jsonDecode(profileResponse.body);
          print('   ✅ Profile fetched!');
          print('   User: ${profile['username']} (${profile['role']})');
          print('\n   🎉 ALL TESTS PASSED for $baseUrl!');
        } else {
          print('   ❌ Profile fetch failed: ${profileResponse.statusCode}');
          print('   Response: ${profileResponse.body}');
        }
      } else {
        print('   ❌ Login response missing tokens');
        print('   Response: ${loginResponse.body}');
      }
    } else {
      print('   ❌ Login failed: ${loginResponse.statusCode}');
      print('   Response: ${loginResponse.body}');
    }
    
  } catch (e) {
    print('   ❌ Connection failed: $e');
  }
}
