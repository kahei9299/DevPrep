TCP and UDP are the two primary transport-layer protocols of the Internet. Understanding their mechanisms, trade-offs, and when to use each is essential for systems programming, network debugging, and technical interviews — especially in latency-sensitive domains like high-frequency trading.

**Prerequisites:** Basic understanding of IP addresses and the concept of network layering (application → transport → network → link).

## Transport Layer Overview

The **transport layer** (Layer 4 in the OSI model, or the transport layer in the TCP/IP model) provides end-to-end communication between processes running on different hosts. The network layer (IP) routes packets between hosts, but it is the transport layer that delivers data to the correct *process* on that host.

**Multiplexing and demultiplexing** is the core service. Each transport-layer segment carries a **source port** and **destination port** (both 16-bit, range 0–65535). The OS uses the destination port to deliver incoming data to the correct application socket. This allows multiple applications on the same machine to communicate over the network simultaneously.

| Port range | Name | Examples |
|-----------|------|----------|
| 0–1023 | Well-known (privileged) | HTTP (80), HTTPS (443), SSH (22), DNS (53) |
| 1024–49151 | Registered | MySQL (3306), PostgreSQL (5432) |
| 49152–65535 | Ephemeral (dynamic) | Assigned by the OS for client-side connections |

The two transport protocols in widespread use — TCP and UDP — offer fundamentally different service models. TCP provides reliable, ordered byte-stream delivery with flow and congestion control. UDP provides a minimal, best-effort datagram service. Neither protocol provides encryption on its own; TLS operates above the transport layer.

## TCP: Reliable Stream Delivery

**Transmission Control Protocol (TCP)** provides a reliable, ordered, connection-oriented byte stream between two endpoints. It is the workhorse of the Internet: HTTP, HTTPS, SSH, SMTP, and most application protocols run over TCP.

### Connection establishment: the three-way handshake

Before data can flow, TCP establishes a connection:

1. **SYN:** The client sends a segment with the SYN flag set, containing its **initial sequence number (ISN)**.
2. **SYN+ACK:** The server responds with both SYN and ACK flags. It acknowledges the client's ISN (ack = client_ISN + 1) and provides its own ISN.
3. **ACK:** The client sends an ACK acknowledging the server's ISN (ack = server_ISN + 1).

```
Client                          Server
  |---- SYN, seq=x ------------>|
  |<--- SYN+ACK, seq=y, ack=x+1|
  |---- ACK, seq=x+1, ack=y+1 ->|
  |        (connection open)     |
```

The handshake adds one round-trip time (RTT) of latency before any application data is exchanged. TCP Fast Open (TFO, RFC 7413) allows data in the SYN packet on subsequent connections to reduce this, but it is not universally deployed.

### Sequence numbers, acknowledgements, and retransmission

TCP numbers every byte in the stream. The **sequence number** in each segment identifies the first byte of that segment's payload. The receiver sends **cumulative acknowledgements**: an ACK with ack=N means "I have received all bytes up to N−1; send me byte N next."

If the sender does not receive an ACK within a **retransmission timeout (RTO)**, it retransmits the segment. Modern TCP also uses **fast retransmit**: if the sender receives three duplicate ACKs (indicating a gap), it retransmits the missing segment immediately without waiting for the timeout.

### Flow control

The receiver advertises a **receive window (rwnd)** — the amount of buffer space it has available. The sender must not have more than rwnd bytes of unacknowledged data in flight. This prevents a fast sender from overwhelming a slow receiver.

### Congestion control

TCP's congestion control prevents the sender from overwhelming the *network*. The sender maintains a **congestion window (cwnd)** that grows during **slow start** (exponential growth until a threshold) and **congestion avoidance** (linear growth). On packet loss, cwnd is reduced.

The effective sending rate is limited by **min(rwnd, cwnd)** — the smaller of the receiver's capacity and the network's estimated capacity.

<details>
<summary>Deep dive: congestion control algorithms</summary>

The original TCP congestion control (Tahoe/Reno) uses packet loss as the congestion signal:
- **Slow start:** cwnd starts at 1 MSS (maximum segment size) and doubles every RTT until it reaches `ssthresh`.
- **Congestion avoidance:** cwnd grows by 1 MSS per RTT (additive increase).
- **On loss (timeout):** cwnd resets to 1 MSS, ssthresh = cwnd/2 (Tahoe).
- **On loss (3 dup ACKs):** cwnd = cwnd/2, then linear growth (Reno's fast recovery).

Modern algorithms like **CUBIC** (Linux default) and **BBR** (Google) use different signals:
- CUBIC uses a cubic function of time since last loss, achieving faster recovery on high-bandwidth paths.
- BBR estimates the bottleneck bandwidth and minimum RTT, aiming to keep the pipe full without filling buffers. It does not rely on packet loss as a primary signal.

In low-latency environments (HFT, data centers), TCP congestion control can introduce unwanted latency spikes. Some systems use kernel bypass (DPDK, Solarflare OpenOnload) or custom transport protocols to avoid this entirely.

</details>

### Connection teardown

TCP uses a four-way close (FIN, ACK, FIN, ACK) or a three-way close if the second FIN is piggybacked on the first ACK. After closing, the initiating side enters **TIME_WAIT** state for 2×MSL (maximum segment lifetime, typically 60 seconds) to ensure delayed segments do not corrupt a new connection on the same port tuple.

## UDP: Lightweight Datagrams

**User Datagram Protocol (UDP)** is a minimal, connectionless transport protocol. It adds almost nothing beyond IP: just port multiplexing and an optional checksum.

### Header format

The UDP header is exactly **8 bytes**:

```
 0      7 8     15 16    23 24    31
+--------+--------+--------+--------+
|   Source Port    |  Dest Port     |
+--------+--------+--------+--------+
|     Length       |   Checksum     |
+--------+--------+--------+--------+
```

Compare with TCP's minimum 20-byte header (plus options). UDP's small header contributes to lower per-packet overhead.

### What UDP does NOT provide

- **No connection establishment** — no handshake, no state maintained.
- **No reliability** — lost packets are not retransmitted.
- **No ordering** — packets may arrive out of order.
- **No flow control** — a fast sender can overwhelm a slow receiver.
- **No congestion control** — UDP will happily flood the network.

### When UDP makes sense

| Use case | Why UDP | Example |
|----------|---------|---------|
| Real-time media | Retransmitted frames arrive too late to display | VoIP, video conferencing, live streaming |
| High-frequency updates | Stale data is replaced by the next update | Game state, market data feeds, sensor telemetry |
| Small request-response | Connection setup overhead exceeds the query cost | DNS queries (< 512 bytes), NTP |
| Multicast/broadcast | TCP is point-to-point only | Service discovery, mDNS, multicast video |
| Custom reliability | Application implements its own protocol over UDP | QUIC (HTTP/3), game netcode with selective retransmission |

<details>
<summary>Deep dive: QUIC and the future of transport</summary>

QUIC (RFC 9000) is a transport protocol built on top of UDP. It provides TCP-like reliability, TLS 1.3 encryption, and multiplexed streams — all without head-of-line blocking between streams. QUIC achieves 0-RTT connection establishment for repeat connections.

QUIC runs over UDP because deploying a new transport protocol directly over IP is impractical — middleboxes (firewalls, NATs, load balancers) are configured to pass TCP and UDP but typically drop unknown protocol numbers. By running over UDP, QUIC piggybacks on existing network infrastructure.

HTTP/3 (RFC 9114) uses QUIC as its transport, replacing TCP+TLS. Major browsers and CDNs already support it.

</details>

## TCP vs UDP Trade-offs

| Property | TCP | UDP |
|----------|-----|-----|
| Connection | Connection-oriented (stateful) | Connectionless (stateless) |
| Reliability | Guaranteed delivery via retransmission | Best-effort — application must handle loss |
| Ordering | In-order byte stream | No ordering guarantee |
| Flow control | Yes (receive window) | No |
| Congestion control | Yes (cwnd, slow start, etc.) | No |
| Header size | 20–60 bytes | 8 bytes |
| Latency overhead | Handshake (1 RTT) + retransmission delays | None — send immediately |
| Multicast | Not supported | Supported |
| Use case fit | Correctness-critical (web, file transfer, APIs) | Latency-critical or loss-tolerant (media, games, market data) |

**Head-of-line (HOL) blocking** is TCP's most significant latency problem. Because TCP guarantees in-order delivery, a single lost packet blocks delivery of all subsequent packets in the stream — even if those later packets have already arrived and are buffered. This is particularly harmful for multiplexed connections (e.g., HTTP/2 over TCP) where independent requests share one stream.

**The practical decision:** Use TCP unless you have a specific reason not to. TCP's reliability is correct by default and handles edge cases (packet loss, reordering, duplication) that most application developers do not want to implement manually. Switch to UDP when: (a) the application tolerates loss, (b) latency is more important than reliability, or (c) multicast is required.

## Socket Programming Basics

The **Berkeley (BSD) socket API** is the standard interface for network programming on Unix-like systems. The same concepts apply across languages, though the exact API varies.

### TCP server lifecycle

```python
import socket

# 1. Create a TCP socket
server = socket.socket(socket.AF_INET, socket.SOCK_STREAM)

# 2. Bind to an address and port
server.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
server.bind(('0.0.0.0', 8080))

# 3. Start listening (backlog = max queued connections)
server.listen(5)

# 4. Accept a connection (blocks until a client connects)
conn, addr = server.accept()
print(f"Connected by {addr}")

# 5. Receive and send data
data = conn.recv(1024)
conn.sendall(data)  # echo back

# 6. Close
conn.close()
server.close()
```

### UDP sender and receiver

```python
import socket

# Receiver
sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
sock.bind(('0.0.0.0', 9999))
data, addr = sock.recvfrom(1024)

# Sender (no bind needed for client)
sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
sock.sendto(b'hello', ('127.0.0.1', 9999))
```

Key differences: UDP uses `SOCK_DGRAM`, has no `listen`/`accept` (connectionless), and uses `sendto`/`recvfrom` with explicit addresses.

### Blocking vs non-blocking

By default, socket operations **block**: `accept()` waits for a connection, `recv()` waits for data. For servers handling multiple clients, options include:

- **Non-blocking sockets** (`setblocking(False)`) with `select`/`poll`/`epoll`.
- **Multi-threading** (one thread per connection).
- **Async I/O** (Python `asyncio`, Node.js event loop, C++ `io_uring`).

<details>
<summary>Deep dive: epoll and high-performance I/O</summary>

On Linux, `epoll` is the preferred I/O multiplexing mechanism for high-performance servers. Unlike `select` (O(n) per call) or `poll` (O(n) per call), `epoll` returns only the file descriptors that are ready, achieving O(1) for each ready event in the common case.

```c
int epfd = epoll_create1(0);
struct epoll_event ev = {.events = EPOLLIN, .data.fd = listen_fd};
epoll_ctl(epfd, EPOLL_CTL_ADD, listen_fd, &ev);

struct epoll_event events[MAX_EVENTS];
int n = epoll_wait(epfd, events, MAX_EVENTS, -1);
for (int i = 0; i < n; i++) {
    if (events[i].data.fd == listen_fd)
        // accept new connection
    else
        // read from existing connection
}
```

For ultra-low-latency applications, `io_uring` (Linux 5.1+) provides even lower overhead by using shared ring buffers between user space and kernel, avoiding system call overhead entirely for batched I/O operations.

</details>

## Interview Patterns

### Common interview questions

1. **"Explain the TCP three-way handshake."** See §TCP above. Mention SYN, SYN+ACK, ACK, initial sequence numbers, and why three steps (not two) are needed.

2. **"When would you choose UDP over TCP?"** Frame in terms of the application's tolerance for loss vs. its sensitivity to latency. Give concrete examples: real-time media, game state, market data.

3. **"What is head-of-line blocking?"** A lost TCP segment blocks delivery of all subsequent data until it is retransmitted. This is why HTTP/3 uses QUIC (over UDP) with independent streams.

4. **"What is Nagle's algorithm, and when should it be disabled?"** Nagle's algorithm buffers small outgoing TCP segments until either (a) the previous segment is acknowledged or (b) enough data accumulates to fill an MSS. This reduces the number of small packets ("tinygrams") on the network.

   **Disable it** (`TCP_NODELAY`) when latency matters more than bandwidth efficiency — interactive applications, RPC calls, trading systems. With Nagle enabled, a small message may sit in the buffer for up to one RTT before being sent.

   ```python
   sock.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
   ```

5. **"Explain TCP's TIME_WAIT state."** After actively closing a connection, the closing side enters TIME_WAIT for 2×MSL (~60s). This ensures that (a) the final ACK reaches the peer (if lost, the peer retransmits its FIN) and (b) delayed segments from the old connection do not contaminate a new connection on the same 4-tuple. In high-connection-rate servers, TIME_WAIT accumulation can exhaust ephemeral ports — mitigated with `SO_REUSEADDR`/`SO_REUSEPORT`.

### Latency-sensitive scenarios

In **high-frequency trading (HFT)** and **low-latency systems**, the choice between TCP and UDP — and the specific configuration of TCP — has measurable impact:

- **Market data feeds** typically use UDP multicast: one sender, many receivers. However, loss tolerance depends on feed type. Level-1/top-of-book data is superseding — the latest quote overwrites the previous, so a missed intermediate update is harmless. Incremental order-book updates (add/modify/cancel) are not superseding — a missed message leaves the local book in an inconsistent state, requiring gap detection and retransmission or snapshot recovery.
- **Order entry** typically uses TCP with `TCP_NODELAY` enabled and Nagle disabled: every order must be delivered, but each byte of latency matters.
- **Kernel bypass networking** (DPDK, Solarflare OpenOnload, Mellanox VMA) replaces the entire kernel TCP/UDP stack with a user-space implementation, eliminating context switches and achieving sub-microsecond latencies.
- **Busy-polling** (`SO_BUSY_POLL`) trades CPU for latency by spinning in user space rather than sleeping and waiting for an interrupt.
