Move semantics, introduced in C++11, allow resources to be transferred from one object to another without copying. Combined with copy elision, they eliminate most unnecessary allocations in well-written C++ code. Understanding when copies happen, when moves happen, and when neither happens is essential for writing efficient code and answering C++ interview questions precisely.

**Prerequisites:** Value categories (lvalue, prvalue, xvalue) and reference binding rules.

## Copy Semantics and Special Members

Before understanding moves, the copy model must be clear. C++ classes have up to five **special member functions** that the compiler can generate implicitly:

| Function | Signature | Purpose |
|----------|-----------|---------|
| Destructor | `~T()` | Release resources |
| Copy constructor | `T(const T&)` | Construct from an lvalue of the same type |
| Copy assignment | `T& operator=(const T&)` | Assign from an lvalue of the same type |
| Move constructor | `T(T&&) noexcept` | Construct by transferring from an rvalue |
| Move assignment | `T& operator=(T&&) noexcept` | Assign by transferring from an rvalue |

The compiler generates these implicitly when they are needed and not suppressed. The generation rules are the source of many bugs:

- **Rule of Zero:** If a class has no manually managed resources (all members are smart pointers, containers, or scalars), define none of the five. The compiler-generated defaults compose the member operations correctly.
- **Rule of Three (C++98):** If you define a custom destructor, copy constructor, or copy assignment operator, you almost certainly need all three.
- **Rule of Five (C++11):** Extend the Rule of Three to include the move constructor and move assignment operator.

A subtle trap: declaring a **destructor** does not delete the copy operations — they are still generated, but their implicit generation is **deprecated** in C++11 and later. The move operations, however, are NOT generated when a destructor is declared. This asymmetry means a class with only a custom destructor silently loses move semantics and falls back to copying.

```cpp
struct Resource {
    int* data;
    Resource() : data(new int[100]) {}
    ~Resource() { delete[] data; }
    // Compiler generates copy ctor/assignment (deprecated but present).
    // Move ctor/assignment are NOT generated.
    // Copying this class produces double-free UB.
};
```

<details>
<summary>Deep dive: Implicit generation table</summary>

The full rule table (Y = generated, N = not generated, D = deprecated but generated):

| Declared by user | dtor | copy ctor | copy assign | move ctor | move assign |
|-----------------|------|-----------|-------------|-----------|-------------|
| Nothing | Y | Y | Y | Y | Y |
| Destructor | — | D | D | N | N |
| Copy ctor | Y | — | D | N | N |
| Copy assign | Y | D | — | N | N |
| Move ctor | Y | **deleted** | **deleted** | — | N |
| Move assign | Y | **deleted** | **deleted** | N | — |

Key observations: (1) Declaring a move operation deletes the copy operations — this is correct, since a type explicitly providing move semantics should not silently copy. (2) Declaring a copy operation suppresses move generation but does not delete moves — the copy overload handles rvalues instead (binding `const T&` to an rvalue). (3) The "deprecated" generations will likely become deletions in a future standard.

</details>

## Move Constructor and Move Assignment

A **move constructor** transfers ownership of resources from a source object (an rvalue) to the new object, leaving the source in a valid but typically empty state.

```cpp
class Buffer {
    int* data_;
    size_t size_;
public:
    Buffer(size_t n) : data_(new int[n]), size_(n) {}

    // Move constructor: steal the source's resources.
    Buffer(Buffer&& other) noexcept
        : data_(other.data_), size_(other.size_)
    {
        other.data_ = nullptr;
        other.size_ = 0;
    }

    // Move assignment: release own resources, steal source's.
    Buffer& operator=(Buffer&& other) noexcept {
        if (this != &other) {
            delete[] data_;
            data_ = other.data_;
            size_ = other.size_;
            other.data_ = nullptr;
            other.size_ = 0;
        }
        return *this;
    }

    ~Buffer() { delete[] data_; }
};
```

**Why `noexcept` matters:** Standard containers like `std::vector` use `std::move_if_noexcept` during reallocation. If the move constructor is not `noexcept`, the vector copies elements instead of moving them to maintain the strong exception guarantee: if a copy throws, the original buffer is untouched. A throwing move would leave the original buffer partially moved-from with no recovery path. Declaring `noexcept` on move operations is a performance-critical decision for any type stored in standard containers.

The `self-assignment check` (`if (this != &other)`) is defensive. Self-move-assignment is unusual but permitted by the standard, and without the check, `delete[] data_` would destroy the data before it is "stolen."

<details>
<summary>Deep dive: Copy-and-swap idiom</summary>

An alternative implementation uses a single assignment operator for both copy and move:

```cpp
Buffer& operator=(Buffer other) noexcept {
    std::swap(data_, other.data_);
    std::swap(size_, other.size_);
    return *this;
}
```

The parameter is taken **by value**. When called with an lvalue, the copy constructor fires to create the parameter. When called with an rvalue, the move constructor fires. The swap exchanges the resources, and the parameter's destructor releases the old resources. This provides strong exception safety (the copy that might throw happens before any state is modified) and handles self-assignment correctly. The trade-off: an extra move operation compared to a hand-written move-assignment operator.

</details>

## Copy Elision and RVO

**Copy elision** is a compiler optimisation (and in some cases, a language requirement) that eliminates copy or move operations when constructing objects.

**Return Value Optimisation (RVO):** When a function returns a prvalue (e.g., `return Widget();`), the compiler constructs the object directly in the caller's return slot, avoiding any copy or move.

**Named Return Value Optimisation (NRVO):** When a function returns a named local variable (e.g., `return result;`), the compiler can construct the variable directly in the caller's return slot. The local variable and the return value become the same object in memory.

**C++17 mandatory copy elision:** The standard requires that when a prvalue initialises an object of the same type, no copy or move occurs. The prvalue directly initialises the target. This is not an optimisation — it is a language guarantee. The copy/move constructor need not even be accessible:

```cpp
struct NonCopyable {
    NonCopyable() = default;
    NonCopyable(const NonCopyable&) = delete;
    NonCopyable(NonCopyable&&) = delete;
};

NonCopyable make() { return NonCopyable(); }  // OK in C++17
NonCopyable x = make();                       // OK: mandatory elision
```

**When elision does NOT apply:**

- Returning different named variables from different branches (`if/else` returning different locals) — NRVO may not apply because the compiler cannot choose a single return slot.
- Returning a function parameter — parameters are not eligible for NRVO because their storage is determined by the caller's ABI.
- Using `std::move` on the return expression — this converts the named variable to an xvalue, which defeats NRVO.

<details>
<summary>Deep dive: Implicit move on return (C++11/C++20)</summary>

When a named local variable or parameter is returned and NRVO is not applied, the compiler first tries to treat the expression as an rvalue for overload resolution. In C++11, this applied only to local variables whose type matched the return type. C++20 broadened this: the implicit move applies to any local variable or parameter, regardless of type, and considers conversion operators and constructors taking rvalue references.

Practical implication: `return x;` will move `x` if a move constructor exists, without the developer writing `std::move`. Explicitly writing `return std::move(x);` inhibits NRVO and provides no benefit that the implicit move does not already give. If overload resolution selects a deleted move constructor (e.g., a type with `T(T&&) = delete`), the program is ill-formed — there is no silent fallback to copy in this case.

</details>

## The Moved-From State

After a move, the source object is in a **moved-from state**. The properties of this state depend on who defined the move operation.

**Standard library guarantee** ([lib.types.movedfrom]): Moved-from standard library types are in a "valid but unspecified" state. This means:

1. The object satisfies its class invariants.
2. Operations without preconditions are safe: destructor, assignment, `size()`, `empty()`, `clear()`.
3. Operations with preconditions (e.g., `front()` on a container) may have unmet preconditions if the state happens to be empty.
4. The specific value is unspecified — `s.size()` after moving a string returns some value ≥ 0, but it is not specified whether it is 0.

```cpp
std::vector<int> v = {1, 2, 3};
std::vector<int> w = std::move(v);
// v is in a valid but unspecified state.
v.size();     // well-defined — returns some value
v.clear();    // well-defined
v.push_back(4); // well-defined — v now contains {4}
// v.front() — only well-defined if v is non-empty (which it is after push_back)
```

**User-defined types have no automatic guarantee.** A moved-from user type has whatever properties the author's move constructor leaves it with. A move constructor that sets the source pointer to `nullptr` creates a valid empty state. A move constructor that leaves the source unchanged creates a double-ownership bug. The standard provides no safety net for user types — correctness is the author's responsibility.

**Interview guidance:** When asked "what happens to a moved-from object?", distinguish between standard library types (valid but unspecified — safe for destruction, assignment, and precondition-free operations) and user-defined types (depends entirely on the implementation).

## Interview Patterns

Move semantics are a frequent topic in C++ interviews, especially at quantitative firms and systems companies. The interviewer typically probes three areas:

**1. Understanding `std::move`:** "What does `std::move` do?"

The precise answer: `std::move` is an unconditional cast to rvalue reference (`static_cast<T&&>`). It does not move anything. The move happens in the move constructor or move assignment operator that receives the rvalue reference. If no move constructor exists, the copy constructor is selected via the usual overload resolution rules (a `const T&` parameter can bind to an rvalue).

**2. Rule of Five and resource management:** "When do you need to write a move constructor?"

Answer with the Rule of Zero first: prefer classes that compose resource-managing members (smart pointers, containers). If the class must manage a resource directly (raw pointer, file handle, OS resource), apply the Rule of Five. Never define only a subset — that leads to silent fallback to copying or accidental deletion of operations.

**3. Performance implications:** "How does move semantics improve performance?"

Frame it concretely: moving a `std::string` copies three words (pointer, size, capacity) instead of allocating memory and copying the character buffer. Moving a `std::vector<std::vector<int>>` transfers one allocation instead of deep-copying every inner vector. The benefit scales with the size of owned resources, not the size of the object itself. For types with no owned resources (plain structs of scalars), move is identical to copy.

**Common follow-ups:**
- "What is `noexcept` and why does it matter for move operations?" — Strong exception guarantee in `std::vector` reallocation.
- "What is copy elision?" — Compiler (or standard, in C++17) eliminates the copy/move entirely.
- "Should you `std::move` a return value?" — Almost never. `return x;` triggers implicit move or NRVO. `return std::move(x);` inhibits NRVO.
