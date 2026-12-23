class_name Counter
extends RefCounted
## A tiny counter with a testable API.

var value: int = 0


func increment() -> void:
	value += 1


func decrement() -> void:
	value -= 1


func reset() -> void:
	value = 0
