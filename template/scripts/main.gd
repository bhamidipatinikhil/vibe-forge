extends Control
## Wires the scene to the counter; logic lives in counter.gd so it is testable headless.

var _counter := Counter.new()

@onready var _label: Label = $Center/Label
@onready var _button: Button = $Center/Increment


func _ready() -> void:
	_button.pressed.connect(_on_increment_pressed)
	_refresh()


func _on_increment_pressed() -> void:
	_counter.increment()
	_refresh()


func _refresh() -> void:
	_label.text = "Count: %d" % _counter.value
