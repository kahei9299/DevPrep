Pointers, references, and const correctness form the foundation of C++ programming. Every non-trivial C++ interview — from new-grad SWE to senior quant — tests whether the candidate understands indirection, ownership, and compile-time safety contracts. This lesson covers the mechanics, the pitfalls, and how to reason about them under interview pressure.

**Prerequisites:** Basic programming experience. Familiarity with variables, functions, and memory concepts.

## Pointers and Pointer Arithmetic

A **pointer** is a variable that holds a memory address. Given `int x = 42;`, the expression `&x` produces the address of `x`, and a pointer `int* p = &x;` stores that address.

```cpp
int x = 42;
int* p = &x;   // p holds the address of x
*p = 99;        // dereference: modify x through p
// x is now 99
```

**Pointer arithmetic** operates in units of the pointed-to type, not bytes. If `p` points to `arr[0]` and `arr` has type `int[]`, then `p + 1` points to `arr[1]` — an advance of `sizeof(int)` bytes (typically 4).

```cpp
int arr[] = {10, 20, 30, 40, 50};
int* p = arr;       // points to arr[0]
int* q = p + 3;     // points to arr[3], value 40
ptrdiff_t d = q - p; // 3 (elements, not bytes)
```

**Null pointers** represent "points to nothing." Use `nullptr` (C++11+), not `NULL` or `0`.

```cpp
int* p = nullptr;
if (p) { /* not entered */ }
// *p would be undefined behaviour
```

**`void*`** is a generic pointer that can hold any object pointer but cannot be dereferenced or used in arithmetic without casting. It is common in C APIs (`malloc` returns `void*`) but rare in modern C++.

<details>
<summary>Deep dive: Pointer validity and one-past-the-end</summary>

A pointer may point to: (1) an object, (2) one past the end of an array, or (3) null. Any other pointer value (dangling, wild, misaligned) makes even comparison or copying undefined behaviour in the strict reading of the standard, though most implementations tolerate it. The one-past-the-end pointer is valid for arithmetic and comparison but must not be dereferenced.

```cpp
int arr[5] = {};
int* end = arr + 5;  // one-past-the-end: valid pointer
// *end is UB, but (end - arr) == 5 is well-defined
```

</details>

## Arrays and Array Decay

A C-style array `int a[5]` allocates 5 contiguous integers. The array name `a` can implicitly convert to a pointer to its first element — this is **array-to-pointer decay**.

```cpp
int a[5] = {1, 2, 3, 4, 5};
int* p = a;        // decay: p == &a[0]
```

Decay loses size information. Inside a function that receives `int arr[]` or `int* arr`, there is no way to recover the original array length from the parameter alone.

```cpp
void print_size(int arr[]) {
    // sizeof(arr) == sizeof(int*), NOT sizeof(the array)
}
```

This is the most common `sizeof` pitfall in C/C++ interviews. `sizeof(a)` where `a` is an array returns the total byte size. `sizeof(p)` where `p` is a pointer returns the pointer size (8 bytes on 64-bit).

**Modern alternatives that preserve size:**

| Type | Size known at | Heap? | Bounds checking |
|------|--------------|-------|-----------------|
| `int a[N]` | Compile time (before decay) | No | No |
| `std::array<int, N>` | Compile time (always) | No | `.at()` checks |
| `std::vector<int>` | Runtime | Yes | `.at()` checks |
| `std::span<int>` (C++20) | Runtime (non-owning) | No | Implementation-defined |

<details>
<summary>Deep dive: Multidimensional arrays and decay</summary>

A 2D array `int m[3][4]` decays to `int (*)[4]` — a pointer to an array of 4 ints. This is not `int**`. The distinction matters for function signatures:

```cpp
void f(int (*m)[4], int rows);    // correct
// void f(int** m, int rows);     // wrong type for 2D array
```

`std::mdspan` (C++23) provides a modern multidimensional view without manual pointer arithmetic.

</details>

## References

A **reference** is an alias for an existing object. Once bound, a reference cannot be rebound to a different object.

### Lvalue references

```cpp
int x = 10;
int& r = x;    // r is an alias for x
r = 20;        // modifies x
// &r == &x (same address)
```

An lvalue reference must bind to an lvalue — a named object or expression that has a persistent address. `int& r = 42;` is a compile error because `42` is a prvalue (temporary).

### Const lvalue references

A `const` lvalue reference can bind to both lvalues and prvalues:

```cpp
const int& r = 42;  // binds to a temporary
// The temporary's lifetime is extended to r's scope
```

This lifetime extension is guaranteed by the standard ([class.temporary]/6). It is why `const T&` is the idiomatic parameter type for read-only access — it accepts lvalues, rvalues, and temporaries without copying.

### Rvalue references

An rvalue reference (`T&&`) binds only to rvalues (temporaries or the result of `std::move`):

```cpp
int&& r = 42;         // binds to a temporary
// int&& r2 = x;      // ERROR: x is an lvalue
int&& r3 = std::move(x); // OK: std::move casts x to an rvalue
```

Rvalue references enable move semantics (covered in the next lesson). The critical subtlety: **a named rvalue reference is itself an lvalue.** The variable `r` above has a name and an address, so expressions using `r` are lvalue expressions — even though `r`'s type is `int&&`.

### Dangling references

References can dangle just like pointers. The most common cause is returning a reference to a local variable:

```cpp
int& bad() {
    int x = 42;
    return x;  // WARNING: reference to local variable
}
// Using the returned reference is UB
```

GCC and Clang emit `-Wreturn-local-addr` for this pattern. References are not inherently safer than pointers — they simply cannot be null or reseated.

<details>
<summary>Deep dive: Reference binding rules summary</summary>

| Expression category | `T&` | `const T&` | `T&&` |
|---------------------|------|-----------|-------|
| lvalue of type T | Binds | Binds | Does not bind |
| const lvalue of type T | Does not bind | Binds | Does not bind |
| prvalue of type T | Does not bind | Binds (lifetime ext.) | Binds (lifetime ext.) |
| xvalue of type T | Does not bind | Binds | Binds |

An **xvalue** is the result of `std::move(x)` or a function returning `T&&`. It represents an expiring value whose resources can be stolen.

</details>

## Const Correctness

`const` is a compile-time contract: a promise not to modify a value through a particular name. It does not make the underlying data physically immutable — another non-const alias to the same object can still modify it.

### Pointer-to-const vs const-pointer

The position of `const` relative to `*` determines what is const:

```cpp
int x = 10, y = 20;

const int* p1 = &x;    // pointer to const int: *p1 = 5 is ERROR; p1 = &y is OK
int* const p2 = &x;    // const pointer to int: *p2 = 5 is OK; p2 = &y is ERROR
const int* const p3 = &x; // both const: nothing can change
```

**Reading rule:** read right-to-left from the variable name. `int* const p` → "p is a const pointer to int."

### Const member functions

A member function declared `const` promises not to modify the object's state:

```cpp
class Vec2 {
    double x_, y_;
public:
    double length() const { return std::sqrt(x_*x_ + y_*y_); }
    void set_x(double x) { x_ = x; }  // non-const
};
```

Inside a const member function, `this` has type `const Vec2*`. Calling a non-const function on a const object is a compile error. This enables the compiler to reason about immutability and is essential for thread-safe interfaces.

### `mutable`

The `mutable` keyword exempts a member from const restrictions. It is used for caches, mutexes, and other internal state that does not affect the object's observable value:

```cpp
class Widget {
    mutable int access_count_ = 0;
public:
    int value() const {
        ++access_count_;  // OK: mutable
        return 42;
    }
};
```

### `const_cast` and undefined behaviour

`const_cast` removes the const qualifier from a pointer or reference. The cast itself is well-defined. However, **modifying an object that was originally declared `const` is undefined behaviour**, even if you cast away const:

```cpp
const int x = 42;
int* p = const_cast<int*>(&x);
*p = 99;  // UB: x was declared const
```

The compiler may place `x` in read-only memory or assume its value is always 42. If `x` had been declared `int x = 42;` and was accessed through `const int*`, casting away const and modifying would be well-defined — the distinction is the original declaration.

<details>
<summary>Deep dive: East const vs west const</summary>

Two equivalent styles exist:

```cpp
const int* p;  // "west const" — const on the left
int const* p;  // "east const" — const on the right of what it qualifies
```

East const is more consistent with the right-to-left reading rule and scales to complex declarations. West const is more common in codebases and style guides. Both produce identical code — this is purely a readability convention.

</details>

## Interview Patterns

Pointers, references, and const correctness appear in virtually every C++ interview. Here are the most common patterns and how to communicate them clearly.

### "What is the difference between a pointer and a reference?"

A strong interview answer covers five points:

1. **Syntax:** Pointers use `*` and `->`, references use `.` directly.
2. **Nullability:** Pointers can be null; references cannot (they must bind to a valid object at initialisation).
3. **Reseating:** Pointers can be reassigned to point to a different object; references cannot be rebound after initialisation.
4. **Arithmetic:** Pointers support arithmetic; references do not.
5. **Safety:** Neither is inherently safe — both can dangle. References eliminate null and reseating bugs but introduce no other safety guarantees.

### "What is const correctness and why does it matter?"

Const correctness means using `const` wherever a value should not be modified. It matters because:

1. **Self-documenting code:** `const` in a function signature communicates intent — this parameter will not be modified.
2. **Compiler enforcement:** The compiler catches accidental mutations at compile time.
3. **Optimisation:** The compiler can assume const objects do not change, enabling better codegen.
4. **Thread safety:** Const member functions are safe to call concurrently (assuming no mutable state or proper synchronisation of mutable members).
5. **API design:** Const-correct APIs prevent users from accidentally modifying data they should only read.

### "When do you use `const T&` vs `T` vs `T&&` as a function parameter?"

| Parameter type | Use when |
|---------------|----------|
| `const T&` | Read-only access to potentially large objects. No copy. Accepts lvalues and rvalues. |
| `T` | Small types (int, double, pointers). Sink parameters where you need a copy anyway. |
| `T&&` | Move-only types or when you want to steal the caller's resources. Covered in the move semantics lesson. |
| `T&` | Output parameters (prefer return values in modern C++). |

### Common mistakes

1. **Forgetting that references can dangle.** Returning a reference to a local variable is a frequent bug.
2. **Confusing `const int*` and `int* const`.** Use the right-to-left reading rule.
3. **Assuming `const_cast` is always safe.** It is only safe if the original object was not declared const.
4. **Using raw `new`/`delete`.** Modern C++ uses smart pointers (covered in the RAII lesson). Raw `new` is a code smell in application code.
5. **Array decay in function parameters.** Pass `std::span` or `std::array` instead of C arrays to preserve size information.
