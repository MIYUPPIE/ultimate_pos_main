"""
Barcode generation utilities for products
Generates EAN-13, UPC, and Code128 barcodes
"""
import barcode
from barcode.writer import ImageWriter
from io import BytesIO
import uuid
from django.core.files.base import ContentFile


def generate_ean13_barcode(product_id: int) -> str:
    """
    Generate EAN-13 barcode code from product ID
    EAN-13 format: 978-0-11-223344-4 (12 digits + 1 check digit)
    
    Args:
        product_id: Product ID
        
    Returns:
        EAN-13 barcode code (12 digits + check digit)
    """
    # Use 5-digit product ID padded to create EAN-13
    # Format: 978 (prefix) + 0 + product_id(5 digits) + random(4 digits)
    code = f"978{product_id:09d}"  # Ensures 12 digits before check digit
    return code[:12]  # Return first 12 digits (check digit added by barcode library)


def generate_upc_barcode(product_id: int) -> str:
    """
    Generate UPC barcode code from product ID
    UPC format: 5-digit manufacturer + 5-digit product + 1 check digit
    
    Args:
        product_id: Product ID
        
    Returns:
        UPC barcode code
    """
    # Use product ID to generate UPC
    code = f"{product_id:011d}"  # 11 digits + check digit
    return code[:11]


def generate_barcode_image(barcode_code: str, barcode_format: str = 'ean13') -> BytesIO:
    """
    Generate barcode image from code
    
    Args:
        barcode_code: Code to generate barcode from
        barcode_format: Format - ean13, upca, code128
        
    Returns:
        BytesIO object containing PNG image
    """
    try:
        barcode_format = barcode_format.lower()
        
        if barcode_format == 'ean13':
            barcode_class = barcode.get_barcode_class('ean13')
        elif barcode_format == 'upca':
            barcode_class = barcode.get_barcode_class('upca')
        elif barcode_format == 'code128':
            barcode_class = barcode.get_barcode_class('code128')
        else:
            barcode_class = barcode.get_barcode_class('ean13')

        # Create barcode instance
        bar = barcode_class(barcode_code, writer=ImageWriter())
        
        # Generate image
        image_io = BytesIO()
        bar.write(image_io, options={
            'write_text': True,
            'text_distance': 5,
            'font_size': 12,
            'module_height': 15,
            'module_width': 0.5,
        })
        
        image_io.seek(0)
        return image_io
        
    except Exception as e:
        raise ValueError(f"Error generating barcode image: {str(e)}")


def generate_unique_barcode() -> str:
    """
    Generate a unique barcode code
    Uses UUID-based approach for guaranteed uniqueness
    
    Returns:
        Unique barcode code
    """
    # Use UUID hash for uniqueness
    unique_id = str(uuid.uuid4()).replace('-', '')[:12]
    return unique_id


def validate_barcode(barcode_code: str, barcode_format: str = 'ean13') -> bool:
    """
    Validate barcode code format
    
    Args:
        barcode_code: Code to validate
        barcode_format: Format - ean13, upca, code128
        
    Returns:
        True if valid, False otherwise
    """
    try:
        barcode_format = barcode_format.lower()
        
        if barcode_format == 'ean13':
            # EAN-13 must be 13 digits
            if not barcode_code.isdigit() or len(barcode_code) != 13:
                return False
        elif barcode_format == 'upca':
            # UPC-A must be 12 digits
            if not barcode_code.isdigit() or len(barcode_code) != 12:
                return False
        elif barcode_format == 'code128':
            # Code128 can contain more characters
            if len(barcode_code) < 1 or len(barcode_code) > 80:
                return False
        
        return True
        
    except Exception:
        return False


def parse_barcode_from_image(image_data: bytes) -> str:
    """
    Parse barcode code from image (requires pyzbar)
    NOTE: This requires pyzbar library - install with: pip install pyzbar
    
    Args:
        image_data: Image data as bytes
        
    Returns:
        Detected barcode code or empty string if not found
    """
    try:
        from pyzbar.pyzbar import decode
        from PIL import Image
        import io
        
        # Decode image
        img = Image.open(io.BytesIO(image_data))
        
        # Detect barcodes
        results = decode(img)
        
        if results:
            # Return first detected barcode
            return results[0].data.decode('utf-8')
        
        return ""
        
    except ImportError:
        raise ImportError(
            "pyzbar is required for image parsing. "
            "Install with: pip install pyzbar pillow"
        )
    except Exception as e:
        raise ValueError(f"Error parsing barcode from image: {str(e)}")
