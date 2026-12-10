Manual memory management with `new` and `delete` is the single largest source of bugs in C++ programs: leaks, double-frees, dangling pointers, and exception-unsafe code. RAII and smart pointers eliminate these problems by tying resource lifetime to object lifetime. Every C++ interview at a quantitative firm will test whether you understand ownership.

**Prerequisites:** Value categories and reference binding (`cpp-value-categories`). Familiarity with constructors and destructors.

## RAII: Resource Acquisition Is Initialization

**RAII** is an idiom where a constructor acquires a resource and the corresponding destructor releases it. The resource's lifetime is bound to the object's scope — when the object is destroyed (whether by leaving scope normally, by exception, or by explicit destruction), the resource is released.

```cpp
{
    std::ofstream file("data.csv");   // constructor opens the file
    file << "price,volume\n";
    // ... might throw ...
}   // destructor closes the file, even if an exception was thrown
```

RAII works because C++ guarantees that destructors run during stack unwinding. If an exception propagates through a scope, every local object with automatic storage duration has its destructor called in reverse order of construction. No `finally` block or manual cleanup is needed.

**Resources managed by RAII** in production C++:
- Memory (`unique_ptr`, `shared_ptr`)
- File handles (`std::fstream`, POSIX fd wrappers)
- Mutexes (`std::lock_guard`, `std::unique_lock`)
- Database connections, network sockets, GPU buffers

The pattern is always the same: acquire in constructor, release in destructor, prohibit or carefully define copying.

<details>
<summary>Deep dive: Why C++ uses RAII instead of garbage collection</summary>

Garbage-collected languages (Java, Python, C#) manage memory automatically but cannot guarantee *when* destructors (finalizers) run. A Java `FileInputStream` may not close its file descriptor until the GC collects it — which may be never if memory pressure is low. This forces programmers to use explicit `try-with-resources` or `finally` blocks for non-memory resources.

C++ destructors run at a deterministic, predictable point: the end of the enclosing scope (or when `delete` is called for heap objects). This determinism makes RAII suitable for *all* resources, not just memory. In low-latency systems, deterministic cleanup is critical — a leaked mutex or unclosed socket can stall an entire trading pipeline.

The trade-off: C++ programmers must think about ownership. RAII and smart pointers make this manageable, but the ownership model must be designed explicitly rather than delegated to a runtime.

</details>

## unique_ptr: Exclusive Ownership

`std::unique_ptr<T>` manages a heap-allocated `T` with exclusive ownership. Exactly one `unique_ptr` owns the resource at any time. When the `unique_ptr` is destroyed, it deletes the managed object.

```cpp
#include <memory>

auto widget = std::make_unique<Widget>(42);  // allocates Widget on the heap
widget->process();
// widget automatically deleted when it goes out of scope
```

**Key properties:**

- **Non-copyable.** `unique_ptr` deletes its copy constructor and copy assignment operator. This enforces exclusive ownership at compile time — if two `unique_ptr` instances could point to the same object, both would try to delete it.
- **Movable.** Ownership transfers via move: `auto other = std::move(widget);`. After the move, `widget` is guaranteed to be null.
- **Zero overhead.** `unique_ptr` with the default deleter has the same size as a raw pointer and generates identical machine code. There is no reference count, no control block, no indirection.

**`make_unique` vs `new`:**

```cpp
// Prefer this:
auto p = std::make_unique<int>(42);

// Over this:
std::unique_ptr<int> p(new int(42));
```

`make_unique` (C++14) is exception-safe in expressions like `f(make_unique<A>(), make_unique<B>())`. With raw `new`, if one allocation succeeds and the other throws before the first `unique_ptr` is constructed, the first allocation leaks.

**Custom deleters:**

```cpp
auto file_closer = [](FILE* f) { if (f) fclose(f); };
std::unique_ptr<FILE, decltype(file_closer)> fp(fopen("data.bin", "rb"), file_closer);
```

Custom deleters wrap C-style resources in RAII. The deleter type is part of the `unique_ptr` type, so a custom deleter changes the type (and may increase the size if the deleter is stateful).

<details>
<summary>Deep dive: unique_ptr for arrays</summary>

`std::unique_ptr<T[]>` manages dynamically allocated arrays. It calls `delete[]` instead of `delete` and provides `operator[]` instead of `operator*` and `operator->`.

```cpp
auto arr = std::make_unique<int[]>(100);  // 100 ints, value-initialized to 0
arr[0] = 42;
```

In practice, prefer `std::vector` over `unique_ptr<T[]>` unless you need a fixed-size buffer with no container overhead (rare, mostly in low-latency or embedded contexts).

</details>

## shared_ptr and weak_ptr: Shared Ownership

`std::shared_ptr<T>` allows multiple owners of the same object. The object is destroyed when the last `shared_ptr` owning it is destroyed or reset. Ownership is tracked via a **control block** containing a strong reference count and a weak reference count.

```cpp
auto sp1 = std::make_shared<Widget>(42);
auto sp2 = sp1;          // reference count: 2
sp1.reset();             // reference count: 1
// sp2 still valid; Widget destroyed when sp2 goes out of scope
```

**Cost of `shared_ptr`:**
- Size: two pointers (one to the managed object, one to the control block).
- Each copy/destruction performs an atomic increment/decrement of the reference count. On x86-64, this is a `lock xadd` instruction — fast but not free, and not suitable for the hottest inner loops in latency-sensitive code.

**`weak_ptr`: non-owning observer**

`std::weak_ptr<T>` holds a reference to the control block without contributing to the strong count. It can observe whether the managed object is still alive and temporarily promote to a `shared_ptr` via `lock()`.

```cpp
std::weak_ptr<Widget> observer = sp1;

if (auto locked = observer.lock()) {
    // Widget is alive — locked is a valid shared_ptr
    locked->process();
} else {
    // Widget has been destroyed
}
```

**Primary use case:** breaking reference cycles. If two objects hold `shared_ptr` to each other, neither reference count reaches zero and both leak. Making one direction a `weak_ptr` breaks the cycle.

**`make_shared` allocation:**

`make_shared<T>(args...)` typically allocates the `T` object and the control block in a single allocation (this is a quality-of-implementation optimisation, not mandated by the standard, but all major implementations do it), reducing allocator calls from 2 to 1 and improving cache locality. The trade-off: the entire allocation (object + control block) persists until both the strong count and weak count reach zero. With separate allocation (`shared_ptr<T>(new T(...))`), the object memory is freed when the strong count reaches zero, even if weak references remain.

<details>
<summary>Deep dive: Thread safety of shared_ptr</summary>

The reference count operations in `shared_ptr` are atomic — multiple threads can safely copy, assign, and destroy `shared_ptr` instances that share the same control block. However, **the managed object itself is not protected**. Concurrent reads and writes to `*sp` require external synchronization (a mutex or atomic operations on the managed data).

A common misconception: "shared_ptr is thread-safe." It is thread-safe *for the smart pointer operations* (copy, reset, destructor), not for the pointed-to object.

In C++20, `std::atomic<std::shared_ptr<T>>` provides atomic load/store/exchange on the pointer itself, useful for lock-free data structures that swap shared ownership.

</details>

## Ownership Patterns

### Factory functions returning `unique_ptr`

The standard pattern for functions that create objects:

```cpp
std::unique_ptr<Connection> create_connection(const Config& cfg) {
    auto conn = std::make_unique<Connection>(cfg.host, cfg.port);
    conn->authenticate(cfg.credentials);
    return conn;  // move on return (NRVO or implicit move)
}
```

The caller decides whether to keep exclusive ownership or convert to `shared_ptr`:

```cpp
auto exclusive = create_connection(cfg);               // unique_ptr
std::shared_ptr<Connection> shared = create_connection(cfg);  // implicit conversion
```

`unique_ptr` implicitly converts to `shared_ptr` (but not the reverse), so returning `unique_ptr` from factories is the most flexible choice.

### Sink parameters

A function that takes ownership of a resource:

```cpp
void register_handler(std::unique_ptr<Handler> handler) {
    handlers_.push_back(std::move(handler));
}
```

The `unique_ptr` parameter communicates ownership transfer in the type system. The caller must `std::move` the argument, making the transfer explicit at the call site.

### Non-owning observers

Functions that use but do not own a resource take raw pointers or references:

```cpp
void process(const Widget& w);     // non-owning, never null
void process(const Widget* w);     // non-owning, possibly null
```

Raw pointers as function parameters are not anti-patterns — they express "borrow, do not own." The caller retains ownership and guarantees the object outlives the call.

<details>
<summary>Deep dive: The Core Guidelines on ownership</summary>

The C++ Core Guidelines (maintained by Stroustrup and Sutter) codify these patterns:

- **R.20:** Use `unique_ptr` to represent exclusive ownership.
- **R.21:** Prefer `unique_ptr` over `shared_ptr` unless you need shared ownership.
- **R.24:** Use `weak_ptr` to break cycles of `shared_ptr`.
- **R.30:** Take smart pointers as parameters only to express lifetime semantics.
- **F.7:** For general use, take `T*` or `T&` arguments rather than smart pointers.

The last point is counterintuitive: a function that processes a Widget should take `Widget&`, not `unique_ptr<Widget>&`, unless it needs to reseat or transfer ownership. Smart pointer parameters should communicate ownership intent, not just "this came from the heap."

</details>

## Interview Patterns

Smart pointer questions are among the most common C++ interview topics at quantitative firms. Interviewers test both conceptual understanding and the ability to write correct code under pressure.

### "When would you use each smart pointer?"

The standard answer framework:

| Pointer | Ownership | When to use |
|---------|-----------|-------------|
| `unique_ptr` | Exclusive | Default choice. One owner, deterministic lifetime. |
| `shared_ptr` | Shared | Multiple owners with independent lifetimes. |
| `weak_ptr` | None (observer) | Breaking cycles, caches, optional references to shared objects. |
| Raw `T*` | None (observer) | Function parameters, non-owning members when lifetime is guaranteed. |

### Common traps

1. **Constructing `shared_ptr` from the same raw pointer twice.** Creates two independent control blocks — double-free on destruction.
2. **Circular `shared_ptr` references.** Neither count reaches zero — memory leak. Break with `weak_ptr`.
3. **Storing `this` in a `shared_ptr`.** Use `std::enable_shared_from_this` to get a `shared_ptr` from `this` safely.
4. **Using `shared_ptr` where `unique_ptr` suffices.** Adds unnecessary atomic reference counting overhead. In latency-sensitive code, this matters.
5. **Forgetting that `shared_ptr` thread safety applies to the pointer, not the pointed-to object.** Concurrent access to the managed object still requires synchronization.

### Follow-up questions interviewers ask

- "What is the size of a `unique_ptr`? A `shared_ptr`?" (One pointer; two pointers.)
- "What does `make_shared` do differently from `shared_ptr(new T(...))`?" (Single allocation.)
- "Can you move a `shared_ptr`?" (Yes — the moved-from `shared_ptr` becomes null, no atomic operation needed because the count doesn't change.)
- "What happens if a `shared_ptr` destructor throws?" (Undefined behavior — destructors must be `noexcept`.)
