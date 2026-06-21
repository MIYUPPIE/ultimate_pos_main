"""
Data migration to populate sale_number, branch, and cashier for existing sales
"""
from django.core.management.base import BaseCommand
from django.db import transaction
from django.db.models import Q
from sales.models import Sale
from company.models import Branch
from authentication.models import CustomUser
from datetime import datetime


class Command(BaseCommand):
    help = 'Populate sale_number, branch, and cashier for existing sales'

    def handle(self, *args, **options):
        self.stdout.write('Starting data migration...')
        
        # Get default branch and user
        default_branch = Branch.objects.first()
        default_user = CustomUser.objects.filter(is_staff=True).first()
        
        if not default_branch:
            self.stdout.write(self.style.ERROR('No branch found. Please create a branch first.'))
            return
        
        if not default_user:
            self.stdout.write(self.style.ERROR('No user found. Please create a user first.'))
            return
        
        # Update sales with missing data
        sales_to_update = Sale.objects.filter(
            Q(sale_number__isnull=True) | 
            Q(branch__isnull=True) | 
            Q(cashier__isnull=True)
        )
        
        count = 0
        with transaction.atomic():
            for sale in sales_to_update:
                if not sale.sale_number:
                    # Generate sale number based on created_at
                    date_str = sale.created_at.strftime('%Y%m%d')
                    branch_id = str(default_branch.id).zfill(3)
                    sale.sale_number = f"{date_str}-BR{branch_id}-{str(sale.id).zfill(5)}"
                
                if not sale.branch:
                    sale.branch = default_branch
                
                if not sale.cashier:
                    sale.cashier = default_user
                
                sale.save()
                count += 1
        
        self.stdout.write(
            self.style.SUCCESS(f'Successfully updated {count} sales records')
        )
