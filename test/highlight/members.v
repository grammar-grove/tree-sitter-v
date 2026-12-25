struct Foo {
module:
// <- keyword
	x int
}

fn (Foo) bar() {
//       ^ method
	volatile y := 0
//  ^ keyword
}
