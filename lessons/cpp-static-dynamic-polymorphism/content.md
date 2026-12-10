Polymorphism — writing code that operates on objects of different types through a common interface — is a central concept in C++ and a frequent topic in technical interviews. C++ offers two distinct mechanisms: **dynamic polymorphism** (virtual functions, resolved at runtime) and **static polymorphism** (templates and CRTP, resolved at compile time). Choosing between them is a performance-critical design decision in latency-sensitive systems.

**Prerequisites:** Pointers, references, and const correctness (`cpp-pointers-references-const`).

## Virtual Functions and Dynamic Dispatch

A **virtual function** is a member function declared with the `virtual` keyword in a base class. When called through a pointer or reference to the base class, the call dispatches to the most-derived override at runtime.

```cpp
struct Shape {
    virtual double area() const { return 0.0; }
    virtual ~Shape() = default;
};

struct Circle : Shape {
    double radius;
    Circle(double r) : radius(r) {}
    double area() const override { return 3.14159 * radius * radius; }
};

void print_area(const Shape& s) {
    // Calls Circle::area if s is actually a Circle
    std::cout << s.area() << "\n";
}
```

A **pure virtual function** (`= 0`) makes a class abstract — it cannot be instantiated directly. Derived classes must override all pure virtual functions to be concrete.

```cpp
struct Instrument {
    virtual double price(double spot) const = 0;  // pure virtual
    virtual ~Instrument() = default;
};
// Instrument i;  // error: cannot instantiate abstract class
```

<details>
<summary>Deep dive: vtable and vptr implementation</summary>

The C++ standard specifies the behaviour of virtual dispatch but not its implementation. In practice, every major compiler (GCC, Clang, MSVC) uses the same scheme:

1. Each class with at least one virtual function has a **vtable** — an array of function pointers, one per virtual function, in declaration order.
2. Each object of a polymorphic class contains a hidden **vptr** — a pointer to the class's vtable, typically the first field in the object layout.
3. The constructor sets the vptr. During `Base`'s constructor, the vptr points to `Base`'s vtable. During `Derived`'s constructor, the vptr is updated to point to `Derived`'s vtable. This is why calling a virtual function from a constructor dispatches to the current class's version, not the most-derived class's.

**A virtual call compiles to:**
```
// base_ptr->virtual_func():
load vptr from [base_ptr + 0]        // memory load 1: get vptr
load func_ptr from [vptr + offset]   // memory load 2: index vtable
call func_ptr                        // indirect branch
```

This is two memory loads plus an indirect branch. The cost depends on whether the vtable and the target code are in cache, and whether the branch predictor can predict the indirect target. For a monomorphic call site (always the same type), the branch predictor learns the pattern and the cost is negligible. For a polymorphic call site cycling through many types, branch mispredictions and instruction-cache misses can be significant.

</details>

## Override, Final, and Virtual Destructors

The `override` keyword (C++11) tells the compiler that a function is intended to override a base-class virtual function. If the signature does not match, the compiler emits an error.

```cpp
struct Base {
    virtual void process(int value) const;
};

struct Derived : Base {
    void process(int value) const override;  // OK: matches Base
    // void process(int value) override;     // error: no matching base function (missing const)
};
```

The `final` keyword prevents further overriding or inheritance:

```cpp
struct Base {
    virtual void f();
};
struct Derived : Base {
    void f() override final;  // no class can override f() further
};
struct Leaf final : Derived {
    // void f() override;  // error: Derived::f is final
};
// struct Sub : Leaf {};  // error: Leaf is final
```

**Virtual destructors** are required when deleting through a base-class pointer where the dynamic type may differ from the static type. Without a virtual destructor, `delete base_ptr` where `base_ptr` points to a derived object is **undefined behaviour** per [expr.delete]/3 — even if the derived class has no additional resources to clean up. (C++20 destroying `operator delete` can alter this analysis in rare cases, but it is not commonly used.)

```cpp
struct Base {
    virtual ~Base() = default;  // always do this for polymorphic base classes
};
```

<details>
<summary>Deep dive: the Non-Virtual Interface (NVI) pattern</summary>

The NVI pattern separates the public interface from the customisation points:

```cpp
struct Pricer {
public:
    // Public non-virtual interface — stable, can add logging/validation
    double price(double spot) const {
        validate(spot);
        return do_price(spot);
    }
    virtual ~Pricer() = default;
private:
    // Private virtual customisation point
    virtual double do_price(double spot) const = 0;
    void validate(double spot) const { /* ... */ }
};
```

The base class controls the public contract (validation, logging, pre/post-conditions) while derived classes customise only the core logic. This is widely used in production C++ (the Boost libraries use it extensively).

</details>

## Object Slicing

**Object slicing** occurs when a derived-class object is copied into a base-class variable by value. The derived-class members are "sliced off" — only the base-class subobject survives.

```cpp
struct Base {
    virtual std::string name() const { return "Base"; }
};
struct Derived : Base {
    int extra = 42;
    std::string name() const override { return "Derived"; }
};

Derived d;
Base b = d;      // sliced: b is a Base, not a Derived
b.name();        // returns "Base" — the Derived part is gone
```

Slicing is insidious because it compiles without warnings, runs without errors, and silently produces wrong results. The sliced object has `Base`'s vptr, so virtual dispatch reaches `Base`'s functions, not `Derived`'s.

**When slicing happens:**
- Passing a derived object to a function taking the base by value.
- Assigning a derived object to a base-class variable.
- Storing derived objects in a `std::vector<Base>`.

**Prevention:**
- Pass polymorphic objects by reference or pointer, never by value.
- Use `std::vector<std::unique_ptr<Base>>` for heterogeneous collections.
- Delete the copy constructor of the base class if copying is never intended.
- Make the base class abstract (the compiler prevents instantiation).

<details>
<summary>Deep dive: detecting slicing at compile time</summary>

C++20 does not have a built-in mechanism to warn about slicing in all cases. Some techniques:

```cpp
struct Base {
protected:
    Base() = default;
    Base(const Base&) = default;            // accessible only to derived classes
    Base& operator=(const Base&) = default;
public:
    virtual ~Base() = default;
};
// Base b;           // error: protected constructor
// Base b2 = derived; // error: protected copy constructor
```

This prevents accidental slicing by making `Base` non-copyable from outside the hierarchy. Derived classes can still copy their base subobject during their own copy operations.

</details>

## Static Polymorphism: Templates and CRTP

Templates provide compile-time polymorphism. The compiler generates a separate version of the code for each type, enabling full inlining and optimisation with zero runtime overhead.

```cpp
template<typename Shape>
double compute_area(const Shape& s) {
    return s.area();  // resolved at compile time — no vtable
}
```

Any type with an `area()` method works. No base class is needed. The constraint is implicit (a compilation error if the method is missing) or explicit via C++20 concepts.

**The Curiously Recurring Template Pattern (CRTP)** provides static polymorphism through inheritance:

```cpp
template<typename Derived>
struct Pricer {
    double price(double spot) const {
        return static_cast<const Derived*>(this)->price_impl(spot);
    }
};

struct BSPricer : Pricer<BSPricer> {
    double price_impl(double spot) const { return spot * 1.05; }
};

struct MCPricer : Pricer<MCPricer> {
    double price_impl(double spot) const { return spot * 1.03; }
};
```

Each derived class inherits a different base instantiation. The `static_cast` is resolved at compile time — no vptr, no indirect call. The compiler can inline `price_impl` directly into the call site.

**Trade-offs:**

| Aspect | Virtual (dynamic) | Template/CRTP (static) |
|--------|-------------------|------------------------|
| Dispatch | Runtime (indirect call) | Compile time (direct/inlined) |
| Type set | Open (new derived classes without recompilation) | Closed at compile time |
| Inlining | Generally prevented | Enabled |
| Code size | One copy of base code | One instantiation per type |
| Compile time | Fast | Slower (template instantiation) |
| Error messages | Clear | Verbose (pre-concepts) |
| ABI stability | Stable (vtable layout is fixed) | Unstable (templates in headers) |

<details>
<summary>Deep dive: std::variant as an alternative</summary>

For a closed set of types, `std::variant` with `std::visit` is a modern alternative to both virtual dispatch and CRTP:

```cpp
using Shape = std::variant<Circle, Rectangle, Triangle>;

double total_area(const std::vector<Shape>& shapes) {
    double sum = 0.0;
    for (const auto& s : shapes) {
        sum += std::visit([](const auto& shape) { return shape.area(); }, s);
    }
    return sum;
}
```

The compiler generates a jump table or if-chain over the type index. Each branch is a direct call that can be inlined. The objects are stored inline (no heap allocation), improving cache locality. This approach is often the best choice for latency-sensitive code when the type set is fixed.

</details>

## Interview Patterns

Polymorphism questions appear frequently in C++ interviews, especially at quantitative firms. The core topics:

**Common questions:**
- "Explain how virtual functions work at the machine level." → Describe the vptr/vtable mechanism, the two memory loads, and the indirect branch.
- "What is the cost of a virtual function call?" → It depends on the workload: for monomorphic call sites the branch predictor learns the target and the overhead is a few nanoseconds. For polymorphic call sites the indirect branch may mispredict and the vtable/target code may miss cache, costing tens of nanoseconds.
- "What is object slicing?" → Copying a derived object into a base-class value loses the derived members and vtable pointer.
- "When would you use templates instead of virtual functions?" → When the type set is known at compile time and performance matters. Templates enable inlining; virtual calls do not (without devirtualisation).

**Demonstrating depth:**
- Mention that `override` is optional but should always be used — it catches signature mismatches at compile time.
- Note that `final` enables the compiler to devirtualise calls to that function (since no further override is possible), recovering inlining.
- Explain that calling a virtual function in a constructor dispatches to the current class's version, not the most-derived — per [class.cdtor]/4, the dynamic type during construction is the class currently being constructed.
- For low-latency systems: explain how `std::variant` + `std::visit` or CRTP can be alternatives to virtual dispatch on the hot path. Note that variant eliminates vtable indirection but has its own overhead (visitor dispatch, type-index check); actual performance depends on workload and implementation.
