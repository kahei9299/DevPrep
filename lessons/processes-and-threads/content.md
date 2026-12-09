Operating systems manage program execution through two fundamental abstractions: processes and threads. Understanding how the OS creates, schedules, and synchronizes these execution units is essential for systems programming, concurrent application design, and technical interviews.

**Prerequisites:** Basic understanding of computer architecture (CPU, memory, registers). Familiarity with C or C++ syntax for code examples.

## Processes

A **process** is an instance of a running program. It is the OS's unit of resource ownership — each process has its own isolated virtual address space, file descriptors, and execution state.

**Virtual address space layout** (typical on Linux x86-64):

```
High addresses
┌──────────────────┐
│   Kernel space    │  (inaccessible from user mode)
├──────────────────┤
│      Stack        │  ↓ grows downward
│        ⋮          │
│        ⋮          │  (unmapped gap)
│      Heap         │  ↑ grows upward
├──────────────────┤
│    BSS (zeros)    │  Uninitialized globals
├──────────────────┤
│      Data         │  Initialized globals
├──────────────────┤
│      Text         │  Executable code (read-only)
└──────────────────┘
Low addresses
```

The **Process Control Block (PCB)** is the kernel data structure representing a process. It contains the process ID (PID), CPU register state, page table pointer, open file descriptor table, scheduling priority, and parent/child relationships. On Linux, this is `struct task_struct` — roughly 6 KB per process.

**Process states:**

```
         fork()
  ┌──────────────┐
  │     New       │
  └──────┬───────┘
         ▼
  ┌──────────────┐  scheduled   ┌──────────────┐
  │    Ready      │────────────▶│   Running     │
  └──────────────┘◀─────────────└──────┬───────┘
         ▲         preempted           │
         │  I/O complete        I/O wait│  exit()
         │                             ▼         ▼
  ┌──────────────┐              ┌──────────────┐
  │   Waiting     │              │  Terminated   │
  └──────────────┘              └──────────────┘
```

**Process creation on Unix** uses `fork()` and `exec()`:

```c
pid_t pid = fork();
if (pid == 0) {
    // Child process — same code, copy of parent's memory
    execvp("ls", (char *[]){"ls", "-l", NULL});
    // exec replaces the process image; only reached on error
    perror("exec failed");
    _exit(1);
} else if (pid > 0) {
    // Parent process
    int status;
    waitpid(pid, &status, 0);  // wait for child
}
```

`fork()` creates a child with a copy of the parent's address space. Modern kernels use **copy-on-write (COW)**: pages are shared read-only until one process writes, at which point the written page is duplicated. This makes `fork()` fast — typically under 1 ms even for large processes.

<details>
<summary>Deep dive: fork(), vfork(), and posix_spawn()</summary>

`fork()` with immediate `exec()` is the traditional Unix pattern, but it has overhead: even with COW, the kernel must duplicate the page table entries, file descriptor table, and signal handlers. For large processes (e.g., a JVM with 8 GB heap), this duplication — while mostly metadata — can still take milliseconds.

`vfork()` avoids this by sharing the parent's address space with the child until exec. The parent is suspended until the child calls `exec()` or `_exit()`. This is faster but dangerous: the child must not modify any variables or call functions that modify the stack.

`posix_spawn()` combines fork+exec into a single operation, allowing the kernel to optimize the common case. On Linux, it is implemented using `clone()` with CLONE_VFORK | CLONE_VM internally.

In the low-latency trading context, process creation is avoided entirely on the hot path. Worker processes are pre-forked during system initialization.

</details>

## Threads

A **thread** is a lightweight execution unit within a process. All threads in a process share the same virtual address space — including the heap, global data, and code — but each thread has its own stack and register set.

**Shared vs. per-thread resources:**

| Shared | Per-thread |
|--------|------------|
| Code segment | Stack |
| Heap | Registers (including PC, SP) |
| Global/static variables | Thread-local storage (TLS) |
| Open file descriptors | Signal mask |
| Memory-mapped regions | errno (on POSIX) |

**User-level vs. kernel-level threads:**

- **Kernel threads (1:1 model):** Each user thread maps to one kernel thread. The OS scheduler sees all threads. This is what Linux (NPTL), macOS, and Windows use. `pthread_create()` on Linux calls `clone(CLONE_VM | CLONE_FS | CLONE_FILES | CLONE_THREAD, ...)`.

- **User-level threads (N:1 model):** A user-space library multiplexes N user threads onto one kernel thread. No kernel involvement for thread switches (fast), but one blocking syscall blocks all threads. Used by older green-thread implementations.

- **Hybrid (M:N model):** N user threads multiplexed onto M kernel threads. Go's goroutines use this model — the Go runtime schedules goroutines onto OS threads, with M typically equal to GOMAXPROCS (default: number of cores).

**Thread creation in C (POSIX threads):**

```c
#include <pthread.h>
#include <stdio.h>

void *worker(void *arg) {
    int id = *(int *)arg;
    printf("Thread %d running\n", id);
    return NULL;
}

int main() {
    pthread_t t;
    int id = 42;
    pthread_create(&t, NULL, worker, &id);
    pthread_join(t, NULL);
    return 0;
}
```

**Thread creation in C++ (since C++11):**

```cpp
#include <thread>
#include <iostream>

int main() {
    int id = 42;
    std::thread t([id]{ std::cout << "Thread " << id << "\n"; });
    t.join();
}
```

<details>
<summary>Deep dive: Thread-local storage and the per-thread stack</summary>

Thread-local storage (TLS) provides per-thread global variables. In C/C++: `thread_local int counter = 0;` (C++11) or `__thread int counter = 0;` (GCC extension). Each thread gets its own copy. The compiler typically uses the FS or GS segment register to access a per-thread TLS block.

The default thread stack size is typically 2 MB on Linux (configurable via `pthread_attr_setstacksize`). With 1000 threads, stack space alone consumes ~2 GB of virtual address space. For high-thread-count servers, reducing the stack size or using coroutines/fibers with smaller stacks is necessary.

Stack overflow in one thread corrupts adjacent memory. Linux places a guard page (unmapped) at the bottom of each thread stack; accessing it triggers a segfault rather than silently corrupting data.

</details>

## CPU Scheduling

The **scheduler** decides which runnable thread or process gets CPU time. The goals are conflicting: minimize response time for interactive workloads while maximizing throughput for batch workloads.

**Key scheduling algorithms:**

**Round-robin (RR):** Each process gets a fixed time quantum (e.g., 10 ms). When the quantum expires, the process moves to the back of the ready queue. Simple and fair, but the quantum size is a tradeoff: too small increases context-switch overhead, too large increases response time.

**Priority scheduling:** Each process has a priority. The highest-priority runnable process runs first. Risk: **starvation** — low-priority processes may never run. Mitigation: **aging** — gradually increase the priority of waiting processes.

**Multi-Level Feedback Queue (MLFQ):** Multiple queues at different priority levels. New processes start at the highest priority. If a process uses its full quantum (CPU-bound), it drops to a lower queue. If it voluntarily yields (I/O-bound), it stays at high priority. This automatically separates interactive and batch workloads.

**Linux Completely Fair Scheduler (CFS):** Tracks each task's **virtual runtime** (vruntime) — CPU time consumed, weighted by priority (nice value). The task with the smallest vruntime runs next. Uses a red-black tree keyed by vruntime for O(log n) insert/remove and O(1) selection of the minimum. CFS does not use fixed time quanta; it computes a target scheduling period and divides it proportionally among runnable tasks.

```
CFS red-black tree (by vruntime):

         [vruntime=50]
        /              \
  [vruntime=30]    [vruntime=80]
      /
[vruntime=10]  ← runs next (leftmost node)
```

<details>
<summary>Deep dive: Real-time scheduling and CPU affinity</summary>

Linux supports two real-time scheduling classes above CFS:

- **SCHED_FIFO:** Runs until it voluntarily yields or is preempted by a higher-priority SCHED_FIFO task. No time quantum.
- **SCHED_RR:** Like SCHED_FIFO but with a time quantum among tasks of equal priority.

Real-time tasks always preempt CFS tasks. On a system with real-time tasks, CFS only runs when no real-time task is runnable.

**CPU affinity** (`sched_setaffinity()` / `taskset`) pins a thread to specific cores. Benefits: prevents migration between cores, keeps the CPU cache warm, avoids cross-core cache-line bouncing. In low-latency systems, the critical thread is pinned to a core isolated via the `isolcpus` kernel parameter, which prevents the scheduler from placing other user tasks there. Note that CPU pinning alone does not eliminate all preemption — kernel threads, interrupts, and timer ticks may still run briefly on the core. Full isolation requires additional measures such as `nohz_full` (tickless), IRQ affinity, and `rcu_nocbs`.

**NUMA awareness:** On multi-socket systems, memory access time depends on which socket owns the physical memory. The scheduler tries to run threads on the same NUMA node as their allocated memory.

</details>

## Context Switching

A **context switch** is the mechanism by which the CPU transitions from executing one thread/process to another. The OS saves the current execution state and restores the state of the next thread to run.

**What gets saved and restored:**

1. **CPU registers** — general-purpose registers, program counter, stack pointer, flags register.
2. **Floating-point / SIMD state** — x87 FPU, SSE, AVX registers (can be hundreds of bytes; often lazily saved).
3. **Kernel stack** — each thread has a separate kernel stack for syscall handling.

**Additional costs for a process switch (not a thread switch within the same process):**

4. **Page table pointer** — the CR3 register (x86) is reloaded to point to the new process's page table.
5. **TLB management** — historically, switching address spaces required a full TLB flush, making this the dominant cost. Modern CPUs support **PCID (Process-Context Identifiers, x86)** or **ASIDs (ARM)** to tag TLB entries per address space, avoiding full flushes. However, TLB capacity is shared, so a switch still causes capacity-driven evictions as the new process's working set displaces cached translations.

**Typical cost ranges** (vary with hardware, OS, PCID/ASID support, and working set size):

| Operation | Approximate cost |
|-----------|-----------------|
| Thread switch (same process) | 1–3 µs |
| Process switch | 3–10 µs (dominated by TLB capacity misses) |
| TLB miss + page table walk | 10–100 ns per miss |
| Cache cold start after switch | Variable, potentially 10–100 µs |

The **indirect cost** often dominates: after a context switch, the new process finds the L1/L2 caches filled with the previous process's data. The resulting cache misses add significant latency until the working set is re-established.

<details>
<summary>Deep dive: Context switch overhead measurement</summary>

A classic measurement approach uses pipe-based ping-pong between two processes:

```c
// Simplified: two processes alternate reading/writing a byte via a pipe
// The round-trip time divided by 2 approximates the context switch time
while (iterations--) {
    write(pipe_fd[1], &byte, 1);
    read(pipe_fd[0], &byte, 1);
}
```

On modern Linux (kernel 6.x, isolated core, no competing load), measured context-switch times are typically 1.5–4 µs for threads and 3–8 µs for processes. The variance is dominated by cache state: a "hot" switch (small working set) is much faster than a "cold" switch (large working set that evicts cache lines).

`perf stat -e context-switches,cpu-migrations ./program` measures context switches in production workloads.

</details>

## Synchronization and Deadlocks

When multiple threads share mutable state, **synchronization** is required to prevent data races and ensure correctness.

**Mutex (mutual exclusion lock):**

```c
pthread_mutex_t lock = PTHREAD_MUTEX_INITIALIZER;
int shared_counter = 0;

void *increment(void *arg) {
    for (int i = 0; i < 1000000; i++) {
        pthread_mutex_lock(&lock);
        shared_counter++;
        pthread_mutex_unlock(&lock);
    }
    return NULL;
}
```

Without the mutex, concurrent `shared_counter++` is a data race: the read-modify-write is not atomic. Two threads might read the same value and both write value+1, losing one increment.

**Semaphore:** A generalization of mutex. A counting semaphore with count N allows up to N threads into the critical section. A binary semaphore (count = 1) is equivalent to a mutex. Semaphores are used for producer-consumer patterns with bounded buffers.

**Condition variable:** Allows a thread to wait for a condition to become true. Always used with a mutex:

```c
pthread_mutex_lock(&lock);
while (!condition_met) {
    pthread_cond_wait(&cond, &lock);  // atomically unlocks and waits
}
// condition_met is true, lock is held
pthread_mutex_unlock(&lock);
```

The `while` loop (not `if`) is essential: **spurious wakeups** can occur, and other threads may change the condition between the signal and the wakeup.

**Deadlock** occurs when two or more threads are permanently blocked, each waiting for a resource held by another. The four **Coffman conditions** must all hold simultaneously:

1. **Mutual exclusion** — at least one resource is non-sharable.
2. **Hold and wait** — a thread holds one resource while waiting for another.
3. **No preemption** — resources cannot be forcibly taken from a holder.
4. **Circular wait** — a cycle exists in the wait-for graph.

**Deadlock prevention strategies:**

| Strategy | Breaks condition | Approach |
|----------|-----------------|----------|
| Lock ordering | Circular wait | Always acquire locks in a globally consistent order |
| Lock timeout / try-lock | Hold and wait | Release all locks if any acquisition fails, retry |
| Lock-free algorithms | Mutual exclusion | Use atomic CAS operations instead of locks |

<details>
<summary>Deep dive: Priority inversion and lock-free alternatives</summary>

**Priority inversion** occurs when a high-priority thread H waits for a lock held by a low-priority thread L, while a medium-priority thread M runs and preempts L — effectively giving M higher priority than H. The classic example is the Mars Pathfinder bug (1997), where the system repeatedly reset due to a watchdog timer triggered by priority inversion.

**Solutions:**
- **Priority inheritance:** When H blocks on L's lock, L temporarily inherits H's priority.
- **Priority ceiling:** Each lock has a ceiling priority. Any thread holding the lock runs at the ceiling priority.

**Lock-free data structures** avoid locks entirely using atomic compare-and-swap (CAS):

```cpp
// Lock-free stack push (simplified)
void push(Node* node) {
    Node* old_head;
    do {
        old_head = head.load(std::memory_order_relaxed);
        node->next = old_head;
    } while (!head.compare_exchange_weak(
        old_head, node, std::memory_order_release));
}
```

Lock-free structures eliminate deadlock and priority inversion but are notoriously difficult to implement correctly. The ABA problem, memory reclamation, and memory ordering subtleties make them an advanced topic.

</details>

## Interview Patterns

Processes and threads are frequently tested in OS and systems design interviews. The key patterns:

### Process vs. thread — when to use which

**Use separate processes when:**
- Isolation is critical (crash in one process doesn't affect others)
- Running untrusted code (sandboxing via separate address spaces)
- Leveraging multi-core with minimal shared state (e.g., web server worker processes like Nginx)

**Use threads when:**
- Shared memory is needed with low overhead
- Communication between execution units must be fast (no IPC serialization)
- The workload is I/O-bound and benefits from concurrent requests

**Common interview question:** "Why does Chrome use a process per tab?" Answer: Isolation. A crash or security exploit in one tab's renderer process cannot access another tab's memory. The cost (higher memory usage due to per-process overhead) is justified by the security and stability benefit.

### Deadlock analysis

Given a set of threads and resources, draw the **resource allocation graph** and check for cycles. If a cycle exists and each resource has exactly one instance, deadlock is present.

**Dining philosophers** (5 philosophers, 5 forks): classic deadlock scenario if each philosopher picks up the left fork then waits for the right. Solutions: (1) one philosopher picks up right first (breaks circular wait), (2) allow at most 4 philosophers to sit simultaneously (breaks hold-and-wait), (3) use a waiter/mutex to serialize fork acquisition.

### Concurrency bugs

Race conditions are among the most common and hardest bugs to reproduce. Key interview points:
- A race condition is not about speed — it is about unsynchronized access to shared mutable state.
- The window may be nanoseconds wide, making it non-deterministic and hard to reproduce.
- Tools: ThreadSanitizer (TSan), Helgrind (Valgrind), `std::atomic` in C++, `synchronized` in Java.
- The simplest fix is usually the correct one: use a mutex. Optimize to lock-free only when profiling shows contention is a bottleneck.
