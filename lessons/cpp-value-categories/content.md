Every expression in C++ has a type and a **value category**. The type determines what operations are valid; the value category determines whether the expression can appear on the left side of an assignment, whether it can bind to a reference, and whether its resources can be stolen via move semantics. Understanding value categories is essential for writing correct generic code and for reasoning about overload resolution in interviews.

**Prerequisites:** Pointers, references, and const correctness (`cpp-pointers-references-const`). Familiarity with lvalue and rvalue references at a syntactic level.

## The Value Category Taxonomy

C++ classifies every expression into exactly one of three primary categories:

- **lvalue** — has identity (you can take its address), cannot be implicitly moved from. Examples: named variables, string literals, dereferenced pointers.
- **prvalue** — has no identity (pure rvalue), initialises objects. Examples: integer literals (`42`), temporaries (`std::string("hi")`), arithmetic results (`x + 1`).
- **xvalue** — has identity but is treated as expiring (eXpiring value). Its resources may be reclaimed. Examples: `std::move(x)`, `static_cast<T&&>(x)`, member access on an rvalue.

Two composite categories group these:

- **glvalue** (generalised lvalue) = lvalue ∪ xvalue — "has identity."
- **rvalue** = xvalue ∪ prvalue — "can be moved from."

```
         expression
        /         \
     glvalue     rvalue
    /      \    /     \
 lvalue   xvalue   prvalue
```

The taxonomy is built on two orthogonal properties:

| Property | lvalue | xvalue | prvalue |
|----------|--------|--------|---------|
| Has identity | yes | yes | no |
| Can be moved from | no | yes | yes |

An lvalue has identity but should not be implicitly moved — it may be used again. A prvalue has no identity and exists only to initialise something. An xvalue sits in between: it has identity (it refers to a real object) but the programmer has indicated (via `std::move` or similar) that its resources may be taken.

<details>
<summary>Deep dive: Why five categories instead of two?</summary>

Before C++11, the world was simple: lvalues (things with addresses) and rvalues (temporaries). C++11 introduced move semantics, which required distinguishing "temporaries whose resources can be stolen" from "named objects that happen to be referenced via `&&`." The five-category system emerged from two orthogonal bits: identity and movability. The xvalue category was the key innovation — it represents named objects explicitly marked for resource transfer, bridging the gap between "has an address" and "is expiring."

The formal definitions are in [basic.lval] in the C++ standard. In practice, the three primary categories (lvalue, prvalue, xvalue) are what matter for overload resolution and move semantics.

</details>

## Reference Binding Rules

Which references can bind to which value categories determines overload resolution and is the mechanism behind move semantics.

| Expression category | `T&` (lvalue ref) | `const T&` | `T&&` (rvalue ref) |
|--------------------|--------------------|------------|---------------------|
| lvalue of type `T` | yes | yes | no |
| const lvalue | no | yes | no |
| prvalue / xvalue | no | yes | yes |

Key rules:

1. **Non-const lvalue reference (`T&`)** binds only to non-const lvalues. It cannot bind to temporaries — that would allow silent modification of a doomed object.
2. **Const lvalue reference (`const T&`)** binds to anything — lvalues, const lvalues, and rvalues. This is the universal "read-only" parameter. When bound to a prvalue, it extends the temporary's lifetime to match the reference's scope.
3. **Rvalue reference (`T&&`)** binds to rvalues (prvalues and xvalues). It signals intent to consume the object's resources.

When both `const T&` and `T&&` are available, overload resolution prefers `T&&` for rvalues. This is how the compiler selects move constructors over copy constructors.

```cpp
void process(const std::string& s);  // #1: accepts anything
void process(std::string&& s);       // #2: preferred for rvalues

std::string name = "Alice";
process(name);                        // calls #1 — name is an lvalue
process(std::string("Bob"));          // calls #2 — temporary is a prvalue
process(std::move(name));             // calls #2 — std::move produces xvalue
```

**Lifetime extension** applies only when a reference is directly bound to a prvalue during initialisation. Binding to an xvalue (e.g., the result of `std::move`) does not extend lifetime — it merely aliases an existing object.

<details>
<summary>Deep dive: Forwarding references</summary>

In a template context, `T&&` where `T` is a deduced template parameter is a **forwarding reference** (also called a universal reference), not an rvalue reference. It binds to both lvalues and rvalues via reference collapsing:

```cpp
template<typename T>
void wrapper(T&& arg);  // forwarding reference

int x = 1;
wrapper(x);     // T deduced as int&, arg is int& && → int& (lvalue ref)
wrapper(42);    // T deduced as int, arg is int&& (rvalue ref)
```

Forwarding references are covered in depth in `cpp-perfect-forwarding`. The key point here: `T&&` is only a forwarding reference when `T` is a template parameter undergoing deduction. In `void f(std::string&& s)`, the type is fully specified — it is an rvalue reference, not a forwarding reference.

</details>

## std::move Is Just a Cast

`std::move(x)` does not move anything. It is a `static_cast` to an rvalue reference:

```cpp
// Simplified std::move implementation
template<typename T>
constexpr std::remove_reference_t<T>&& move(T&& t) noexcept {
    return static_cast<std::remove_reference_t<T>&&>(t);
}
```

The cast changes the value category of the expression from lvalue to xvalue. The resulting xvalue can then bind to `T&&` parameters, enabling the compiler to select move overloads. No machine instructions are generated for `std::move` itself — it is a zero-cost abstraction.

The actual resource transfer happens when the xvalue is consumed:

```cpp
std::vector<int> v1 = {1, 2, 3};
std::vector<int> v2 = std::move(v1);  // move constructor called HERE, not at std::move
// v1 is now in a valid but unspecified state (for vector: guaranteed empty)
```

**Moved-from state:** For standard library types, the C++ standard guarantees that a moved-from object is in a "valid but unspecified" state — destructors and assignment operators must work, but the value is unspecified. For `std::vector` specifically, the moved-from vector is guaranteed to be empty. For user-defined types, the moved-from state depends entirely on the implementation — the standard provides no guarantee unless the author documents one.

<details>
<summary>Deep dive: When std::move has no effect</summary>

`std::move` on a const object produces a `const T&&` — an xvalue, but const. This binds to `const T&` (copy) rather than `T&&` (move), because the move constructor/assignment takes `T&&` (non-const). The result: calling `std::move` on a const object silently falls back to copying. This is well-defined but surprising. It is never a compiler error — no diagnostic is required.

```cpp
const std::string s = "hello";
std::string s2 = std::move(s);  // copies, does not move — s is const
```

This is a common source of unintentional performance bugs. Some compilers warn about moving from const objects, but it is not guaranteed.

</details>

## decltype and Value Categories

`decltype` has two modes that depend on the syntactic form of its operand:

1. **`decltype(entity)`** where `entity` is an unparenthesised id-expression or class member access: yields the **declared type** of the entity.
2. **`decltype((expression))`** (parenthesised, or any other expression): yields a type modified by the value category of the expression:
   - If the expression is an lvalue → `T&`
   - If the expression is an xvalue → `T&&`
   - If the expression is a prvalue → `T`

```cpp
int x = 0;
decltype(x)   a = 0;   // int        — declared type of x
decltype((x)) b = x;   // int&       — (x) is lvalue expression of type int
decltype(std::move(x)) c = std::move(x);  // int&& — xvalue
decltype(42)  d = 0;   // int        — prvalue
```

This distinction matters in generic code. `decltype(auto)` as a return type uses the parenthesised-expression rules, which can inadvertently return a reference to a local:

```cpp
decltype(auto) bad() {
    int x = 0;
    return (x);    // returns int& — dangling reference!
}

decltype(auto) good() {
    int x = 0;
    return x;      // returns int — copy, safe
}
```

## Interview Patterns

Value categories appear in interviews at quant firms and systems companies. The core questions:

**"What is the value category of this expression?"** — Apply the rules: named variables are lvalues, temporaries are prvalues, `std::move(x)` is an xvalue, string literals are lvalues (they have static storage duration).

**"What does `std::move` do?"** — It casts to rvalue reference. It does not move. It enables the compiler to select move constructors/assignments. Demonstrate with a one-line equivalent: `static_cast<T&&>(x)`.

**"Why can't a non-const lvalue reference bind to a temporary?"** — Modifications would be lost when the temporary is destroyed. Const reference is safe because no modification occurs.

**"What is the moved-from state?"** — Valid but unspecified for standard library types. Destructors and assignment must work. The specific state depends on the type. For `std::vector`, the standard guarantees emptiness after move.

**Common traps:**
- A named rvalue reference is an lvalue. `void f(std::string&& s)` — `s` is an lvalue inside `f`.
- `std::move` on a const object silently copies.
- `decltype(x)` and `decltype((x))` yield different types.
- Forwarding references (`T&&` in templates) are not rvalue references.
