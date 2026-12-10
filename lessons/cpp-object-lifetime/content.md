Understanding when objects are created and destroyed is fundamental to writing correct C++. Unlike garbage-collected languages, C++ gives programmers explicit control over object lifetime — and with that control comes responsibility. Bugs related to lifetime (use-after-destroy, double-free, the static initialization order fiasco) are among the most common causes of undefined behavior in production C++ code.

**Prerequisites:** Familiarity with RAII and smart pointers (`cpp-raii-and-smart-pointers`).

## Storage Durations

Every object in C++ has a **storage duration** that determines when its storage is allocated and deallocated, and consequently when its constructor and destructor run.

| Duration | Allocated | Deallocated | Example |
|----------|-----------|-------------|---------|
| **Automatic** | On entry to the enclosing block | On exit from the enclosing block | `int x = 5;` inside a function |
| **Static** | Before `main()` or on first use | At program exit | `static int count;` or namespace-scope variables |
| **Dynamic** | Explicitly via `new` or allocator | Explicitly via `delete` or when the managing smart pointer is destroyed | `auto p = std::make_unique<Widget>();` |
| **Thread-local** | When the thread starts (or on first ODR-use) | When the thread exits | `thread_local int tid;` |

Automatic variables are the default and the safest. Their lifetime is tied to a lexical scope, making it impossible (without deliberate effort) to access them after they are destroyed. This is why C++ best practice favors stack allocation and RAII.

Dynamic storage is the most error-prone: forgetting to deallocate causes leaks, deallocating too early causes use-after-free, and deallocating twice causes double-free. Smart pointers (`std::unique_ptr`, `std::shared_ptr`) automate deallocation but do not eliminate all lifetime issues — dangling `weak_ptr` observations and circular `shared_ptr` references remain possible.

<details>
<summary>Deep dive: Thread-local storage</summary>

Thread-local variables (`thread_local` keyword, C++11) have one instance per thread. Each thread sees its own copy. The standard requires construction before first ODR-use within the thread and destruction when the thread exits, but the exact timing relative to other thread-local variables is unspecified. Most implementations construct on first use and destroy in reverse order on thread exit.

Thread-local is useful for per-thread caches, random number generators, and errno-style error codes. It is not a synchronization mechanism — if a thread-local variable holds a pointer to shared data, the shared data still requires synchronization.

Performance: accessing a `thread_local` variable on most platforms involves a TLS lookup (typically via `fs`/`gs` segment register on x86-64), which is slightly slower than accessing a local variable but much faster than acquiring a mutex.

</details>

## Construction and Destruction Order

C++ defines precise rules for the order in which sub-objects are constructed and destroyed.

**Member initialization order** is determined by **declaration order** in the class definition, not by the order of the member initializer list:

```cpp
struct S {
    int a;  // initialized first (declared first)
    int b;  // initialized second
    S() : b(1), a(b) {}  // misleading — a is still initialized before b
};
```

The initializer list order `b(1), a(b)` is a cosmetic choice. The compiler initializes `a` first (reading uninitialized `b`) then `b`. Compilers warn about this with `-Wreorder` (enabled by `-Wall`).

**Base class before members:** In inheritance, base classes are constructed before member variables, in the order they appear in the base-specifier list (left to right for multiple inheritance). Virtual bases are constructed before non-virtual bases.

**Destruction is the reverse of construction.** Members are destroyed in reverse declaration order. Derived-class members are destroyed before base-class sub-objects. This reverse ordering guarantees that if a member's destructor uses another member, that member is still alive.

<details>
<summary>Deep dive: Virtual base construction order</summary>

For diamond inheritance (`D → B, C → A` where `A` is a virtual base), the virtual base `A` is constructed first, then non-virtual bases `B` and `C` in declaration order, then `D`'s members. The most-derived class is responsible for calling the virtual base constructor — intermediate classes' virtual-base initializers are ignored. This prevents `A` from being constructed multiple times.

The destruction order reverses this sequence: `D`'s members, then `C`, then `B`, then `A`.

</details>

## Static and Global Object Lifetime

Objects with static storage duration at namespace scope (globals, `static` members) undergo a two-phase initialization:

1. **Constant initialization** (or zero-initialization): happens at compile time or load time. Applies when the initializer is a constant expression and the constructor is `constexpr`. The object is usable before any dynamic initialization runs.

2. **Dynamic initialization**: runs constructors that cannot be evaluated at compile time. Within a single translation unit, dynamic initialization happens in definition order. **Across translation units, the order is unspecified.**

This unspecified cross-TU ordering is the **Static Initialization Order Fiasco (SIOF)**:

```cpp
// file_a.cpp
std::string configPath = "/etc/app.conf";

// file_b.cpp
extern std::string configPath;
std::string logFile = configPath + ".log";  // may read unconstructed configPath
```

If the linker initializes file_b.cpp before file_a.cpp, `logFile`'s initializer reads `configPath` before its constructor has run — undefined behavior.

**The Meyers' singleton fix:**

```cpp
std::string& getConfigPath() {
    static std::string path = "/etc/app.conf";
    return path;
}

// file_b.cpp
std::string logFile = getConfigPath() + ".log";  // safe: initialized on first call
```

Function-local statics with dynamic initializers are initialized on first use, guaranteed thread-safe since C++11. If the initializer is a constant expression, constant initialization may occur before the first call (the object's initial value is embedded at compile time).

**Static destruction order** mirrors construction: objects are destroyed in reverse order of their construction completion. Because construction order across TUs is unspecified, destruction order across TUs is also effectively unspecified. Using a destroyed global in another global's destructor (the Static Destruction Order Fiasco) is undefined behavior.

<details>
<summary>Deep dive: Constant initialization and constinit</summary>

C++20 introduced `constinit` to guarantee that a variable undergoes constant initialization:

```cpp
constinit int tableSize = 1024;  // OK — constant expression
constinit std::string name = "x"; // ERROR — std::string constructor is not constexpr
```

`constinit` does not make the variable `const` — it can be modified later. It simply ensures the initialization is done at compile/load time, eliminating any SIOF risk for that variable. This is valuable for global configuration values that must be available before any dynamic initialization.

Unlike `constexpr`, `constinit` variables are not implicitly `const` and can have static (not automatic) storage duration only.

</details>

## Temporary Lifetime and Extension

Temporaries (prvalues) are normally destroyed at the end of the **full-expression** in which they are created — typically the semicolon.

```cpp
std::string greeting = "Hello, " + name;  // temporary "Hello, " + name
// temporary is destroyed here (but it was moved/copied into greeting, so this is fine)
```

**Lifetime extension:** When a prvalue is directly bound to a reference, the temporary's lifetime is extended to match the reference:

```cpp
const std::string& ref = std::string("extended");
// temporary lives as long as ref — safe to use on subsequent lines
```

**When extension does NOT apply:**

```cpp
const char* ptr = std::string("temporary").c_str();
// temporary std::string destroyed at semicolon
// ptr is now a dangling pointer — UB to dereference
```

The `c_str()` call returns a `const char*` — a pointer, not a reference to the temporary. The temporary is not bound to a reference, so its lifetime is not extended.

Other cases where lifetime extension fails:
- Passing a temporary to a function parameter: the temporary lives until the function returns, but a stored reference or pointer to it dangles afterward.
- Storing a reference-to-temporary in a struct member: the temporary dies at the end of the full-expression, not when the struct is destroyed.
- Returning a reference to a local/temporary: always a dangling reference.

<details>
<summary>Deep dive: Lifetime extension in aggregate initialization (C++20)</summary>

C++20 clarified that lifetime extension applies when a temporary is bound to a reference member during aggregate initialization:

```cpp
struct S { const int& ref; };
S s = { 42 };  // temporary 42 has its lifetime extended to match s
```

Before C++20, this behaviour varied across compilers (the standard did not clearly specify aggregate lifetime extension). The C++20 standard makes this well-defined, but the pattern remains fragile — moving or copying the struct does not extend the temporary's lifetime further.

</details>

## Interview Patterns

Object lifetime questions are common in C++ interviews at quantitative firms because lifetime bugs are a major source of real-world crashes in trading systems.

**Common interview topics:**

1. **Member initialization order:** Given a class with an initializer list that doesn't match declaration order, predict the output or identify the bug. The key rule: declaration order determines initialization order, always.

2. **SIOF:** "You have two globals that depend on each other. How do you fix it?" The expected answer: Meyers' singleton (function-local static). Follow-up: "Is it thread-safe?" Yes, since C++11.

3. **Destruction order:** "These three RAII objects are constructed in this order. In what order are they destroyed?" Reverse of construction. Follow-up: "What if they are global objects in different files?" Unspecified — this is the destruction-order fiasco.

4. **Temporary lifetime:** "Is this code safe?" Show code that takes a `const char*` from a temporary string, or stores a reference to a temporary in a struct. The candidate must identify whether lifetime extension applies.

**How to communicate in an interview:**

- State the rule first ("members are initialized in declaration order"), then apply it to the specific code.
- For UB questions, cite the standard concept (SIOF, lifetime extension) rather than relying on what a particular compiler does.
- Mention the fix immediately after identifying the problem — interviewers value practical solutions, not just bug identification.
