Caching is one of the most impactful techniques in system design. By storing frequently accessed data closer to the consumer, caching reduces latency, lowers database load, and enables systems to handle orders of magnitude more traffic. It is also one of the most commonly discussed topics in system design interviews.

**Prerequisites:** Basic understanding of client-server architecture, databases, and network latency.

## Why Caching?

Every time a user requests data, the system must retrieve it from somewhere. Without caching, every request hits the primary data store — typically a database. At scale, this creates two problems: **latency** (database queries take milliseconds; cached lookups take microseconds) and **throughput** (databases have finite connection pools and IOPS).

A cache is a high-speed storage layer that sits between the requester and the source of truth. It stores a subset of data — typically the most frequently or recently accessed — so that future requests can be served faster.

**Where caches appear in a system:**

| Layer | Example | Typical latency |
|-------|---------|----------------|
| CPU cache | L1/L2/L3 | 1–30 ns |
| In-process | HashMap in application memory | ~100 ns |
| Distributed | Redis, Memcached | 0.1–1 ms |
| CDN | Cloudflare, CloudFront | 5–50 ms |
| Browser | HTTP cache, localStorage | 0 ms (local) |

The fundamental trade-off: caching trades **freshness** for **speed**. Cached data may be stale. Every caching design must decide how much staleness is acceptable and how to manage it.

<details>
<summary>Deep dive: The economics of caching</summary>

Amdahl's Law applies to caching: the benefit depends on the **hit rate**. If 90% of requests hit the cache, those requests are fast, but the remaining 10% still pay full database latency. Improving from a 90% to a 99% hit rate eliminates 90% of the remaining database load — a 10× reduction.

The working set size matters: if the data accessed in a typical time window fits in cache, hit rates will be high. If the access pattern is uniformly random over a dataset much larger than the cache, caching provides little benefit.

Cache cost = (miss_rate × db_latency) + (hit_rate × cache_latency) + overhead. The overhead includes cache maintenance (eviction, invalidation, memory) and the complexity cost of reasoning about staleness.

</details>

## Caching Patterns

The relationship between the cache, the application, and the database defines the caching pattern. Each pattern offers different consistency and performance characteristics.

### Cache-aside (lazy loading)

The application manages the cache explicitly:

```
Read:  cache.get(key) → miss → db.read(key) → cache.set(key, value) → return value
Write: db.write(key, value) → cache.delete(key)
```

**Pros:** Simple, only requested data is cached, cache failure is non-fatal (fall back to database).
**Cons:** Cache miss incurs three round-trips (cache check, database read, cache write). First request for any key is always slow.

Cache-aside is the most common pattern in practice. Redis and Memcached are typically used in this mode.

### Read-through

The cache sits in front of the database and loads missing entries automatically:

```
Read:  cache.get(key) → miss → cache loads from db internally → return value
```

The application only talks to the cache, never directly to the database for reads. Libraries like Caffeine (Java) and cache-manager (Node.js) support this pattern.

**Pros:** Cleaner application code — no manual cache population.
**Cons:** The cache library must know how to query the backing store.

### Write-through

Every write goes to both the cache and the database synchronously:

```
Write: cache.set(key, value) → cache writes to db → acknowledge
```

**Pros:** Cache is always consistent with the database (for the keys it holds).
**Cons:** Write latency is higher because both stores must be updated. Every write populates the cache, even if the data is never read.

### Write-behind (write-back)

Writes go to the cache immediately; the cache asynchronously flushes to the database:

```
Write: cache.set(key, value) → acknowledge → (async) db.write(key, value)
```

**Pros:** Very low write latency. Writes can be batched and coalesced.
**Cons:** Risk of data loss if the cache node fails before flushing. Eventual consistency between cache and database.

### Write-around

Writes go directly to the database, bypassing the cache:

```
Write: db.write(key, value)
Read:  cache.get(key) → miss → db.read(key) → cache.set(key, value)
```

**Pros:** Avoids polluting the cache with data that may not be read soon after writing.
**Cons:** Reads immediately after writes always miss.

<details>
<summary>Deep dive: Combining patterns</summary>

Production systems commonly combine patterns. A typical setup: cache-aside for reads + write-around for writes + TTL for expiry. This keeps the cache populated with read-hot data without polluting it on every write. For latency-sensitive writes (e.g., session data), write-through or write-behind is added for that specific key space.

</details>

## Eviction Policies

Caches have finite memory. When the cache is full and a new entry must be inserted, an **eviction policy** decides which existing entry to remove.

| Policy | Evicts | Strengths | Weaknesses |
|--------|--------|-----------|------------|
| **LRU** (Least Recently Used) | Entry not accessed for the longest time | Adapts to changing access patterns | Vulnerable to scans — one-time traversals evict hot entries |
| **LFU** (Least Frequently Used) | Entry with the lowest access count | Protects hot entries from scans | Slow to adapt — previously popular entries linger |
| **FIFO** (First In, First Out) | Oldest entry by insertion time | Simple to implement | Ignores access patterns entirely |
| **TTL** (Time-To-Live) | Entries that exceed their expiry time | Guarantees bounded staleness | Does not respond to memory pressure |
| **Random** | A randomly selected entry | No pathological worst case | Unpredictable performance |

**LRU** is the default choice in most systems. Redis uses an approximated LRU (sampling-based) for efficiency. Java's `LinkedHashMap` with `accessOrder=true` implements exact LRU.

**LFU** is better when the access distribution is stable and skewed (a small set of keys receives most traffic). Redis 4.0+ supports LFU as an eviction policy.

In practice, LRU with a TTL upper bound is the most common combination: LRU handles memory pressure, TTL bounds staleness.

<details>
<summary>Deep dive: LRU implementation</summary>

An O(1) LRU cache combines a hash map (for O(1) key lookup) with a doubly linked list (for O(1) move-to-front and eviction from tail):

```python
class Node:
    def __init__(self, key=0, value=0):
        self.key, self.value = key, value
        self.prev = self.next = None

class LRUCache:
    def __init__(self, capacity):
        self.capacity = capacity
        self.cache = {}          # key → node
        self.head = Node()       # dummy head (most recent)
        self.tail = Node()       # dummy tail (least recent)
        self.head.next = self.tail
        self.tail.prev = self.head

    def get(self, key):
        if key not in self.cache:
            return -1
        node = self.cache[key]
        self._move_to_front(node)
        return node.value

    def put(self, key, value):
        if key in self.cache:
            self.cache[key].value = value
            self._move_to_front(self.cache[key])
            return
        if len(self.cache) >= self.capacity:
            lru = self.tail.prev
            self._remove(lru)
            del self.cache[lru.key]
        node = Node(key, value)
        self.cache[key] = node
        self._add_to_front(node)
```

This is a classic interview data structure question. The hash map provides O(1) access by key; the linked list maintains recency order with O(1) insertion and removal.

</details>

## Distributed Caching

When a single machine's memory is insufficient or fault tolerance is required, caches are distributed across multiple nodes.

**Redis** is the most widely used distributed cache. It supports strings, hashes, lists, sets, sorted sets, and streams. It offers persistence (RDB snapshots, AOF logs), replication, and clustering. Redis Cluster partitions data across multiple nodes using hash slots (16,384 slots, assigned to nodes).

**Memcached** is simpler: a pure in-memory key-value store with no persistence, no data types beyond byte strings, and no built-in clustering. It is often faster for simple get/set workloads because of its simplicity.

### Key distribution: Consistent hashing

When distributing keys across N cache nodes, the naive approach `node = hash(key) % N` is catastrophic when N changes: adding or removing one node remaps nearly every key, causing a mass cache miss.

**Consistent hashing** maps both nodes and keys onto a circular hash ring. Each key is assigned to the first node clockwise from its position. When a node is added or removed, only the keys in its arc are affected — approximately `1/N` of total keys.

**Virtual nodes** improve balance: each physical node is placed at multiple positions on the ring. This smooths out the uneven arc sizes that occur with few physical nodes.

### Cache replication

For high-availability caches, data is replicated across nodes. Redis Sentinel provides automatic failover for a primary-replica setup. Redis Cluster replicates each hash-slot partition. The trade-off: replication adds write latency and memory cost but prevents data loss on node failure.

<details>
<summary>Deep dive: Redis vs Memcached decision matrix</summary>

| Criterion | Redis | Memcached |
|-----------|-------|-----------|
| Data structures | Rich (strings, hashes, lists, sets, sorted sets) | Strings only |
| Persistence | RDB + AOF | None |
| Clustering | Built-in (Redis Cluster) | Client-side consistent hashing |
| Memory efficiency | Higher overhead per key (object headers) | Lower overhead (slab allocator) |
| Multi-threading | Single-threaded command execution (I/O threads in 6.0+) | Multi-threaded |
| Pub/sub | Yes | No |
| Lua scripting | Yes | No |

Choose Memcached when the workload is simple get/set with high throughput requirements and no persistence needs. Choose Redis for everything else.

</details>

## Cache Invalidation

Phil Karlton (attributed): "There are only two hard things in Computer Science: cache invalidation and naming things."

Cache invalidation is hard because the cache and the database are separate systems with no built-in coordination. Any strategy must balance **freshness** (how quickly the cache reflects database changes) against **complexity** (how much infrastructure is needed).

### TTL-based invalidation

Every cache entry has an expiration time. After the TTL expires, the entry is considered stale and must be re-fetched.

**Pros:** Simple. No coupling between write path and cache.
**Cons:** Data is stale for up to the TTL duration. Choosing the TTL is a tension: too short wastes cache capacity, too long serves stale data.

### Event-driven invalidation

The write path publishes an invalidation event (delete or update) to the cache:

```
Write: db.write(key, value) → publish invalidation event → cache.delete(key)
```

**Pros:** Near-real-time freshness.
**Cons:** Requires a messaging layer (Kafka, Redis Pub/Sub, change-data-capture). Missed events cause silently stale data. More complex to operate.

### Versioned keys

Append a version number or timestamp to cache keys: `user:123:v7`. On update, increment the version. Old keys expire naturally via TTL.

**Pros:** No explicit deletion needed. Multiple versions can coexist safely.
**Cons:** Cache stores multiple versions of the same data, wasting memory.

### The thundering herd problem

When a popular cache entry expires, many concurrent requests simultaneously miss the cache and all hit the database. Mitigations:

1. **Request coalescing (single-flight):** Only one request fetches from the database; others wait for the result.
2. **Early recomputation:** Refresh the cache entry before it expires (e.g., at 80% of TTL).
3. **Stale-while-revalidate:** Serve the stale entry immediately while refreshing in the background.
4. **Jittered TTLs:** Add random variation to TTLs so entries do not expire simultaneously.

<details>
<summary>Deep dive: Cache-database race conditions</summary>

The classic race condition with cache-aside and concurrent reads/writes:

1. Thread A: `UPDATE user SET name='Alice' WHERE id=1`
2. Thread A: `cache.delete('user:1')`
3. Thread B: `cache.get('user:1')` → miss
4. Thread B: `SELECT * FROM user WHERE id=1` → reads 'Alice'
5. Thread C: `UPDATE user SET name='Bob' WHERE id=1`
6. Thread C: `cache.delete('user:1')`
7. Thread B: `cache.set('user:1', {name: 'Alice'})` → stale!

Thread B's cache.set overwrites the deletion from Thread C, leaving 'Alice' in the cache while the database has 'Bob'. Mitigations include cache leases (Facebook's Memcache paper), short TTLs as a safety net, or using write-through to ensure the cache is always set by the writer.

</details>

## Interview Scenarios

Caching is a core building block in system design interviews. Interviewers expect candidates to propose caching proactively and discuss trade-offs.

### When to propose caching

- Read-heavy workloads (read:write ratio > 10:1).
- Data that changes infrequently relative to how often it is read.
- Expensive computations or slow queries that produce deterministic results.
- Latency-sensitive paths where database round-trips are unacceptable.

### What interviewers look for

1. **Where to cache:** Client, CDN, application, database query cache — and why.
2. **What to cache:** Full objects, query results, computed aggregates, session state.
3. **Eviction and invalidation:** Which policy, which TTL, how to handle staleness.
4. **Failure handling:** Cache as a performance optimization, not a correctness requirement. What happens when the cache is down?
5. **Scaling:** How the cache grows with traffic — single node vs. distributed, consistent hashing, replication.

### Cache stampede

A variant of the thundering herd: on cold start (or after a cache flush), every key is a miss. The database receives the full production load with zero cache absorption. Mitigations:

- **Cache warming:** Pre-populate the cache before directing traffic.
- **Gradual traffic shift:** Ramp up traffic to the new cache nodes progressively.
- **Request coalescing:** As above, to prevent duplicate fetches for the same key.

### Common mistakes in interviews

1. Treating the cache as the source of truth (it is not — the database is).
2. Ignoring invalidation — proposing a cache without explaining how it stays fresh.
3. Proposing caching for write-heavy workloads where the hit rate would be low.
4. Forgetting to discuss failure modes — what happens when Redis is down?
5. Using a cache to paper over a fundamentally slow query instead of fixing the query.
