import 'package:flutter/material.dart';

import 'src/counter.dart';

void main() => runApp(const CounterApp());

/// The template's example application.
class CounterApp extends StatefulWidget {
  /// Creates the app.
  const CounterApp({super.key});

  @override
  State<CounterApp> createState() => _CounterAppState();
}

class _CounterAppState extends State<CounterApp> {
  final Counter _counter = Counter();

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: '{{ project_name }}',
      home: Scaffold(
        appBar: AppBar(title: const Text('{{ project_name }}')),
        body: Center(
          child: Text('Count: ${_counter.value}', key: const Key('count')),
        ),
        floatingActionButton: FloatingActionButton(
          onPressed: () => setState(() => _counter.increment()),
          child: const Icon(Icons.add),
        ),
      ),
    );
  }
}
