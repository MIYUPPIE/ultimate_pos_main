# Generated migration for Nigerian localization

from django.db import migrations


def update_to_nigerian_defaults(apps, schema_editor):
    """Update existing data to Nigerian defaults"""
    
    # Update Company currency to Naira
    Company = apps.get_model('company', 'Company')
    for company in Company.objects.all():
        if company.currency_symbol == 'Kes' or company.currency_symbol == '$':
            company.currency_symbol = '₦'
            company.save()
    
    # Update TaxGroup default to Nigeria VAT (7.5%)
    TaxGroup = apps.get_model('products', 'TaxGroup')
    # Create default Nigerian VAT tax group if it doesn't exist
    if not TaxGroup.objects.filter(name='Nigeria VAT').exists():
        TaxGroup.objects.create(
            name='Nigeria VAT',
            description='Value Added Tax - Nigeria (7.5%)',
            tax_rate=7.5,
            status='ACTIVE'
        )
    
    # Update Payment currency to NGN
    Payment = apps.get_model('payments', 'Payment')
    for payment in Payment.objects.all():
        if not payment.currency or payment.currency != 'NGN':
            payment.currency = 'NGN'
            payment.save()


def reverse_nigerian_defaults(apps, schema_editor):
    """Reverse migration (if needed)"""
    pass


class Migration(migrations.Migration):

    dependencies = [
        ('company', '0011_alter_branch_email'),
        ('products', '0014_taxgroup_status'),
        ('payments', '0005_payment_sale'),
    ]

    operations = [
        migrations.RunPython(update_to_nigerian_defaults, reverse_nigerian_defaults),
    ]
