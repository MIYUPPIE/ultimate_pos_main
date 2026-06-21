#!/bin/bash

# Ultimate POS - Quick Start Script
# This script sets up everything needed to run the app

echo "🚀 Ultimate POS - Quick Start"
echo "================================"
echo ""

# Check if Django is running
if pgrep -f "manage.py runserver" > /dev/null; then
    echo "✅ Django is already running"
else
    echo "⚠️  Django is not running"
    echo "Starting Django server..."
    cd /home/okhub/Documents/ultimate_pos-main/django_pos
    source venv/bin/activate
    nohup python manage.py runserver 0.0.0.0:8000 > /tmp/django_server.log 2>&1 &
    sleep 3
    if pgrep -f "manage.py runserver" > /dev/null; then
        echo "✅ Django started successfully"
    else
        echo "❌ Failed to start Django"
        exit 1
    fi
fi

echo ""

# Set up port forwarding
echo "Setting up port forwarding..."
adb reverse tcp:8000 tcp:8000
if [ $? -eq 0 ]; then
    echo "✅ Port forwarding configured: emulator:8000 -> host:8000"
else
    echo "❌ Failed to set up port forwarding"
    echo "   Make sure emulator is running and connected"
    exit 1
fi

echo ""

# Verify setup
echo "Verifying setup..."
echo ""

# Check Django
echo "1. Testing Django..."
DJANGO_TEST=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:8000/api/products/)
if [ "$DJANGO_TEST" = "200" ] || [ "$DJANGO_TEST" = "401" ]; then
    echo "   ✅ Django is accessible"
else
    echo "   ❌ Django is not responding"
fi

# Check port forwarding
echo "2. Checking port forwarding..."
adb reverse --list | grep "tcp:8000" > /dev/null
if [ $? -eq 0 ]; then
    echo "   ✅ Port forwarding is active"
else
    echo "   ❌ Port forwarding is not active"
fi

# Test login endpoint
echo "3. Testing login endpoint..."
LOGIN_TEST=$(curl -s -X POST http://localhost:8000/api/auth/token/ \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}' \
  | grep -o "access" | head -1)

if [ "$LOGIN_TEST" = "access" ]; then
    echo "   ✅ Login endpoint works"
else
    echo "   ⚠️  Login endpoint test failed (might be normal)"
fi

echo ""
echo "================================"
echo "🎉 Setup Complete!"
echo ""
echo "📱 Next Steps:"
echo "   1. In Flutter terminal, press: r (hot reload)"
echo "   2. Login with: admin / admin123"
echo "   3. Tap 'Sign In'"
echo ""
echo "📊 Monitor Django logs:"
echo "   tail -f /tmp/django_server.log"
echo ""
echo "🔧 Useful Commands:"
echo "   - Check port forwarding: adb reverse --list"
echo "   - Remove forwarding: adb reverse --remove tcp:8000"
echo "   - Stop Django: pkill -f 'manage.py runserver'"
echo ""
