Most production databases need to serve more data than a single machine can store and more queries than a single machine can handle. Replication and partitioning are the two fundamental techniques for scaling databases beyond a single node. Replication copies the same data to multiple machines for redundancy and read throughput. Partitioning splits data across machines so each handles a subset.

**Prerequisites:** Basic understanding of relational databases, SQL, and client-server architecture.

## Database Replication

**Replication** maintains copies of the same data on multiple nodes. The primary goals are fault tolerance (surviving node failures), read scalability (distributing read load), and reduced latency (placing data closer to users geographically).

Three main replication architectures exist:

**Leader-follower (master-slave):** One node (the leader) accepts all writes. The leader streams changes to follower nodes via a replication log. Followers serve read queries. This is the most common architecture — used by PostgreSQL, MySQL, MongoDB (replica sets), and Redis.

**Multi-leader:** Multiple nodes accept writes independently. Each leader replicates its changes to the others. Useful for multi-datacenter deployments where each datacenter has a local leader. The main challenge is conflict resolution when two leaders concurrently modify the same record.

**Leaderless (Dynamo-style):** Writes go to multiple nodes simultaneously. Reads query multiple nodes and reconcile differences. No single point of failure for writes. Used by Cassandra, Riak, and Amazon DynamoDB. Requires quorum protocols: a write succeeds if acknowledged by W nodes, a read succeeds if R nodes respond, and correctness requires W + R > N (where N is the total replica count).

<details>
<summary>Deep dive: Synchronous vs asynchronous replication</summary>

In **synchronous** replication, the leader waits for at least one follower to confirm the write before acknowledging it to the client. What "confirm" means varies by system: (a) acknowledge receipt of the log entry, (b) write the entry to durable storage (fsync), or (c) apply the write to the follower's queryable state. Each level provides stronger durability guarantees at the cost of additional latency. Most systems default to (a) or (b). Regardless of level, synchronous replication increases write latency and a slow or crashed follower blocks writes.

In **asynchronous** replication, the leader acknowledges the write immediately after persisting locally. Followers catch up in the background. This maximises write throughput and availability but risks data loss if the leader crashes before followers replicate the latest writes.

**Semi-synchronous** replication (used by MySQL's default configuration) makes one follower synchronous and the rest asynchronous. If the synchronous follower falls behind, another follower is promoted to synchronous. This guarantees at least one follower has an up-to-date copy without blocking writes on all followers.

</details>

## Replication Lag and Consistency

Asynchronous replication introduces **replication lag** — the delay between a write on the leader and its appearance on followers. Lag is typically milliseconds to seconds, but can grow to minutes or more under heavy load or network issues.

Replication lag causes several consistency anomalies:

**Read-after-write inconsistency:** A user writes data, then immediately reads it back from a stale follower. The user sees their old data and believes the write failed.

**Non-monotonic reads:** A user reads from follower A (which has recent data), then reads from follower B (which is further behind). The user sees data go "backwards in time."

**Causal ordering violations:** A user writes a reply to a post. Another user sees the reply on one follower but not the original post on another follower.

Mitigation strategies include:
- **Read-your-writes:** Route a user's reads for recently modified data to the leader. Track the user's last write timestamp and compare it against follower replication positions.
- **Monotonic reads:** Pin each user's session to a specific follower (session affinity), ensuring they always read from the same replica.
- **Consistent prefix reads:** Ensure causally related writes are always replicated in order (partition-level ordering or causal consistency protocols).

<details>
<summary>Deep dive: Conflict resolution in multi-leader setups</summary>

When two leaders concurrently modify the same record, a conflict arises. Common resolution strategies:

- **Last-write-wins (LWW):** Attach a timestamp to each write; the latest timestamp wins. Simple but loses data — the "loser" write is silently discarded. Used by Cassandra by default.
- **Merge/CRDT:** Use conflict-free replicated data types that automatically merge concurrent updates (e.g., counters, sets, registers). No data loss but limited to specific data structures.
- **Application-level resolution:** Store all conflicting versions and let the application resolve them (e.g., present both versions to the user). Used by CouchDB.

In practice, the best strategy depends on the data model. Financial data typically avoids multi-leader replication entirely because conflict resolution is unacceptable for monetary transactions.

</details>

## Partitioning Strategies

**Partitioning** (also called sharding) divides a dataset across multiple nodes so each node stores and serves only a subset of the data. The goal is to distribute both data storage and query load evenly.

**Horizontal partitioning** splits rows across nodes. Each partition has the same columns but different rows. This is the common meaning of "sharding."

**Vertical partitioning** splits columns across nodes. For example, storing user profiles on one node and user activity logs on another. Less common as a standalone strategy; more often seen as a decomposition into separate services.

Three primary horizontal partitioning strategies exist:

**Range-based partitioning:** Assign contiguous key ranges to each partition (e.g., users A–F on partition 1, G–M on partition 2). Supports efficient range scans. Risk: uneven distribution if keys are not uniformly distributed.

**Hash-based partitioning:** Apply a hash function to the partition key and assign hash ranges to partitions. Distributes data uniformly regardless of key distribution. Destroys key ordering — range scans require scatter-gather across all partitions.

**Directory-based partitioning:** A lookup table maps each key to its partition. Maximum flexibility but the directory is a single point of failure and a potential bottleneck.

```
Range-based:    [A–F] → P1    [G–M] → P2    [N–S] → P3    [T–Z] → P4
Hash-based:     hash(key) % 4 → P0..P3
Directory:      lookup_table[key] → partition
```

<details>
<summary>Deep dive: Compound partition keys</summary>

Some databases (Cassandra, DynamoDB) support **compound partition keys** with two parts: a partition key that determines placement and a clustering key that determines sort order within a partition.

For example, a time-series table for sensor data might use `(sensor_id, timestamp)` where `sensor_id` is the partition key and `timestamp` is the clustering key. All readings from one sensor co-locate on a single partition, sorted by time. This enables efficient range queries within a sensor ("readings from the last hour") while distributing data evenly across sensors.

</details>

## Partitioning Challenges

Partitioning introduces several problems that do not exist with a single-node database:

**Hotspots:** Even with hash partitioning, some keys may receive disproportionate traffic. A celebrity's social media profile, a popular product listing, or a viral post all create hotspots where one partition handles far more load than others.

**Rebalancing:** Adding or removing nodes requires moving data between partitions. With simple modulo hashing (hash(key) % N), changing N remaps nearly every key — a catastrophic data migration. **Consistent hashing** solves this by mapping keys and nodes to a ring; adding a node moves only ~K/N keys on average.

**Cross-partition queries:** Queries that span multiple partitions (e.g., "find all orders where total > $1000" across all user partitions) require scatter-gather: query every partition and merge results. This is significantly slower than single-partition queries.

**Secondary indexes:** A secondary index (e.g., indexing orders by product_id when partitioned by user_id) is problematic. Two approaches:
- **Local (document-partitioned) indexes:** Each partition maintains its own secondary index covering only local data. Fast writes (index update is local) but reads require scatter-gather across all partitions.
- **Global (term-partitioned) indexes:** A single global index partitioned by the index term. Fast reads (single-partition lookup) but writes must update the index on a different partition (cross-partition write).

<details>
<summary>Deep dive: Consistent hashing and virtual nodes</summary>

In consistent hashing, both keys and nodes are mapped to positions on a hash ring (0 to 2^32 − 1). A key is assigned to the first node clockwise from its position. Adding a node only reassigns keys between the new node and its clockwise neighbor.

**Virtual nodes (vnodes)** address the problem of uneven distribution with few physical nodes. Each physical node claims multiple positions on the ring (e.g., 256 vnodes). This spreads load more evenly and improves rebalancing: when a node is added, it takes small slices of data from many nodes rather than a large chunk from one.

Cassandra, DynamoDB, and Riak all use consistent hashing with virtual nodes.

</details>

## Replication and Partitioning Together

Production databases typically combine both techniques: data is partitioned across multiple nodes, and each partition is replicated to multiple nodes for fault tolerance.

A typical setup with 3 partitions and replication factor 3:

```
Partition 1: Node A (leader), Node B (follower), Node C (follower)
Partition 2: Node B (leader), Node C (follower), Node D (follower)
Partition 3: Node C (leader), Node D (follower), Node A (follower)
```

Each node stores multiple partition replicas. Leader assignment is distributed across nodes so no single node handles all writes. This is the standard architecture for distributed databases like Cassandra, CockroachDB, and MongoDB sharded clusters.

**Failure handling:** When a node fails, the remaining replicas for each of its partitions continue serving reads. If the failed node was a partition leader, a follower is promoted. The system remains available (with reduced redundancy) while the failed node is replaced and its data is re-replicated.

**Topology considerations:**
- **Replication factor** determines how many copies of each partition exist. Higher factors improve durability and read throughput but consume more storage and network bandwidth.
- **Rack/zone awareness** places replicas in different failure domains (racks, availability zones, data centers) so a single physical failure cannot take down all copies of a partition.

## Interview Scenarios

System design interviews frequently ask about partitioning and replication decisions. The key is matching the strategy to the access patterns.

**When to partition:** When a single node cannot handle the data volume or write throughput. Read-heavy workloads can often be served by replication alone (leader + read replicas).

**Choosing a partition key:** Select a key that distributes writes evenly AND co-locates data that is frequently queried together. Common mistakes:
- Partitioning by timestamp creates a hot partition for recent writes.
- Partitioning by user_id is good for user-centric queries but bad for global analytics.
- Composite keys (user_id + date bucket) can balance distribution with query locality.

**Cross-shard joins:** Avoided in most sharded databases. Strategies include:
- **Denormalization:** Store redundant data so queries can be served from a single partition.
- **Application-level joins:** Query multiple partitions and join in application code.
- **Data warehousing:** Replicate data into an analytics store (e.g., BigQuery, Snowflake) for cross-partition analytics.

**Interview walkthrough pattern:**
1. Estimate data volume and growth rate.
2. Identify primary access patterns (reads vs writes, point lookups vs range scans).
3. Choose partitioning strategy based on access patterns.
4. Determine replication strategy based on consistency and availability requirements.
5. Address hotspots, rebalancing, and cross-partition query needs.
6. Discuss failure modes and recovery.
