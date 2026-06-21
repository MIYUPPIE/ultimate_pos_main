import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/receipt.dart';
import '../services/receipt_service.dart';

/// Provider for receipt printing management
class ReceiptProvider extends ChangeNotifier {
  SaleWithReceipt? _currentReceipt;
  bool _isPrinting = false;
  String? _lastPrintedReceiptNumber;
  int _todayPrintCount = 0;
  List<Receipt> _printHistory = [];
  String? _printError;

  // Getters
  SaleWithReceipt? get currentReceipt => _currentReceipt;
  bool get isPrinting => _isPrinting;
  String? get lastPrintedReceiptNumber => _lastPrintedReceiptNumber;
  int get todayPrintCount => _todayPrintCount;
  List<Receipt> get printHistory => _printHistory;
  String? get printError => _printError;

  /// Load receipt data for sale
  Future<bool> loadReceiptData(String saleNumber) async {
    _printError = null;
    notifyListeners();

    try {
      final result = await ReceiptService.getReceiptData(saleNumber);

      if (result['success']) {
        _currentReceipt = result['sale'];
        _printError = null;
        notifyListeners();
        return true;
      } else {
        _printError = result['message'] ?? 'Failed to load receipt data';
        notifyListeners();
        return false;
      }
    } catch (e) {
      _printError = 'Error loading receipt: $e';
      notifyListeners();
      return false;
    }
  }

  /// Print receipt
  Future<bool> printReceipt(String saleNumber, {String? printerName}) async {
    _isPrinting = true;
    _printError = null;
    notifyListeners();

    try {
      final result = await ReceiptService.printReceipt(
        saleNumber,
        printerName: printerName,
      );

      _isPrinting = false;

      if (result['success']) {
        _lastPrintedReceiptNumber = result['receipt_number'];
        _todayPrintCount++;
        _printError = null;
        notifyListeners();
        return true;
      } else {
        _printError = result['message'] ?? 'Failed to print receipt';
        notifyListeners();
        return false;
      }
    } catch (e) {
      _isPrinting = false;
      _printError = 'Error printing receipt: $e';
      notifyListeners();
      return false;
    }
  }

  /// Reprint receipt
  Future<bool> reprintReceipt(String receiptNumber, {String? printerName}) async {
    _isPrinting = true;
    _printError = null;
    notifyListeners();

    try {
      final result = await ReceiptService.reprintReceipt(
        receiptNumber,
        printerName: printerName,
      );

      _isPrinting = false;

      if (result['success']) {
        _todayPrintCount++;
        _printError = null;
        notifyListeners();
        return true;
      } else {
        _printError = result['message'] ?? 'Failed to reprint receipt';
        notifyListeners();
        return false;
      }
    } catch (e) {
      _isPrinting = false;
      _printError = 'Error reprinting receipt: $e';
      notifyListeners();
      return false;
    }
  }

  /// Load print history
  Future<void> loadPrintHistory() async {
    try {
      _printHistory = await ReceiptService.getPrintHistory();
      notifyListeners();
    } catch (e) {
      _printError = 'Error loading print history: $e';
      notifyListeners();
    }
  }

  /// Get formatted receipt text
  String getFormattedReceipt() {
    if (_currentReceipt == null) {
      return 'No receipt loaded';
    }
    return ReceiptService.formatReceiptForPrint(_currentReceipt!);
  }

  /// Clear current receipt
  void clearReceipt() {
    _currentReceipt = null;
    _printError = null;
    notifyListeners();
  }

  /// Reset print error
  void clearError() {
    _printError = null;
    notifyListeners();
  }
}
