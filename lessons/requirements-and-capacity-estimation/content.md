Every system design interview begins the same way: understanding what to build and how much load it must handle. Requirements gathering and capacity estimation are not optional preludes — they define the design space and prevent wasted effort on the wrong architecture.

**Prerequisites:** None. This is typically the first topic in a system design curriculum.

## Gathering Requirements

Before drawing a single box on the whiteboard, clarify what the system must do and what constraints it operates under. Requirements fall into two categories.

**Functional requirements** describe what the system does: "Users can upload photos," "The system sends notifications when a friend posts." These define the feature scope.

**Non-functional requirements** describe how well the system does it: availability targets (99.99% uptime), latency bounds (p99 < 200 ms), throughput expectations (50,000 requests per second), data durability guarantees, and consistency models.

In interviews, interviewers deliberately leave the problem vague to see whether candidates ask the right questions. Key clarifying questions:

- **Scale:** How many users? DAU vs MAU? Read-heavy or write-heavy?
- **Performance:** What latency is acceptable? Is real-time delivery required?
- **Storage:** How much data per user? Retention period? Media types?
- **Consistency:** Is eventual consistency acceptable, or do we need strong consistency?
- **Availability:** What is the uptime target? Can we tolerate brief outages?

Write down requirements explicitly before proceeding. A bulleted list on the whiteboard demonstrates structured thinking and creates a reference point for design decisions.

<details>
<summary>Deep dive: Functional vs non-functional in practice</summary>

The boundary between functional and non-functional requirements is not always clean. "The system must display search results within 2 seconds" contains both a functional component (displaying search results) and a non-functional constraint (within 2 seconds). In interviews, the distinction matters less than ensuring both dimensions are covered.

Non-functional requirements often drive architectural decisions more than functional ones. A simple key-value store changes dramatically depending on whether it needs 100 QPS or 1 million QPS, whether it must survive a data center failure, or whether reads can be stale by 5 minutes.

</details>

## Back-of-the-Envelope Estimation

Back-of-the-envelope (BOTE) calculations estimate system resource needs using rough arithmetic. The goal is order-of-magnitude accuracy — distinguishing "we need 10 servers" from "we need 10,000 servers" — not exact figures.

**Powers of two** are the foundation:

| Power | Approximate value | Binary unit (IEC) | Decimal unit (SI) |
|-------|-------------------|-------------------|-------------------|
| 2^10 | ~1 thousand | 1 KiB | ≈ 1 KB |
| 2^20 | ~1 million | 1 MiB | ≈ 1 MB |
| 2^30 | ~1 billion | 1 GiB | ≈ 1 GB |
| 2^40 | ~1 trillion | 1 TiB | ≈ 1 TB |
| 2^50 | ~1 quadrillion | 1 PiB | ≈ 1 PB |

Strictly, 1 GB = 10^9 bytes (SI) and 1 GiB = 2^30 bytes (IEC). Storage vendors use SI units (a "1 TB" SSD holds 10^12 bytes) while memory and OS contexts typically mean powers of two. In back-of-envelope estimation the difference (~7% at the GB level) is negligible — treat them as interchangeable and note which convention when precision matters.

**Useful conversions for quick math:**

- 1 day = 86,400 seconds ≈ 10^5 seconds (use 100,000 for easy division)
- 1 month ≈ 2.5 million seconds
- 1 year ≈ 30 million seconds ≈ 3 × 10^7 seconds

**Common estimation pattern:**

1. Start with the number of users or events.
2. Estimate per-user or per-event resource consumption.
3. Multiply and convert units.
4. Apply a peak-to-average multiplier.

Round aggressively. In interviews, saying "about 10 GB per day" is better than getting lost in arithmetic trying to compute 9.73 GB.

<details>
<summary>Deep dive: Fermi estimation technique</summary>

Fermi estimation — named after physicist Enrico Fermi — breaks an unknown quantity into smaller factors that can be estimated independently. The classic example: "How many piano tuners are in Chicago?"

For system design, the same approach applies:
- "How much storage does YouTube need per day?" → (hours of video uploaded per minute) × (minutes per day) × (average storage per hour of video at multiple resolutions)
- "How many servers for a chat service?" → (concurrent connections) / (connections per server) × (redundancy factor)

Errors in individual estimates tend to cancel out when multiplied, making the final answer surprisingly accurate — usually within an order of magnitude.

</details>

## Numbers Every Engineer Should Know

Jeff Dean's latency numbers (originally compiled in 2012, periodically updated) provide the reference points for capacity estimation. These are order-of-magnitude approximations — actual values depend on hardware generation, workload, and system configuration. The relative magnitudes between layers are what matter for architectural decisions, not the precise values.

**Latency hierarchy (illustrative estimates):**

| Operation | Approximate latency | Relative scale |
|-----------|-------------------|----------------|
| L1 cache reference | 1 ns | 1× |
| L2 cache reference | 4 ns | 4× |
| Branch mispredict | 5 ns | 5× |
| Mutex lock/unlock | 25 ns | 25× |
| Main memory reference | 100 ns | 100× |
| Compress 1 KB (Snappy) | 3 μs | 3,000× |
| Read 1 MB sequentially from memory | 250 μs | 250,000× |
| SSD random read | 100 μs | 100,000× |
| Read 1 MB sequentially from SSD | 1 ms | 1,000,000× |
| HDD seek | 10 ms | 10,000,000× |
| Read 1 MB sequentially from HDD | 20 ms | 20,000,000× |
| Send packet CA → Netherlands → CA | 150 ms | 150,000,000× |

**Key takeaways for design:**

- **Memory is fast, disk is slow.** A main memory reference (100 ns) is 1,000× faster than an SSD read and 100,000× faster than an HDD seek. This is why caching works.
- **Sequential access beats random access** on every storage medium. Reading 1 MB sequentially from SSD (1 ms) requires a single I/O operation, while covering the same data via random reads requires many separate seeks — each costing ~100 μs — resulting in significantly higher total latency.
- **Network round trips dominate.** A cross-continent round trip (150 ms) dwarfs almost every local operation. Minimising network hops is often the highest-leverage optimisation.

**Throughput reference points:**

| Resource | Approximate throughput |
|----------|----------------------|
| Single HDD | 100 MB/s sequential |
| Single SSD | 500 MB/s–3 GB/s sequential |
| 1 Gbps network link | 125 MB/s |
| 10 Gbps network link | 1.25 GB/s |
| Single-threaded QPS (simple web request) | 500–1,000 QPS |
| Single machine QPS (multi-threaded, in-memory) | 50,000–100,000+ QPS |

<details>
<summary>Deep dive: Why these numbers change — and why they don't</summary>

Absolute latencies improve with each hardware generation: NVMe SSDs are significantly faster than SATA SSDs, and DDR5 is faster than DDR4. However, the ratios between layers remain remarkably stable. Memory is always orders of magnitude faster than storage, and storage is always orders of magnitude faster than network round trips.

This stability means the design principles hold: cache hot data in memory, minimise disk seeks, batch network requests, and prefer sequential over random access. The specific numbers matter for capacity planning; the ratios matter for architecture.

For quantitative finance and low-latency systems, the relevant numbers shift toward the nanosecond end: cache line sizes (64 bytes), NUMA latency penalties, and kernel bypass networking (sub-microsecond). These are covered in the C++ Quant track.

</details>

## Capacity Planning

Capacity planning translates requirements into concrete resource numbers: servers, storage, bandwidth, and database sizing.

**Step 1 — Traffic estimation:**

Convert DAU to QPS:
```
Average QPS = (DAU × actions per user per day) / 86,400
Peak QPS = Average QPS × peak factor (typically 2×–5×)
```

**Step 2 — Storage estimation:**

```
Daily storage = daily writes × average size per write
Yearly storage = daily storage × 365
Total with replication = yearly storage × replication factor (typically 3×)
```

**Step 3 — Bandwidth estimation:**

```
Incoming bandwidth = write QPS × average request size
Outgoing bandwidth = read QPS × average response size
```

**Step 4 — Server estimation:**

```
Servers needed = peak QPS / QPS per server
```

A single modern server can typically handle 10,000–100,000 simple requests per second, depending on request complexity, database access patterns, and processing requirements.

**Read/write ratios** shape the architecture:
- **Read-heavy (100:1):** Invest in caching, read replicas, CDN. Examples: social media feeds, news sites.
- **Write-heavy (1:1 or write-dominant):** Focus on write throughput, append-only logs, eventual consistency. Examples: logging systems, IoT telemetry.
- **Balanced:** Need both paths optimised. Examples: messaging systems, collaborative editors.

<details>
<summary>Deep dive: Peak vs average and the planning margin</summary>

Systems are provisioned for peak, not average. A service averaging 10,000 QPS might peak at 50,000 QPS during a product launch or viral event. Under-provisioning for peak means degraded service or outages during the moments that matter most.

Common peak-to-average ratios:
- Consumer web services: 2×–3× for daily peaks, up to 10× for special events
- E-commerce: 5×–10× during sales events (Black Friday)
- Financial systems: 3×–5× during market open/close, potentially 50×+ during flash crashes

Capacity planning typically adds a safety margin on top of projected peak: 1.5×–2× for headroom. This accounts for estimation errors, organic growth between provisioning cycles, and unexpected traffic spikes.

</details>

## Interview Framework

A structured approach to the requirements and estimation phase of a system design interview:

**Step 1 — Clarify scope (2–3 minutes):**
- Ask about the core features (what is in scope vs out of scope).
- Ask about scale: users, data volume, geographic distribution.
- Ask about constraints: latency targets, availability requirements, consistency needs.

**Step 2 — State assumptions explicitly (1 minute):**
- Write down key numbers: DAU, read/write ratio, data size per entity.
- If the interviewer does not provide a number, state a reasonable assumption and get confirmation.

**Step 3 — Estimate capacity (2–3 minutes):**
- Calculate QPS (average and peak).
- Calculate storage needs (daily, yearly, with replication).
- Calculate bandwidth.
- Identify whether the system is read-heavy, write-heavy, or balanced.

**Step 4 — Summarise before designing:**
- "So we need a system that handles ~50K peak QPS, stores ~5 TB/year, and needs p99 latency under 100 ms. It is read-heavy at 50:1. Does this align with your expectations?"

**Common mistakes to avoid:**

1. **Skipping requirements entirely.** Jumping to "Let me draw the architecture" before understanding the problem.
2. **Over-precision.** Spending 5 minutes computing exact byte counts. Round to powers of 10.
3. **Forgetting peak traffic.** Designing for average load means the system fails when it matters most.
4. **Ignoring the read/write ratio.** A 100:1 read-heavy system needs a fundamentally different architecture than a write-heavy one.
5. **Not validating assumptions.** State numbers and check with the interviewer rather than designing around unchecked guesses.
