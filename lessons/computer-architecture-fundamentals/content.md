Understanding computer architecture is essential for writing performant code and reasoning about algorithm behavior on real hardware. The gap between theoretical complexity and actual runtime is often explained by cache effects, branch prediction, and memory access patterns — concepts that interviewers at performance-sensitive companies (trading firms, game studios, systems companies) regularly test.

**Prerequisites:** Basic understanding of arrays and memory layout.

## CPU Basics

A modern CPU core executes instructions through a pipeline of stages:

1. **Fetch:** Read the next instruction from memory (instruction cache).
2. **Decode:** Determine what operation the instruction performs.
3. **Execute:** Perform the operation in the ALU (Arithmetic Logic Unit) or other functional unit.
4. **Memory access:** Read from or write to data memory/cache if needed.
5. **Write back:** Store the result in a register.

**Registers** are the fastest storage, located inside the CPU core. A modern x86-64 processor has 16 general-purpose 64-bit registers (RAX, RBX, ..., R15), plus vector registers (SSE/AVX: 128–512 bits each) for SIMD operations, and special-purpose registers (instruction pointer, flags, segment registers).

The CPU clock determines the rate of instruction processing. A 4 GHz processor has a 0.25 ns cycle time. Modern CPUs can execute multiple instructions per cycle (superscalar execution) and reorder instructions to maximize throughput (out-of-order execution).

<details>
<summary>Deep dive: Instruction-level parallelism</summary>

Modern CPUs achieve throughput of 2–6 instructions per cycle through several techniques:

- **Pipelining:** Different instructions occupy different pipeline stages simultaneously, like an assembly line.
- **Superscalar execution:** Multiple functional units (ALUs, load/store units) operate in parallel on independent instructions.
- **Out-of-order execution:** The CPU reorders instructions to fill pipeline bubbles, executing ready instructions while waiting for data from memory.
- **Speculative execution:** The CPU predicts branch outcomes and executes ahead speculatively, discarding results if the prediction was wrong.

These mechanisms are largely invisible to the programmer but explain why instruction count alone does not predict performance — data dependencies and memory latency matter more than raw instruction count.

</details>

## The Memory Hierarchy

No single memory technology is both fast and large. The memory hierarchy solves this by layering progressively larger but slower storage levels:

| Level | Capacity (typical) | Latency | Managed by |
|-------|-------------------|---------|-----------|
| Registers | ~1 KB | ~0.3 ns (1 cycle) | Compiler |
| L1 cache | 32–64 KB per core | ~1 ns (4 cycles) | Hardware |
| L2 cache | 256 KB – 1 MB per core | ~4 ns (12 cycles) | Hardware |
| L3 cache | 4–32 MB (shared) | ~10 ns (30 cycles) | Hardware |
| RAM (DRAM) | 8–128 GB | ~60–100 ns | OS + Hardware |
| SSD | 256 GB – 4 TB | ~10–100 μs | OS |
| HDD | 1–20 TB | ~5–10 ms | OS |

**Key insight:** The latency gap between L1 cache and RAM is roughly 100×. An algorithm that fits its working set in L1 cache runs dramatically faster than one that repeatedly accesses RAM — even if both perform the same number of operations.

The hierarchy works because of **locality of reference**: programs tend to access the same data (temporal locality) and nearby data (spatial locality) repeatedly. Caches exploit this by keeping recently and nearby accessed data close to the CPU.

<details>
<summary>Deep dive: Cache sizing and associativity</summary>

Caches are organized as sets of cache lines. **Associativity** determines how many lines compete for the same set:

- **Direct-mapped (1-way):** Each memory address maps to exactly one cache line. Fast lookup but high conflict miss rate.
- **N-way set-associative:** Each address can reside in any of N lines within its set. Typical L1 is 8-way, L2 is 8–16-way.
- **Fully associative:** Any line can hold any address. Only practical for very small caches (e.g., TLB).

L1 caches are split into separate instruction (L1i) and data (L1d) caches to allow simultaneous fetch and data access. L2 and L3 are unified (hold both instructions and data).

Modern L3 caches use an inclusive or non-inclusive policy relative to L1/L2. Intel's recent architectures use a non-inclusive L3 (a line can be in L1 without being in L3), which maximizes effective cache capacity.

</details>

## Cache Lines and Locality

The CPU does not fetch individual bytes from memory. It loads **cache lines** — typically 64 bytes — at a time. This design exploits spatial locality: when one element is accessed, nearby elements are likely needed soon.

**Spatial locality:** Accessing data that is physically close in memory. Sequential array traversal is the best case — one cache miss loads 16 four-byte integers (or 8 eight-byte values), and the next 15 (or 7) accesses are free cache hits.

**Temporal locality:** Accessing the same data repeatedly within a short time window. Loops that reuse a small working set benefit from temporal locality — the data stays in cache across iterations.

```cpp
// Excellent spatial locality: stride 1
int sum = 0;
for (int i = 0; i < n; i++)
    sum += arr[i];  // 1 miss per 16 ints

// Poor spatial locality: stride n (column traversal of row-major 2D array)
int sum = 0;
for (int j = 0; j < cols; j++)
    for (int i = 0; i < rows; i++)
        sum += matrix[i][j];  // ~1 miss per access
```

**Cache miss types:**
- **Compulsory (cold) miss:** First access to a cache line. Unavoidable.
- **Capacity miss:** The working set exceeds the cache size; lines are evicted and later needed again.
- **Conflict miss:** Two addresses map to the same cache set, evicting each other (depends on associativity).

<details>
<summary>Deep dive: Prefetching</summary>

Modern CPUs have hardware prefetchers that detect sequential and strided access patterns and load cache lines before they are requested. This hides memory latency for predictable access patterns.

**Hardware prefetching works for:**
- Sequential access (stride 1) — detected after 2–3 sequential misses.
- Constant-stride access — some prefetchers detect strides up to 2 KB.

**Hardware prefetching fails for:**
- Random access (pointer chasing in linked lists, hash table probing).
- Data-dependent access patterns (following a computed index).

Software prefetch instructions (`__builtin_prefetch` in GCC/Clang, `_mm_prefetch` in MSVC) can hint the CPU to load data ahead of time, but they are rarely needed — the hardware prefetcher handles most sequential patterns, and manual prefetching risks cache pollution.

</details>

## Branch Prediction

Modern CPUs execute instructions speculatively — they predict the outcome of conditional branches and begin executing the predicted path before the branch is resolved. If the prediction is correct, execution continues without delay. If wrong, the pipeline is flushed and restarted from the correct path, costing 10–20 cycles.

**Branch predictor types:**
- **Static prediction:** Assume backward branches (loops) are taken, forward branches are not taken. Used as a fallback.
- **Dynamic prediction:** Track the history of each branch's outcomes. Modern predictors (TAGE, perceptron-based) achieve >95% accuracy on typical code.

**When branch prediction matters:**
- Tight loops with data-dependent branches (e.g., filtering, searching).
- Code with many conditional checks on unpredictable data.
- It does NOT matter for predictable branches (loop counters, constant conditions).

The classic example: processing a sorted vs unsorted array. With sorted data, a threshold comparison like `if (x > 128)` produces a predictable pattern (all false, then all true). With random data, the branch is ~50% unpredictable.

```cpp
// Sorted: branch predictor achieves ~99% accuracy
// Unsorted: ~50% misprediction rate → 10-20 cycle penalty per miss
for (int i = 0; i < n; i++) {
    if (data[i] >= 128)
        sum += data[i];
}
```

**Branchless alternatives** eliminate misprediction entirely:

```cpp
// Branchless: no branch predictor involvement
for (int i = 0; i < n; i++) {
    int t = (data[i] - 128) >> 31;  // 0 if data[i]>=128, -1 otherwise
    sum += ~t & data[i];
}
```

<details>
<summary>Deep dive: Branch target prediction</summary>

Indirect branches (function pointers, virtual method calls, switch statements) have a second prediction problem: the branch target address is unknown until the branch is resolved. The Branch Target Buffer (BTB) caches recent branch targets. Virtual dispatch is expensive partly because each call site may jump to a different implementation, polluting the BTB.

This is one reason why devirtualization (replacing virtual calls with direct calls when the concrete type is known) is a valuable compiler optimization, and why data-oriented design (processing homogeneous arrays) outperforms polymorphic object hierarchies in hot loops.

</details>

## Cache-Friendly Code Patterns

### Pattern 1: Sequential access

Traverse arrays linearly. Avoid random index patterns, pointer chasing, and stride > 1 when possible.

```python
# Cache-friendly: sequential read
total = sum(arr)

# Cache-unfriendly: random access
import random
indices = list(range(len(arr)))
random.shuffle(indices)
total = sum(arr[i] for i in indices)
```

### Pattern 2: Loop tiling (blocking)

Process data in cache-sized blocks to maximize temporal locality. Classic application: matrix multiplication.

```python
# Naive matrix multiply: poor locality in B access
def matmul_naive(A, B, C, n):
    for i in range(n):
        for j in range(n):
            for k in range(n):
                C[i][j] += A[i][k] * B[k][j]  # B[k][j] strides across rows

# Tiled: B block stays in cache across iterations
def matmul_tiled(A, B, C, n, block=64):
    for ii in range(0, n, block):
        for jj in range(0, n, block):
            for kk in range(0, n, block):
                for i in range(ii, min(ii+block, n)):
                    for j in range(jj, min(jj+block, n)):
                        for k in range(kk, min(kk+block, n)):
                            C[i][j] += A[i][k] * B[k][j]
```

### Pattern 3: Structure of Arrays (SoA)

When processing only some fields of many objects, separate arrays per field pack more useful data per cache line.

```cpp
// Array of Structs (AoS) — wastes cache on unused fields
struct Particle { float x, y, z, mass, charge, temperature; };
Particle particles[N];
// Summing x loads 24 bytes per particle but uses only 4

// Structure of Arrays (SoA) — cache-efficient for single-field access
struct Particles {
    float x[N], y[N], z[N], mass[N], charge[N], temperature[N];
};
// Summing x: 16 floats per cache line, all useful
```

### Pattern 4: Avoid linked data structures in hot paths

Linked lists, trees with pointer-based nodes, and hash maps with separate chaining scatter data across memory. For hot paths, prefer array-based alternatives (e.g., array-based heap vs pointer-based tree).

## Impact on Algorithm Performance

Theoretical complexity (Big-O) measures operations as a function of input size. Real performance also depends on:

1. **Cache behavior:** An O(n log n) algorithm with good locality can outperform an O(n) algorithm with poor locality for practical n.

2. **Branch prediction:** Algorithms with data-dependent branches on random data pay a branch misprediction penalty. Branchless alternatives (CMOV, arithmetic masking) can be faster despite more instructions.

3. **Memory bandwidth:** When computation is cheap (summing an array), the bottleneck is how fast data can be loaded from memory. Multiple cores can increase effective bandwidth.

4. **SIMD (Single Instruction, Multiple Data):** Modern CPUs can process 4–16 values per instruction using vector registers. Algorithms that operate on contiguous data in simple patterns (no branches, no gathers) benefit most.

**Practical examples:**

- **Binary search vs linear search:** For small arrays (< ~64 elements), linear search is faster than binary search because it accesses memory sequentially, while binary search jumps to unpredictable locations.
- **Hash map vs sorted array:** For read-mostly workloads, a sorted array with binary search can outperform a hash map due to better cache behavior, despite worse theoretical complexity (O(log n) vs O(1)).
- **Linked list vs dynamic array:** Dynamic arrays almost always outperform linked lists in practice due to cache locality, even for operations where linked lists have better theoretical complexity (e.g., insert at head).

<details>
<summary>Deep dive: Measuring cache performance</summary>

Tools for profiling cache behavior:

- **perf stat:** Reports cache miss rates (`perf stat -e cache-misses,cache-references ./program`).
- **cachegrind (Valgrind):** Simulates cache behavior, reports miss rates per line of code.
- **Intel VTune / AMD uProf:** Hardware-based profilers with detailed cache analysis.
- **perf record + perf report:** Sampling profiler that attributes cache misses to source lines.

A useful mental model: if your loop processes N bytes of data and the working set exceeds L1 cache, expect L1 misses proportional to N/64 (one per cache line). If it exceeds L3 cache, expect main-memory accesses at ~100 ns each — a devastating performance cliff.

</details>
