import 'package:flutter/material.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import 'package:permission_handler/permission_handler.dart';
import '../config/theme.dart';
import 'barcode_service.dart';

/// Barcode scanner widget with camera feed
class BarcodeScannerWidget extends StatefulWidget {
  final Function(String barcode) onBarcodeScanned;
  final Function(String error) onError;
  final bool autoFocus;
  final bool useFlash;

  const BarcodeScannerWidget({
    Key? key,
    required this.onBarcodeScanned,
    required this.onError,
    this.autoFocus = true,
    this.useFlash = false,
  }) : super(key: key);

  @override
  State<BarcodeScannerWidget> createState() => _BarcodeScannerWidgetState();
}

class _BarcodeScannerWidgetState extends State<BarcodeScannerWidget> {
  late MobileScannerController controller;
  bool _hasPermission = false;
  bool _flashOn = false;
  String _lastScannedBarcode = '';
  DateTime? _lastScanTime;

  @override
  void initState() {
    super.initState();
    _initializeScanner();
    _flashOn = widget.useFlash;
  }

  Future<void> _initializeScanner() async {
    final status = await Permission.camera.request();
    
    setState(() {
      _hasPermission = status.isGranted;
    });

    if (!_hasPermission) {
      widget.onError('Camera permission denied');
      return;
    }

    controller = MobileScannerController(
      autoStart: true,
      facing: CameraFacing.back,
      useNewCameraSelector: true,
      formats: [
        BarcodeFormat.ean13,
        BarcodeFormat.ean8,
        BarcodeFormat.code128,
        BarcodeFormat.code39,
        BarcodeFormat.qrCode,
        BarcodeFormat.upcA,
        BarcodeFormat.upcE,
      ],
    );

    setState(() {});
  }

  Future<void> _toggleFlash() async {
    if (!mounted) return;
    
    try {
      await controller.toggleTorch();
      setState(() {
        _flashOn = !_flashOn;
      });
    } catch (e) {
      widget.onError('Failed to toggle flash: $e');
    }
  }

  void _handleBarcodeDetected(BarcodeCapture capture) {
    // Prevent duplicate scans within 1 second
    final now = DateTime.now();
    if (_lastScanTime != null && 
        now.difference(_lastScanTime!).inMilliseconds < 1000) {
      return;
    }

    final List<Barcode> barcodes = capture.barcodes;
    for (final barcode in barcodes) {
      final rawValue = barcode.rawValue ?? '';
      
      if (rawValue.isNotEmpty && rawValue != _lastScannedBarcode) {
        _lastScannedBarcode = rawValue;
        _lastScanTime = now;

        // Validate and format barcode
        if (BarcodeService.checkBarcode(rawValue)) {
          final formatted = BarcodeService.formatBarcode(rawValue);
          widget.onBarcodeScanned(formatted);
        } else {
          widget.onError('Invalid barcode format: $rawValue');
        }
      }
    }
  }

  @override
  void dispose() {
    controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (!_hasPermission) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(
              Icons.camera_alt_outlined,
              size: 64,
              color: AppTheme.primaryColor.withOpacity(0.5),
            ),
            const SizedBox(height: 16),
            Text(
              'Camera Permission Denied',
              style: Theme.of(context).textTheme.titleLarge,
            ),
            const SizedBox(height: 8),
            Text(
              'Please grant camera permission to scan barcodes',
              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    color: AppTheme.textLightColor,
                  ),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 24),
            ElevatedButton(
              onPressed: () => openAppSettings(),
              child: const Text('Open Settings'),
            ),
          ],
        ),
      );
    }

    return Stack(
      children: [
        // Camera feed
        MobileScanner(
          controller: controller,
          onDetect: _handleBarcodeDetected,
          errorBuilder: (context, error, child) {
            return Center(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(
                    Icons.error_outline,
                    size: 48,
                    color: AppTheme.errorColor,
                  ),
                  const SizedBox(height: 16),
                  Text(
                    'Scanner Error',
                    style: Theme.of(context).textTheme.titleLarge,
                  ),
                  const SizedBox(height: 8),
                  Text(
                    error.toString(),
                    style: Theme.of(context).textTheme.bodySmall,
                    textAlign: TextAlign.center,
                  ),
                ],
              ),
            );
          },
        ),

        // Scan frame overlay
        Positioned(
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          child: CustomPaint(
            painter: ScanFramePainter(),
          ),
        ),

        // Controls overlay
        Positioned(
          bottom: 0,
          left: 0,
          right: 0,
          child: Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: Colors.black.withOpacity(0.6),
              borderRadius: const BorderRadius.only(
                topLeft: Radius.circular(16),
                topRight: Radius.circular(16),
              ),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceEvenly,
              children: [
                // Flash button
                FloatingActionButton.extended(
                  onPressed: _toggleFlash,
                  icon: Icon(_flashOn ? Icons.flash_on : Icons.flash_off),
                  label: Text(_flashOn ? 'Flash On' : 'Flash Off'),
                  backgroundColor: _flashOn
                      ? AppTheme.primaryColor
                      : AppTheme.primaryColor.withOpacity(0.5),
                ),

                // Camera switch button
                FloatingActionButton.extended(
                  onPressed: () async {
                    await controller.switchCamera();
                  },
                  icon: const Icon(Icons.flip_camera_ios),
                  label: const Text('Switch'),
                  backgroundColor: AppTheme.primaryColor.withOpacity(0.7),
                ),

                // Pause/Resume button
                FloatingActionButton.extended(
                  onPressed: () async {
                    if (controller.autoStart) {
                      await controller.stop();
                    } else {
                      await controller.start();
                    }
                    setState(() {});
                  },
                  icon: Icon(controller.autoStart ? Icons.pause : Icons.play_arrow),
                  label: Text(controller.autoStart ? 'Pause' : 'Resume'),
                  backgroundColor: AppTheme.primaryColor.withOpacity(0.7),
                ),
              ],
            ),
          ),
        ),

        // Top info bar
        Positioned(
          top: 0,
          left: 0,
          right: 0,
          child: Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: Colors.black.withOpacity(0.6),
              borderRadius: const BorderRadius.only(
                bottomLeft: Radius.circular(16),
                bottomRight: Radius.circular(16),
              ),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Scan Barcode',
                  style: Theme.of(context).textTheme.titleLarge?.copyWith(
                        color: Colors.white,
                      ),
                ),
                const SizedBox(height: 4),
                Text(
                  'Point camera at barcode',
                  style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        color: Colors.white70,
                      ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

/// Custom painter for scan frame overlay
class ScanFramePainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    const frameSize = 250.0;
    const cornerLength = 30.0;
    const lineWidth = 4.0;
    const frameColor = Colors.green;

    final paint = Paint()
      ..color = frameColor
      ..strokeWidth = lineWidth
      ..style = PaintingStyle.stroke;

    final center = Offset(size.width / 2, size.height / 2);
    final frameRect = Rect.fromCenter(
      center: center,
      width: frameSize,
      height: frameSize,
    );

    // Draw corners
    // Top-left corner
    canvas.drawLine(
      frameRect.topLeft,
      Offset(frameRect.topLeft.dx + cornerLength, frameRect.topLeft.dy),
      paint,
    );
    canvas.drawLine(
      frameRect.topLeft,
      Offset(frameRect.topLeft.dx, frameRect.topLeft.dy + cornerLength),
      paint,
    );

    // Top-right corner
    canvas.drawLine(
      frameRect.topRight,
      Offset(frameRect.topRight.dx - cornerLength, frameRect.topRight.dy),
      paint,
    );
    canvas.drawLine(
      frameRect.topRight,
      Offset(frameRect.topRight.dx, frameRect.topRight.dy + cornerLength),
      paint,
    );

    // Bottom-left corner
    canvas.drawLine(
      frameRect.bottomLeft,
      Offset(frameRect.bottomLeft.dx + cornerLength, frameRect.bottomLeft.dy),
      paint,
    );
    canvas.drawLine(
      frameRect.bottomLeft,
      Offset(frameRect.bottomLeft.dx, frameRect.bottomLeft.dy - cornerLength),
      paint,
    );

    // Bottom-right corner
    canvas.drawLine(
      frameRect.bottomRight,
      Offset(frameRect.bottomRight.dx - cornerLength, frameRect.bottomRight.dy),
      paint,
    );
    canvas.drawLine(
      frameRect.bottomRight,
      Offset(frameRect.bottomRight.dx, frameRect.bottomRight.dy - cornerLength),
      paint,
    );

    // Draw scanning line animation
    final animatedPaint = Paint()
      ..color = frameColor.withOpacity(0.6)
      ..strokeWidth = 2.0;

    final lineY = frameRect.center.dy - (frameSize / 2) + 50;
    canvas.drawLine(
      Offset(frameRect.left + 10, lineY),
      Offset(frameRect.right - 10, lineY),
      animatedPaint,
    );

    // Draw dark overlay outside frame
    final overlayPaint = Paint()
      ..color = Colors.black.withOpacity(0.3)
      ..style = PaintingStyle.fill;

    // Top overlay
    canvas.drawRect(
      Rect.fromLTRB(0, 0, size.width, frameRect.top),
      overlayPaint,
    );

    // Bottom overlay
    canvas.drawRect(
      Rect.fromLTRB(0, frameRect.bottom, size.width, size.height),
      overlayPaint,
    );

    // Left overlay
    canvas.drawRect(
      Rect.fromLTRB(0, frameRect.top, frameRect.left, frameRect.bottom),
      overlayPaint,
    );

    // Right overlay
    canvas.drawRect(
      Rect.fromLTRB(frameRect.right, frameRect.top, size.width, frameRect.bottom),
      overlayPaint,
    );
  }

  @override
  bool shouldRepaint(CustomPainter oldDelegate) => false;
}
