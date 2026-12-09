Load balancing distributes incoming network traffic across multiple servers to prevent any single machine from becoming a bottleneck. It is a foundational concept in system design interviews and a building block for every scalable architecture.

**Prerequisites:** Basic understanding of TCP/IP networking, HTTP request/response cycle, and client-server architecture.

## What Is Load Balancing?

A **load balancer** sits between clients and a pool of backend servers. It receives every incoming request and forwards it to one of the available servers according to a selection algorithm. The client communicates only with the load balancer's address — the backend servers are invisible.

The core motivations:

- **Horizontal scaling.** Adding more servers behind a load balancer increases capacity without replacing existing hardware. This is cheaper and more resilient than scaling vertically (buying a bigger machine).
- **High availability.** If a server fails, the load balancer detects the failure and stops routing traffic to it. Remaining servers absorb the load. No single server is a single point of failure — although the load balancer itself can be, which is why production deployments use redundant load balancers (active-passive or active-active pairs).
- **Even utilisation.** Without balancing, DNS round robin or client-side selection can create hotspots. A load balancer continuously distributes traffic based on real-time server health and capacity.

Common deployment positions:

```
Client → [Load Balancer] → Application Servers → [Load Balancer] → Database Replicas
```

Load balancers can appear at every tier: between clients and web servers, between web servers and application servers, and between application servers and database read replicas.

<details>
<summary>Deep dive: Load balancer as a reverse proxy</summary>

A load balancer is a specialised form of **reverse proxy** — a server that accepts client requests on behalf of backend servers. The distinction: all load balancers are reverse proxies, but not all reverse proxies load-balance. A reverse proxy might serve a single backend for TLS termination, caching, or compression.

In practice, tools like NGINX, HAProxy, and Envoy serve both roles. Cloud offerings (AWS ALB/NLB, GCP Cloud Load Balancing) integrate load balancing with TLS termination, WAF, and observability.

The load balancer itself can become a bottleneck or single point of failure. Mitigation strategies:
- **Active-passive failover:** A standby LB takes over via a floating IP (VRRP/keepalived) if the primary fails.
- **Active-active:** Multiple LBs share traffic via DNS or anycast. Each can handle the full load independently.
- **DNS-level redundancy:** Multiple LB IPs in DNS records; clients retry on failure.

</details>

## Load Balancing Algorithms

The selection algorithm determines which backend receives each request. The right choice depends on whether backends are homogeneous, whether requests are uniform, and whether session affinity is needed.

**Round robin** cycles through servers in order: request 1 → server A, request 2 → server B, request 3 → server C, then back to A. Simple and effective when servers have equal capacity and requests have similar cost.

**Weighted round robin** assigns a weight to each server proportional to its capacity. A server with weight 3 receives three times as many requests as a server with weight 1. Use when servers have different hardware specs.

**Least connections** routes each new request to the server with the fewest active connections. This naturally adapts to slow requests — a server processing a long query accumulates connections and receives fewer new ones. Good for workloads with variable request duration.

**IP hash** computes a hash of the client's IP address and maps it to a server. The same client IP always reaches the same server, providing session affinity without cookies. Drawback: if a server is removed, all its clients are remapped.

**Consistent hashing** arranges servers on a virtual ring. Each request key hashes to a point on the ring and is served by the next server clockwise. Adding or removing a server remaps only ~1/n of the keys. Widely used in distributed caches (Memcached, Redis clusters) and CDNs.

<details>
<summary>Deep dive: Consistent hashing and virtual nodes</summary>

Basic consistent hashing can produce uneven load because servers may be clustered on the ring. **Virtual nodes** solve this: each physical server is mapped to multiple points on the ring (e.g., 150 virtual nodes per server). This distributes the ring positions more uniformly.

When a server is added with v virtual nodes, it takes ~v/(total virtual nodes) of the key space — a small, predictable fraction. When a server is removed, its virtual nodes' ranges are absorbed by their ring successors.

Amazon DynamoDB, Apache Cassandra, and Riak all use consistent hashing with virtual nodes for partition assignment.

</details>

## Layer 4 vs Layer 7 Load Balancing

Load balancers operate at different layers of the network stack, with significant trade-offs.

**Layer 4 (transport)** load balancers make routing decisions based on TCP/UDP header information: source IP, destination IP, and port numbers. They do not inspect the application payload.

L4 load balancers have two implementation models with different performance characteristics:

- **Packet forwarding (NAT/DSR):** The LB rewrites IP/port headers and forwards packets without terminating the TCP connection. The backend can reply directly to the client via **Direct Server Return (DSR)**, bypassing the LB on the return path. This yields the highest throughput since the LB handles only inbound traffic. Examples: Linux IPVS, Maglev.
- **TCP proxy:** The LB terminates the client TCP connection and opens a separate connection to the backend. This adds connection setup overhead but allows the LB to perform connection pooling and observability. Examples: HAProxy in TCP mode, AWS NLB.

Both are "L4" — neither inspects application-layer content — but DSR/NAT implementations can handle an order of magnitude more traffic than TCP-proxy implementations because they avoid per-connection state for return traffic.

- Cannot make decisions based on HTTP headers, URL paths, cookies, or request content.
- Examples: AWS NLB, Linux IPVS, HAProxy in TCP mode.

**Layer 7 (application)** load balancers terminate the client's connection, parse the application protocol (typically HTTP/HTTPS), and make routing decisions based on the request content.

- Can route based on URL path (`/api/*` → service A, `/static/*` → CDN), HTTP headers (host-based routing for multi-tenant systems), cookies (session affinity), and request body.
- Can modify requests and responses: add headers, rewrite URLs, compress responses, cache content.
- Must terminate TLS, buffer the full HTTP request, and manage two TCP connections (client-to-LB and LB-to-backend). This adds latency.
- Examples: AWS ALB, NGINX, Envoy, HAProxy in HTTP mode.

| Aspect | Layer 4 | Layer 7 |
|--------|---------|---------|
| Routing basis | IP + port | URL, headers, cookies, body |
| Latency overhead | Minimal | Higher (TLS termination, HTTP parsing) |
| Throughput | Very high (DSR possible) | Lower (proxies full payload) |
| Content awareness | None | Full |
| TLS termination | Optional (passthrough) | Required |
| Use case | High-throughput TCP services, database connections | HTTP APIs, microservices, content routing |

## Health Checks and Failover

A load balancer must detect when a backend is unhealthy and stop sending it traffic. Two approaches exist, often used together.

**Active health checks** send periodic probes to each backend — typically an HTTP GET to a `/health` endpoint. If a backend fails to respond correctly for a configurable number of consecutive probes (e.g., 3 failures at 5-second intervals), it is marked unhealthy and removed from the pool. When probes succeed again, it is restored.

```
LB → GET /health → Backend A → 200 OK (healthy)
LB → GET /health → Backend B → timeout (failure count: 1/3)
```

**Passive health checks** monitor real client traffic. If a backend returns too many 5xx errors or connection timeouts within a time window, it is marked unhealthy. No synthetic traffic is generated — the check piggybacks on real requests.

| Aspect | Active | Passive |
|--------|--------|---------|
| Detection speed | Bounded by probe interval | Immediate (on real traffic) |
| Traffic overhead | Synthetic probes consume bandwidth | None |
| Zero-traffic detection | Yes — probes continue even with no client traffic | No — requires real requests to detect failure |
| False positives | Possible if health endpoint is misleading | Possible if transient errors trigger threshold |

**Graceful degradation:** When a server is marked unhealthy, existing connections may be allowed to drain (connection draining) rather than being terminated immediately. New requests go to healthy servers; in-flight requests on the failing server complete or time out.

<details>
<summary>Deep dive: Health check design</summary>

A good `/health` endpoint checks more than "the process is running." It should verify:
- The application can reach its database (a lightweight query like `SELECT 1`).
- Critical dependencies (cache, message queue) are reachable.
- The application is not in a degraded state (e.g., out of disk space, too many open file descriptors).

A shallow health check (just return 200) can mask deep failures — the process is alive but cannot serve requests. A deep health check that queries every dependency is slow and fragile. A common compromise: a **liveness** endpoint (is the process alive?) for fast probes and a **readiness** endpoint (can it serve traffic?) for routing decisions.

Kubernetes formalises this with `livenessProbe` (restart if failing) and `readinessProbe` (remove from service if failing).

</details>

## Advanced Patterns

**Global Server Load Balancing (GSLB)** routes users to the data centre with the lowest expected latency — typically approximated by geographic proximity, though network topology does not always follow geography (a user geographically closer to DC-A might have lower latency to DC-B due to peering arrangements or submarine cable paths). Implementations:

- **GeoDNS** resolves DNS queries to different IPs based on the client's resolver location. Simple to deploy but limited by DNS caching and TTL compliance.
- **Anycast** advertises the same IP address from multiple locations via BGP. The network routes packets to the nearest announcement. Used by CDNs (Cloudflare, Google) and DNS providers. Failover happens at the BGP level (seconds to minutes).
- **Global traffic managers** (AWS Global Accelerator, GCP Cloud Load Balancing) combine anycast with health-aware routing — failed regions are drained automatically.

**Sticky sessions (session affinity)** pin a client to a specific backend for the duration of a session. Implemented via:
- A load-balancer-injected cookie containing the backend server ID.
- Source IP hashing.
- Application-level session tokens.

Sticky sessions simplify applications that store session state in server-local memory, but they create a fragile coupling: if the pinned server fails, the session is lost. Production systems prefer **external session stores** (Redis, Memcached, database) to decouple session data from server identity.

**Rate limiting and throttling** at the load balancer layer can protect backends from traffic spikes. L7 load balancers can enforce per-client rate limits based on API keys, IP addresses, or JWT claims.

## Interview Scenarios

Load balancers appear in nearly every system design interview. The interviewer expects understanding of placement, algorithm choice, and failure modes.

**Common questions:**

1. *"Where would you put load balancers in this architecture?"* — Between every tier where horizontal scaling occurs: clients → web servers, web servers → app servers, app servers → databases (for read replicas).

2. *"How do you handle a load balancer being a single point of failure?"* — Active-passive or active-active redundancy. Active-passive uses a standby LB with a floating virtual IP (VRRP). Active-active uses DNS with multiple LB IPs or anycast.

3. *"Your service has both stateless API calls and stateful WebSocket connections. How do you load-balance both?"* — Stateless calls: least connections or round robin. WebSocket connections: consistent hashing by connection ID for affinity, with graceful drain on rebalance.

4. *"The service handles 100K requests/second. L4 or L7?"* — If content routing is not needed, L4 for maximum throughput and minimal latency. If you need path-based routing, TLS termination, or header inspection, L7 — but be prepared to discuss the capacity of the LB itself.

**Key points to communicate in an interview:**

- Load balancing is not just an algorithm — it involves health checking, failover, TLS, and session management.
- Always address the LB itself as a potential failure point.
- Distinguish between the algorithm (how to pick a server) and the layer (what information is available to make the decision).
- Mention consistent hashing when discussing caches or stateful services — interviewers specifically listen for it.
