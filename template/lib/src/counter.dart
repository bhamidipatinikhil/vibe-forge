/// A tiny, testable counter: the example logic of this template.
class Counter {
  /// Creates a counter starting at [value].
  Counter([this.value = 0]);

  /// The current count.
  int value;

  /// Adds one and returns the new value.
  int increment() => ++value;

  /// Subtracts one and returns the new value.
  int decrement() => --value;

  /// Resets the count to zero.
  void reset() => value = 0;
}
