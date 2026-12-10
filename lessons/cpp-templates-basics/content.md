Templates are the foundation of generic programming in C++. Unlike Java generics (type erasure) or C# generics (JIT reification), C++ templates are a compile-time code generation mechanism: the compiler produces a separate, fully optimized function or class for each unique set of template arguments.

**Prerequisites:** Familiarity with C++ functions, classes, and polymorphism (virtual functions, inheritance). Understanding of `cpp-static-dynamic-polymorphism` — templates are the static polymorphism mechanism.

## Function Templates

A function template defines a family of functions parameterized by one or more types (or values).

```cpp
template <typename T>
T myMax(T a, T b) {
    return (a > b) ? a : b;
}

int main() {
    myMax(3, 7);       // deduces T = int
    myMax(3.14, 2.71); // deduces T = double
    myMax<int>(3.9, 2); // explicit: T = int, 3.9 truncated to 3
}
```

**Template instantiation** occurs when the compiler generates a concrete function for a specific set of arguments. `myMax<int>` and `myMax<double>` are two separate functions in the compiled binary. This is why the compiler needs the full definition at the point of use — it cannot instantiate a function from a declaration alone.

**Overload resolution with templates:** When a call matches both a template and a non-template function, the non-template function wins if the match quality is equal. This is called the "more specialized" rule — a non-template function is considered more specialized than any template instantiation.

```cpp
template <typename T>
void print(T val) { /* generic */ }

void print(int val) { /* int-specific */ }

print(42);   // calls non-template print(int)
print(42.0); // calls template print<double>
```

<details>
<summary>Deep dive: Two-phase name lookup</summary>

Template compilation happens in two phases:

**Phase 1 (definition time):** The compiler parses the template and checks non-dependent names — names that do not depend on template parameters. Syntax errors and references to undeclared non-dependent names are caught here.

**Phase 2 (instantiation time):** When the template is used with concrete arguments, the compiler substitutes the arguments and resolves dependent names — names that depend on template parameters. Type mismatches, missing members, and other semantic errors are caught here.

```cpp
template <typename T>
void f(T x) {
    undeclared();  // error in phase 1: not dependent on T
    x.foo();       // checked in phase 2: depends on T
}
```

This two-phase model is why some template errors appear at the point of definition and others only when the template is instantiated with a particular type.

</details>

## Class Templates

A class template defines a family of classes. Member functions are themselves implicitly function templates.

```cpp
template <typename T>
class Stack {
    std::vector<T> data;
public:
    void push(const T& val) { data.push_back(val); }
    void pop()              { data.pop_back(); }
    const T& top() const    { return data.back(); }
    bool empty() const      { return data.empty(); }
};

Stack<int> si;
si.push(42);

Stack<std::string> ss;
ss.push("hello");
```

**Dependent names:** Inside a class template, names that depend on a template parameter are ambiguous — the compiler cannot know whether they refer to types, values, or templates until the parameter is substituted.

```cpp
template <typename T>
void example() {
    // Error: compiler assumes Container<T>::value_type is a value
    // Container<T>::value_type v{};

    // Fix: typename tells the compiler it's a type
    typename Container<T>::value_type v{};
}
```

The `typename` disambiguator is required whenever a dependent qualified name is used as a type. C++20 relaxes this requirement in many common contexts (e.g., return types, `using` declarations), but the explicit `typename` is always correct and clearer.

<details>
<summary>Deep dive: Member functions are only instantiated when used</summary>

A class template's member functions are instantiated individually, only when called. If a member function contains code that would not compile for a particular template argument, but that member is never called with that argument, no error occurs.

```cpp
template <typename T>
class Wrapper {
    T val;
public:
    Wrapper(T v) : val(v) {}
    void print() { std::cout << val; }  // requires operator<<
    T get() { return val; }
};

struct NoPrint {};
Wrapper<NoPrint> w{NoPrint{}};
w.get();    // OK: print() is never instantiated
// w.print(); // would fail: NoPrint has no operator<<
```

This lazy instantiation is a feature: it allows class templates to work with types that satisfy only the subset of requirements actually used.

</details>

## Template Specialization

Specialization allows providing alternative implementations for specific template arguments.

### Full (explicit) specialization

Provides a complete alternative implementation for one specific set of arguments:

```cpp
template <typename T>
struct Traits {
    static constexpr bool is_integral = false;
};

template <>
struct Traits<int> {
    static constexpr bool is_integral = true;
};
```

### Partial specialization (class templates only)

Provides an alternative for a family of arguments matching a pattern:

```cpp
// Primary template
template <typename T>
struct RemovePointer { using type = T; };

// Partial specialization: matches any pointer type
template <typename T>
struct RemovePointer<T*> { using type = T; };

RemovePointer<int>::type   // int (primary)
RemovePointer<int*>::type  // int (partial spec, T=int)
RemovePointer<int**>::type // int* (partial spec, T=int*)
```

The compiler selects the most specialized matching template. If two partial specializations match equally well, the program is ill-formed (ambiguous).

**Function templates cannot be partially specialized.** The standard does not define the syntax. Use overloading instead:

```cpp
// Instead of partial specialization, overload for pointers:
template <typename T>
void process(T val)  { /* general */ }

template <typename T>
void process(T* ptr) { /* pointer overload */ }
```

<details>
<summary>Deep dive: Why function template specialization is dangerous</summary>

Herb Sutter's classic article "Why Not Specialize Function Templates?" explains the interaction between overload resolution and specialization. Overload resolution considers only base (primary) templates and non-template functions — it never directly sees specializations. After selecting the best base template, the compiler checks for a matching specialization of that template.

This means a specialization of one base template can be silently ignored if a different base template is a better overload match:

```cpp
template <typename T> void f(T)  { /* A */ }  // base #1
template <>           void f(int*){ /* B */ }  // spec of #1

template <typename T> void f(T*) { /* C */ }  // base #2

f((int*)nullptr); // calls C, not B!
```

Overload resolution picks base #2 (f(T*) with T=int) over base #1 (f(T) with T=int*). The specialization B belongs to base #1, which was not selected. The fix: use an overload (`void f(int*)`) or specialize base #2 instead.

</details>

## Template Argument Deduction

The compiler can often determine template arguments from the function call arguments without explicit specification.

**Basic deduction rules:**

```cpp
template <typename T>
void f(T x);

f(42);        // T = int
f(42.0);      // T = double
f("hello");   // T = const char*  (array decays to pointer)
```

```cpp
template <typename T>
void g(const T& x);

int arr[5];
g(arr);       // T = int[5]  (reference prevents decay)
```

Deduction does not perform implicit conversions (except array-to-pointer and function-to-pointer decay). If two parameters deduce the same template parameter to different types, the call is ambiguous:

```cpp
template <typename T>
T myMax(T a, T b);

myMax(3, 2.5); // error: T deduced as both int and double
myMax<double>(3, 2.5); // OK: explicit, 3 converts to double
```

### Class Template Argument Deduction (CTAD) — C++17

Before C++17, class template arguments had to be specified explicitly. CTAD allows the compiler to deduce them from constructor arguments:

```cpp
std::pair p{1, 2.0};        // deduces pair<int, double>
std::vector v{1, 2, 3};     // deduces vector<int>
std::optional opt{42};       // deduces optional<int>
```

For user-defined types, the compiler generates implicit deduction guides from constructors. Explicit deduction guides handle cases where the implicit ones are wrong:

```cpp
template <typename T>
struct Wrapper {
    T value;
    Wrapper(T v) : value(v) {}
};

// Implicit guide deduces Wrapper<const char*> from "hello"
// Explicit guide to prefer std::string:
Wrapper(const char*) -> Wrapper<std::string>;

Wrapper w{"hello"}; // Wrapper<std::string>, not Wrapper<const char*>
```

<details>
<summary>Deep dive: Non-type template parameters</summary>

Templates can also be parameterized by values, not just types:

```cpp
template <typename T, int N>
struct Array {
    T data[N];
    constexpr int size() const { return N; }
};

Array<double, 100> arr; // stack-allocated array of 100 doubles
```

C++20 expanded non-type template parameters to accept floating-point types, class types with public members, and more. This enables compile-time strings and fixed-point types as template parameters:

```cpp
// C++20: floating-point NTTP
template <double Factor>
double scale(double x) { return x * Factor; }

scale<2.5>(10.0); // 25.0, with Factor baked in at compile time
```

</details>

## Interview Patterns

Templates are a frequent topic in C++ interviews, particularly at quantitative firms and systems companies.

### Common interview questions

1. **"Explain the difference between templates and generics."** Templates generate separate code per instantiation at compile time (C++). Generics use type erasure with a single implementation at runtime (Java) or JIT-specialized code (C#). Templates enable full optimization per type; generics trade this for smaller binary size and faster compilation.

2. **"Why can't you put template definitions in .cpp files?"** The compiler needs the full template definition at the point of instantiation to generate code. If the definition is in a separate .cpp file, the compiler processing the calling TU does not see it. Solutions: define in headers, use explicit instantiation, or use C++20 modules.

3. **"What is SFINAE?"** Substitution Failure Is Not An Error. When template argument substitution fails during overload resolution, the template is silently removed from the candidate set rather than causing a compilation error. This enables compile-time overload selection based on type properties — the foundation for `std::enable_if` and C++20 concepts.

4. **"When should you use templates vs virtual functions?"** Templates: when types are known at compile time, performance is critical (no virtual dispatch overhead, enables inlining), or the interface varies by type (different return types, different number of parameters). Virtual functions: when types are determined at runtime (plugin systems, heterogeneous collections), or compile-time dependencies should be minimized.

### Common mistakes

- **Forgetting `typename` for dependent types** — produces confusing error messages about unexpected tokens.
- **Specializing function templates instead of overloading** — leads to surprising dispatch behavior (the Sutter article).
- **Assuming template instantiation is free** — each instantiation generates code. Heavy template use (especially with `std::` containers of many types) can significantly increase binary size and compile time.
- **Separating declaration from definition across TUs** without explicit instantiation — causes linker errors that may be hard to diagnose.
