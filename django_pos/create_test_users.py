"""
Script to display existing users and create test users for login
"""
from django.contrib.auth import get_user_model
from company.models import Company, Branch

User = get_user_model()

print("\n" + "="*60)
print("EXISTING USER ACCOUNTS")
print("="*60)

users = User.objects.all()
print(f"\nTotal users in database: {users.count()}\n")

if users.exists():
    for user in users:
        print(f"📧 Username: {user.username}")
        print(f"   Email: {user.email}")
        print(f"   Role: {user.role if hasattr(user, 'role') else 'Not set'}")
        print(f"   Staff: {user.is_staff}")
        print(f"   Superuser: {user.is_superuser}")
        print(f"   Active: {user.is_active}")
        print("-" * 40)
else:
    print("❌ No users found in database!\n")

# Create test users if none exist or if less than 3
if users.count() < 3:
    print("\n" + "="*60)
    print("CREATING TEST USER ACCOUNTS")
    print("="*60 + "\n")
    
    # Get or create a default company and branch
    company, _ = Company.objects.get_or_create(
        name="Default Company",
        defaults={
            'email': 'company@example.com',
            'phone': '1234567890',
            'address': '123 Main St',
        }
    )
    
    branch, _ = Branch.objects.get_or_create(
        name="Main Branch",
        company=company,
        defaults={
            'address': '123 Main St',
            'phone': '1234567890',
        }
    )
    
    test_users = [
        {
            'username': 'admin',
            'email': 'admin@pos.com',
            'password': 'admin123',
            'first_name': 'Admin',
            'last_name': 'User',
            'role': 'admin',
            'is_staff': True,
            'is_superuser': True,
        },
        {
            'username': 'cashier',
            'email': 'cashier@pos.com',
            'password': 'cashier123',
            'first_name': 'John',
            'last_name': 'Cashier',
            'role': 'cashier',
            'is_staff': True,
            'is_superuser': False,
        },
        {
            'username': 'manager',
            'email': 'manager@pos.com',
            'password': 'manager123',
            'first_name': 'Jane',
            'last_name': 'Manager',
            'role': 'branch_manager',
            'is_staff': True,
            'is_superuser': False,
        },
    ]
    
    for user_data in test_users:
        username = user_data['username']
        
        # Check if user already exists
        if User.objects.filter(username=username).exists():
            print(f"✅ User '{username}' already exists - skipping")
            continue
        
        password = user_data.pop('password')
        
        # Create user
        user = User.objects.create_user(**user_data)
        user.set_password(password)
        user.save()
        
        print(f"✅ Created user: {username}")

print("\n" + "="*60)
print("LOGIN CREDENTIALS FOR TESTING")
print("="*60 + "\n")

print("🔐 ADMIN ACCOUNT:")
print("   Username: admin")
print("   Password: admin123")
print("   Role: Administrator (Full Access)")
print()

print("🔐 CASHIER ACCOUNT:")
print("   Username: cashier")
print("   Password: cashier123")
print("   Role: Cashier (POS Access)")
print()

print("🔐 MANAGER ACCOUNT:")
print("   Username: manager")
print("   Password: manager123")
print("   Role: Branch Manager (Management Access)")
print()

print("="*60)
print("Use these credentials in your Flutter app!")
print("="*60 + "\n")

# Display API endpoints
print("📡 API ENDPOINTS:")
print("   Backend URL: http://0.0.0.0:8000")
print("   Login: POST /api/authentication/login/")
print("   Swagger: http://127.0.0.1:8000/api/swagger/")
print()
