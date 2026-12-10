Understanding where objects live in memory — on the stack or the heap — is fundamental to writing correct and efficient C++. The allocation strategy determines performance characteristics, lifetime semantics, and failure modes. This lesson covers both mechanisms, their trade-offs, and the optimizations that C++ implementations use to minimize allocation overhead.

**Prerequisites:** Understanding of RAII and smart pointers (`cpp-raii-and-smart-pointers`). Basic familiarity with pointers and references.

## Stack Allocation

The **stack** (or call stack) is a contiguous region of memory that grows and shrinks as functions are called and return. Each function call pushes a **stack frame** containing the return address, saved registers, and local variables. When the function returns, the frame is popped.

```
High addresses
┌───────────────────┐
│  main() frame      │  local variables of main
├───────────────────┤
│  processOrder()    │  return addr + locals
├───────────────────┤
│  validateFill()    │  return addr + locals  ← stack pointer (SP)
└───────────────────┘
Low addresses (stack grows downward on x86-64)
```

Stack allocation is a single instruction: the compiler decrements the stack pointer by the total size of local variables at function entry. No allocator, no search, no lock. Deallocation is equally trivial — the stack pointer is restored to its previous value on function return.

```cpp
void process() {
    int count = 0;           // 4 bytes on the stack
    double prices[100];      // 800 bytes on the stack
    std::array<char, 64> buf; // 64 bytes on the stack
    // All freed when process() returns — no delete, no free
}
```

**Stack overflow** occurs when the stack pointer exceeds the allocated stack region. The default main-thread stack size is typically 8 MB on Linux (`ulimit -s` default) and 1–8 MB on other platforms; secondary threads commonly default to 1–2 MB. Deep recursion or large stack-allocated arrays are the common causes.

<details>
<summary>Deep dive: Stack frame layout on x86-64</summary>

On x86-64 (System V ABI), a typical stack frame contains:

1. **Return address** (8 bytes) — pushed by the `call` instruction.
2. **Saved base pointer** (`rbp`, 8 bytes) — if frame pointers are enabled.
3. **Local variables** — laid out by the compiler, often reordered for alignment.
4. **Spilled registers** — when the compiler runs out of registers.
5. **Red zone** (128 bytes below SP) — usable by leaf functions without adjusting SP.

The compiler emits a **function prologue** (`push rbp; mov rbp, rsp; sub rsp, N`) and **epilogue** (`mov rsp, rbp; pop rbp; ret`) to manage the frame. With `-fomit-frame-pointer` (the default at `-O2`), the base pointer is not saved, freeing `rbp` for general use.

Stack canaries (`-fstack-protector`) place a random value between local variables and the return address. A corrupted canary on function return indicates a buffer overflow and triggers an abort.

</details>

## Heap Allocation

The **heap** (or free store) is a region of memory managed by an allocator. Unlike the stack, heap memory is explicitly requested and released. Objects on the heap can outlive the function that created them.

In C++, heap allocation uses `new`/`delete` (which call `operator new`/`operator delete`, typically delegating to `malloc`/`free`):

```cpp
Widget* w = new Widget(42);  // allocate + construct
// ... use w ...
delete w;                     // destruct + deallocate
```

The allocator maintains a **free list** — a data structure tracking available memory blocks. When `malloc(n)` is called, the allocator searches for a block of at least `n` bytes. When `free(p)` is called, the block is returned to the free list.

**Fragmentation** occurs when the free list contains many small blocks but no single block large enough to satisfy a request. External fragmentation wastes memory without reducing the logical allocation count.

```
Before:   [USED][FREE 32B][USED][FREE 64B][USED][FREE 16B]
Request:  malloc(80) → fails despite 112 bytes total free
```

<details>
<summary>Deep dive: Allocator internals — size classes and thread caches</summary>

Modern allocators (jemalloc, tcmalloc, mimalloc) address fragmentation and contention with two key techniques:

**Size classes:** Instead of a single free list, the allocator maintains separate free lists for common sizes (8, 16, 32, 64, 128, 256, ... bytes). A request for 20 bytes is rounded up to 32 and served from the 32-byte class. This eliminates external fragmentation within a size class at the cost of internal fragmentation (wasted bytes within a block).

**Thread-local caches:** Each thread maintains a private cache of recently freed blocks per size class. Allocations from the thread cache require no locking — just a pointer swap. When the cache is empty, it refills from a shared central heap (which does require synchronization). This reduces lock contention from one lock per `malloc` to one lock per cache refill (amortized over many allocations).

jemalloc further uses **arenas** — independent heaps assigned to threads via round-robin or hashing — to reduce contention on the central heap.

The implication for latency-sensitive code: even "fast" allocators have variable latency. A `malloc` call that hits the thread cache completes in ~20 ns. A call that must refill the cache or request pages from the OS via `mmap`/`sbrk` can take 1–10 µs. This variance is why trading systems avoid heap allocation on the critical path.

</details>

## Stack vs Heap Trade-offs

| Property | Stack | Heap |
|----------|-------|------|
| Allocation cost | ~1 ns (stack pointer adjustment) | ~50–300 ns (allocator search) |
| Deallocation cost | ~0 ns (implicit on return) | ~50–300 ns (`free`/`operator delete`) |
| Lifetime | Automatic — tied to enclosing scope | Manual — until explicitly freed |
| Size limit | Typically 1–8 MB per thread | Limited by virtual memory (many GB) |
| Fragmentation | None | External and internal fragmentation possible |
| Cache behaviour | Excellent — recently used stack memory is hot in L1 | Variable — heap objects may be scattered |
| Thread safety | Inherently thread-local | Allocator must handle concurrent access |

**Choose stack when:**
- The object's lifetime matches a function scope.
- The object's size is known at compile time and fits comfortably on the stack.
- Performance is critical (hot loop, latency-sensitive path).

**Choose heap when:**
- The object must outlive its creating scope (factory functions, container elements, shared ownership).
- The object's size is determined at runtime (dynamic arrays, variable-length input).
- The object is too large for the stack (megabyte-scale buffers).

A common interview mistake: assuming that all `std::vector` or `std::string` objects are "on the heap." The vector/string *object* itself (a small struct with a pointer, size, and capacity) is typically on the stack. Only the *managed buffer* (the actual elements) is heap-allocated. With SSO (see below), even the buffer may be on the stack.

<details>
<summary>Deep dive: std::vector memory layout</summary>

A `std::vector<int>` on the stack typically occupies 24 bytes (three pointers or a pointer + two `size_t` values): a pointer to the heap-allocated element buffer, the current size, and the capacity. The elements themselves live on the heap.

```
Stack:                     Heap:
┌─────────────────┐       ┌─────────────────────────┐
│ data* ──────────────────▶│ 10 │ 20 │ 30 │ 40 │ .. │
│ size = 4        │       └─────────────────────────┘
│ capacity = 8    │
└─────────────────┘
```

When the vector goes out of scope, its destructor frees the heap buffer. This is RAII in action: the stack-allocated vector object manages a heap-allocated resource.

</details>

## Allocation Optimizations

### Small String Optimization (SSO)

`std::string` typically stores short strings directly inside the object itself, avoiding heap allocation entirely. The internal layout uses the space normally reserved for the heap pointer, size, and capacity fields as a character buffer.

```
Heap-allocated string (long):        SSO string (short):
┌──────────────────┐                 ┌──────────────────┐
│ data* → heap buf │                 │ "hello\0_______" │
│ size = 50        │                 │ size = 5 | flag  │
│ capacity = 64    │                 │                  │
└──────────────────┘                 └──────────────────┘
```

The SSO threshold varies by standard library implementation (not standardised): typically 15 bytes on GCC libstdc++ and MSVC, 22 bytes on Clang libc++. Strings at or below this length incur zero heap allocation — construction is a `memcpy` into the object's inline buffer.

### Small Buffer Optimization (SBO)

The same technique generalizes to other types. `std::function` stores small callable objects (up to ~16–32 bytes, varies by implementation) inline to avoid heap allocation. `std::any`, `std::variant`, and `boost::small_vector` use similar strategies.

### Placement New

Placement `new` constructs an object at a specific memory address without allocating:

```cpp
alignas(Widget) char buffer[sizeof(Widget)];
Widget* w = new (buffer) Widget(42);  // construct in pre-allocated memory
// ... use w ...
w->~Widget();  // must call destructor explicitly — do NOT use delete
```

Placement new is essential for arena allocation, memory pools, and containers that pre-allocate raw memory and construct elements on demand (`std::vector` uses it internally).

### Arena Allocation

An arena pre-allocates a large memory block and serves allocations by advancing a pointer (bump allocation). Individual objects cannot be freed; the entire arena is reset or destroyed at once.

```cpp
class Arena {
    char* buffer;
    char* current;
    char* end;
public:
    Arena(size_t size) : buffer(new char[size]), current(buffer), end(buffer + size) {}
    ~Arena() { delete[] buffer; }

    void* allocate(size_t n, size_t align) {
        current = reinterpret_cast<char*>(
            (reinterpret_cast<uintptr_t>(current) + align - 1) & ~(align - 1));
        if (current + n > end) throw std::bad_alloc();
        void* result = current;
        current += n;
        return result;
    }
    void reset() { current = buffer; }  // "free" everything at once
};
```

Arena allocation is ~1 ns per allocation (a pointer increment) with zero fragmentation. It is used in database query engines (per-query arena), web servers (per-request arena), and trading systems (per-order arena) where all objects created during an operation are discarded together.

## Interview Patterns

Allocation strategy questions appear frequently in systems and C++ interviews, particularly at trading firms and infrastructure companies.

**Common questions:**
- "What is the difference between stack and heap allocation?" — Cover the trade-off table: cost, lifetime, size limits, fragmentation.
- "When would you allocate on the heap?" — Lifetime beyond scope, runtime-determined size, objects too large for the stack.
- "How would you eliminate allocation overhead in a hot path?" — Stack allocation, `std::array`, SSO/SBO, arena allocation, object pooling, pre-allocated buffers.
- "What is Small String Optimization?" — Inline storage for short strings, threshold varies by standard library (typically 15–22 bytes), zero heap allocation for strings under the threshold.

**Low-latency interview emphasis:**
- Heap allocation has non-deterministic latency: thread cache hits are fast (~20 ns), but refills and OS page faults can take microseconds.
- In ultra-low-latency systems (HFT), the critical path avoids all heap allocation. Data structures are pre-allocated or use stack/arena allocation.
- `std::vector::reserve()` eliminates reallocations but still requires one initial `malloc`. `std::array` or `boost::static_vector` avoid even that.
- Memory pools recycle fixed-size objects without returning them to the general allocator, eliminating both allocation cost and fragmentation.

**Communicating during interviews:**
- State the allocation model explicitly: "This object has automatic storage duration — typically stack-allocated and reclaimed when the function returns." (Storage duration is a standard concept; stack/heap are implementation details, though nearly universal.)
- Justify heap allocation: "I'm using `make_unique` here because the object must be returned to the caller and outlive this scope."
- When asked about optimization: "On the critical path, I'd replace this `vector` with a `static_vector` or `std::array` with a bounded maximum size to eliminate heap allocation entirely."
