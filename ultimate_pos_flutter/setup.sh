#!/bin/bash

# Ultimate POS Flutter - Project Setup Script
# This script helps you quickly set up the Flutter project

echo "🚀 Ultimate POS Flutter - Setup Script"
echo "========================================"
echo ""

# Check if Flutter is installed
if ! command -v flutter &> /dev/null; then
    echo "❌ Flutter is not installed!"
    echo "Please install Flutter from: https://flutter.dev/docs/get-started/install"
    exit 1
fi

echo "✅ Flutter is installed"
flutter --version

echo ""
echo "📱 Checking Flutter configuration..."
echo ""

# Run flutter doctor
flutter doctor

echo ""
echo "📦 Installing dependencies..."
flutter pub get

echo ""
echo "✅ Setup complete!"
echo ""
echo "📋 Next steps:"
echo "1. Update API endpoint in lib/config/api_endpoints.dart"
echo "2. Run: flutter run"
echo "3. Login with: demo@example.com / demo1234"
echo ""
echo "📚 Documentation:"
echo "- Quick Start: See QUICKSTART.md"
echo "- Full Guide: See README.md"
echo "- Setup Details: See SETUP_GUIDE.md"
echo ""
