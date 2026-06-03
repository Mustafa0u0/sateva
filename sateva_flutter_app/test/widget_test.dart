import 'package:flutter_test/flutter_test.dart';
import 'package:sateva_flutter_app/main.dart';

void main() {
  testWidgets('renders Sateva Mobile shell', (tester) async {
    await tester.pumpWidget(const SatevaApp());
    await tester.pump();

    expect(find.text('Sateva Mobile'), findsWidgets);
  });
}
