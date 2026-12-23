extends SceneTree
## Minimal headless test runner: `godot --headless -s test/run_tests.gd`.
## Exits 1 on failure. shortcut: no fixtures/mocks, add GdUnit4 when a test needs them.

var _failures := 0


func _initialize() -> void:
	var counter := Counter.new()
	counter.increment()
	counter.increment()
	_check(counter.value == 2, "increment twice")
	counter.decrement()
	_check(counter.value == 1, "decrement")
	counter.reset()
	_check(counter.value == 0, "reset")
	if _failures > 0:
		push_error("%d test(s) failed" % _failures)
		quit(1)
	else:
		print("all tests passed")
		quit(0)


func _check(condition: bool, name: String) -> void:
	if condition:
		print("ok - %s" % name)
	else:
		_failures += 1
		push_error("not ok - %s" % name)
