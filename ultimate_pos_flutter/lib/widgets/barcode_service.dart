/// Barcode validation and formatting service
class BarcodeService {
  /// Check if barcode is valid
  static bool checkBarcode(String barcode) {
    if (barcode.isEmpty) return false;
    
    // Check common barcode formats
    // EAN-13: 13 digits
    // EAN-8: 8 digits
    // UPC-A: 12 digits
    // Code 128: Variable length
    
    final cleanBarcode = barcode.replaceAll(RegExp(r'[^0-9]'), '');
    
    if (cleanBarcode.length >= 8 && cleanBarcode.length <= 13) {
      return true;
    }
    
    // Allow other formats (QR codes, etc.)
    if (barcode.length >= 4) {
      return true;
    }
    
    return false;
  }
  
  /// Format barcode for display
  static String formatBarcode(String barcode) {
    final cleanBarcode = barcode.replaceAll(RegExp(r'[^0-9]'), '');
    
    // Format based on length
    if (cleanBarcode.length == 13) {
      // EAN-13: X-XXXXXX-XXXXXX-X
      return '${cleanBarcode.substring(0, 1)}-${cleanBarcode.substring(1, 7)}-${cleanBarcode.substring(7, 13)}';
    } else if (cleanBarcode.length == 12) {
      // UPC-A: XXX-XXX-XXX-XXX
      return '${cleanBarcode.substring(0, 3)}-${cleanBarcode.substring(3, 6)}-${cleanBarcode.substring(6, 9)}-${cleanBarcode.substring(9, 12)}';
    } else if (cleanBarcode.length == 8) {
      // EAN-8: XXXX-XXXX
      return '${cleanBarcode.substring(0, 4)}-${cleanBarcode.substring(4, 8)}';
    }
    
    return barcode;
  }
  
  /// Validate EAN-13 checksum
  static bool validateEAN13(String barcode) {
    if (barcode.length != 13) return false;
    
    try {
      int sum = 0;
      for (int i = 0; i < 12; i++) {
        int digit = int.parse(barcode[i]);
        sum += (i % 2 == 0) ? digit : digit * 3;
      }
      
      int checksum = (10 - (sum % 10)) % 10;
      return checksum == int.parse(barcode[12]);
    } catch (e) {
      return false;
    }
  }
  
  /// Validate UPC-A checksum
  static bool validateUPCA(String barcode) {
    if (barcode.length != 12) return false;
    
    try {
      int sum = 0;
      for (int i = 0; i < 11; i++) {
        int digit = int.parse(barcode[i]);
        sum += (i % 2 == 0) ? digit * 3 : digit;
      }
      
      int checksum = (10 - (sum % 10)) % 10;
      return checksum == int.parse(barcode[11]);
    } catch (e) {
      return false;
    }
  }
  
  /// Get barcode type
  static String getBarcodeType(String barcode) {
    final cleanBarcode = barcode.replaceAll(RegExp(r'[^0-9]'), '');
    
    if (cleanBarcode.length == 13) return 'EAN-13';
    if (cleanBarcode.length == 12) return 'UPC-A';
    if (cleanBarcode.length == 8) return 'EAN-8';
    
    return 'Unknown';
  }
}
