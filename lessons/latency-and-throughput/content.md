Latency and throughput are the two fundamental performance metrics in system design. Every capacity estimate, every architecture decision, and every SLO ultimately traces back to these two numbers: how long does a single operation take, and how many operations can the system handle per unit of time.

**Prerequisites:** Basic understanding of networking concepts (clients, servers, requests/responses).

## Latency and Throughput Defined

**Latency** is the time elapsed from when a request is initiated to when the response is fully received. It is measured in units of time — milliseconds (ms) for web services, microseconds (µs) for low-latency systems, nanoseconds (ns) for hardware-level operations.

**Throughput** is the number of operations completed per unit of time. Common units: requests per second (RPS/QPS), transactions per second (TPS), or megabytes per second (MB/s) for data transfer.

**Bandwidth** is the theoretical maximum data rate of a communication channel. Throughput is always ≤ bandwidth, because real-world factors (protocol overhead, congestion, retransmissions) consume part of the available capacity.

The relationship between latency and throughput is not simply inverse. A system can have both high latency and high throughput (a cargo ship carries enormous payload but takes weeks), or low latency and low throughput (a single fiber optic pulse arrives in nanoseconds but carries minimal data). The key insight: **latency is about individual operations; throughput is about aggregate capacity.**

| Metric | Measures | Units | Analogy |
|--------|----------|-------|---------|
| Latency | Time for one operation | ms, µs, ns | How long one car takes to drive from A to B |
| Throughput | Operations per time unit | QPS, TPS, MB/s | How many cars pass a checkpoint per hour |
| Bandwidth | Maximum capacity | Gbps, MB/s | How many lanes the highway has |

<details>
<summary>Deep dive: Latency components</summary>

End-to-end latency for a network request consists of several additive components:

1. **Propagation delay** — time for a signal to physically travel the medium. Light in fiber: ~5 µs/km. Determined by physics; cannot be reduced except by moving endpoints closer.
2. **Transmission delay** — time to push all bits onto the wire. `packet_size / bandwidth`. Negligible for small packets on fast links.
3. **Processing delay** — time for routers/servers to examine headers, perform lookups, execute application logic.
4. **Queueing delay** — time spent waiting in buffers at routers, load balancers, and application servers. The most variable component; grows non-linearly as utilisation approaches capacity.

Total latency = propagation + transmission + processing + queueing. In practice, queueing delay dominates variance, which is why latency distributions have long tails.

</details>

## Sources of Latency

Different components of a system contribute latency at vastly different magnitudes. These "latency numbers every programmer should know" (originally compiled by Jeff Dean at Google) are essential for back-of-envelope estimation.

| Operation | Approximate latency | Scale |
|-----------|-------------------|-------|
| L1 cache reference | ~1 ns | Nanoseconds |
| L2 cache reference | ~4 ns | Nanoseconds |
| Branch mispredict | ~5 ns | Nanoseconds |
| Mutex lock/unlock | ~25 ns | Nanoseconds |
| Main memory reference | ~100 ns | Nanoseconds |
| Compress 1 KB (Snappy) | ~3 µs | Microseconds |
| Send 1 KB over 1 Gbps network | ~10 µs | Microseconds |
| SSD random read | ~100 µs | Microseconds |
| Read 1 MB sequentially from memory | ~250 µs | Microseconds |
| Same-datacenter round trip | ~500 µs | Microseconds |
| Read 1 MB sequentially from SSD | ~1 ms | Milliseconds |
| HDD random seek | ~10 ms | Milliseconds |
| Read 1 MB sequentially from HDD | ~20 ms | Milliseconds |
| Send packet CA → Netherlands → CA | ~150 ms | Milliseconds |

The key pattern: **each layer of the memory/storage hierarchy is roughly 10–1000× slower than the previous.** This is why caching is so effective — moving data from SSD (100 µs) to memory (100 ns) gives a 1000× speedup.

<details>
<summary>Deep dive: Queueing theory basics</summary>

Under load, latency increases non-linearly. Queueing theory models this relationship. For an M/M/1 queue (single server, Poisson arrivals, exponential service times):

```
average_wait = service_time / (1 - utilisation)
```

At 50% utilisation, average wait is 2× the service time. At 90%, it is 10×. At 99%, it is 100×. This explains why systems behave well at moderate load but latency explodes as utilisation approaches 100%.

```python
def avg_latency(service_time_ms, utilisation):
    """M/M/1 queue average response time."""
    if utilisation >= 1.0:
        return float('inf')
    return service_time_ms / (1 - utilisation)

# Example: 5 ms service time
for u in [0.5, 0.8, 0.9, 0.95, 0.99]:
    print(f"  util={u:.0%}  avg_latency={avg_latency(5, u):.1f} ms")
# Output:
#   util=50%  avg_latency=10.0 ms
#   util=80%  avg_latency=25.0 ms
#   util=90%  avg_latency=50.0 ms
#   util=95%  avg_latency=100.0 ms
#   util=99%  avg_latency=500.0 ms
```

This is why production systems target 60–70% utilisation, not 95%+. The last 30% of capacity provides critical headroom for absorbing traffic spikes without latency degradation.

</details>

## Percentiles and Tail Latency

Average latency is misleading. A service with 5 ms average might have 500 ms latency at the 99th percentile, meaning 1 in 100 requests is 100× slower than typical.

**Percentiles** describe the latency distribution:
- **p50 (median):** Half of requests are faster, half are slower. Represents the typical experience.
- **p95:** 95% of requests are faster. Catches moderately slow requests.
- **p99:** 99% of requests are faster. Reveals tail latency problems.
- **p99.9:** 1 in 1,000 requests is slower. Critical for high-traffic services.

**Why tail latency matters:** In a microservice architecture, a single user request often triggers multiple backend calls. If each call has a 1% chance of being slow (p99), and a request fans out to N services:

```
P(at least one slow call) = 1 − 0.99^N
```

| Fan-out (N) | P(at least one slow) |
|-------------|---------------------|
| 1 | 1.0% |
| 5 | 4.9% |
| 10 | 9.6% |
| 20 | 18.2% |
| 50 | 39.5% |
| 100 | 63.4% |

With 50 backend calls, nearly 40% of user requests hit the tail. This is the **tail-at-scale** problem described by Dean and Barroso (2013).

**Service Level Objectives (SLOs)** are expressed in percentile terms: "p99 latency ≤ 200 ms" is more meaningful than "average latency ≤ 50 ms" because it constrains the worst case most users experience.

<details>
<summary>Deep dive: Mitigating tail latency</summary>

Techniques for reducing tail latency:

1. **Hedged requests:** Send the same request to multiple replicas; use whichever responds first. Effective when tail latency is caused by per-node issues (GC pauses, disk contention).
2. **Tied requests:** Similar to hedging but cancel the redundant request once one replica begins execution, reducing wasted work.
3. **Request deadlines:** Propagate time budgets through the call chain. If a downstream service receives a request with only 5 ms of budget remaining, it can short-circuit expensive processing rather than completing slowly.
4. **Differentiated service classes:** Prioritise latency-sensitive requests over batch work at every queue in the system.

</details>

## Measuring and Improving Throughput

**Common throughput metrics:**
- **QPS (Queries Per Second):** How many read operations the system handles.
- **TPS (Transactions Per Second):** How many write transactions commit successfully.
- **MB/s or Gbps:** Data transfer rate for storage and network systems.

**Little's Law** is the fundamental relationship between throughput, latency, and concurrency:

```
L = λ × W
```

Where L = average number of items in the system (concurrency), λ = arrival rate (throughput), W = average time per item (latency).

Rearranging: **λ = L / W** — throughput equals concurrency divided by latency.

This has immediate practical implications:
- A connection pool of 20 connections with 25 ms average query time yields at most 20 / 0.025 = **800 QPS**.
- To reach 1,600 QPS at the same latency, double the pool to 40 connections.
- If latency doubles to 50 ms, throughput halves to 400 QPS at the same pool size.

**Techniques for improving throughput:**

| Technique | How it helps | Trade-off |
|-----------|-------------|-----------|
| **Batching** | Amortise per-request overhead across many items | Increases per-item latency |
| **Pipelining** | Send next request before previous response arrives | Requires ordered processing or reordering |
| **Connection pooling** | Eliminate connection setup cost | Fixed pool limits concurrency |
| **Asynchronous I/O** | Overlap waiting with useful work | More complex programming model |
| **Horizontal scaling** | Add more servers | Requires load balancing, adds coordination cost |

## Latency-Throughput Trade-offs

Latency and throughput are often in tension. Improving one frequently comes at the cost of the other.

**Batching** is the most common example. Consider a database insert operation:

```python
# Individual inserts: low latency per item, low throughput
for record in records:
    db.execute("INSERT INTO events VALUES (?)", (record,))
    # Each insert: ~2 ms (round trip + fsync)
    # Throughput: ~500 inserts/sec

# Batched insert: higher per-item latency, much higher throughput
batch = []
for record in records:
    batch.append(record)
    if len(batch) >= 1000:
        db.executemany("INSERT INTO events VALUES (?)", batch)
        batch.clear()
        # Batch: ~50 ms (one round trip + one fsync for 1000 items)
        # Throughput: ~20,000 inserts/sec
```

Each individual record in the batch waits longer (up to 50 ms instead of 2 ms), but aggregate throughput increases 40×.

**Parallelism** can improve both — up to a point. Adding worker threads reduces average latency and increases throughput until contention (locks, shared state, I/O bottlenecks) dominates:

```
Throughput with N workers ≈ min(N × single_worker_throughput, bottleneck_capacity)
```

Amdahl's Law formalises the limit: if a fraction `s` of work is inherently serial, the maximum speedup from parallelism is `1/s`, regardless of the number of workers.

**Other common trade-offs:**

| Optimise for latency | Optimise for throughput |
|---------------------|----------------------|
| Cache aggressively (reduce hits to slow storage) | Batch writes (amortise I/O) |
| Replicate data close to users (CDN) | Compress data (use less bandwidth) |
| Use connection keep-alive | Use connection pooling with limits |
| Process requests immediately | Queue and process in batches |
| Overprovision capacity | Run at higher utilisation |

## Interview Applications

In system design interviews, latency and throughput are central to two phases: **capacity estimation** (back-of-envelope math) and **architecture decisions** (choosing components and trade-offs).

**Capacity estimation pattern:**

1. Estimate daily active users and operations per user → total QPS.
2. Estimate data size per operation → storage growth rate.
3. Apply read/write ratio → separate read QPS and write QPS.
4. Use latency numbers to validate that the architecture can meet QPS targets.

**Example:** A URL shortener with 100M daily creates and 1B daily reads:
- Write QPS: 100M / 86,400 ≈ 1,200 QPS (peak: ~3,600 QPS)
- Read QPS: 1B / 86,400 ≈ 12,000 QPS (peak: ~36,000 QPS)
- If a cached read takes 1 ms and the system has 100 concurrent connections: max QPS = 100 / 0.001 = 100,000 QPS (sufficient).

**Architecture decision examples:**

| Requirement | Latency regime | Typical technologies |
|-------------|---------------|---------------------|
| Web API (user-facing) | 50–200 ms | CDN, Redis cache, connection pooling |
| Real-time messaging | 10–50 ms | WebSockets, in-memory pub/sub |
| Payment processing | 100–500 ms | Synchronous writes, strong consistency |
| Market data feed | 1–100 µs | Kernel bypass, FPGA, busy-wait polling |
| Batch analytics | Seconds–hours | MapReduce, Spark, throughput-optimised |

**Common interview traps:**
1. Confusing bandwidth with throughput.
2. Using average latency instead of percentiles for SLO design.
3. Assuming latency is constant — it increases non-linearly under load.
4. Ignoring tail-at-scale in fan-out architectures.
5. Not using Little's Law to validate that the proposed architecture meets QPS targets with the given connection pool / thread count.
