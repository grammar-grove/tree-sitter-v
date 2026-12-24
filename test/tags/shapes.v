module shapes
//     ^^^^^^ definition.module

struct Point {
//     ^^^^^ definition.class
	x int
}

fn Point.new() Point {
//       ^^^ definition.method
	return Point{}
}

fn (p Point) width() int {
//           ^^^^^ definition.method
	return p.x
}

fn area() int {
// ^^^^ definition.function
	return width()
//        ^^^^^ reference.call
}
