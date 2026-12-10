Graphs are one of the most versatile data structures in computer science, modeling relationships between objects — from social networks and road maps to dependency chains and web links. Understanding how to represent and traverse graphs is essential for technical interviews and real-world software engineering.

**Prerequisites:** Arrays, hash maps, queues, stacks, recursion.

## Graph Terminology

A **graph** G = (V, E) consists of a set of **vertices** (nodes) V and a set of **edges** E connecting pairs of vertices.

| Term | Definition |
|------|-----------|
| Directed graph (digraph) | Edges have a direction: (u, v) ≠ (v, u) |
| Undirected graph | Edges are bidirectional: {u, v} = {v, u} |
| Weighted graph | Each edge carries a numeric weight (cost, distance) |
| Degree | Number of edges incident to a vertex. In digraphs: in-degree + out-degree |
| Path | A sequence of vertices connected by edges |
| Cycle | A path that starts and ends at the same vertex |
| Connected | Every vertex is reachable from every other vertex (undirected) |
| DAG | Directed Acyclic Graph — a directed graph with no cycles |

**Common representations of edges:**
- An edge between vertices 0 and 1 in an undirected graph: {0, 1}
- A directed edge from 0 to 1: (0, 1)
- A weighted edge: (0, 1, weight=5)

<details>
<summary>Deep dive: Graph density</summary>

A graph is **sparse** when E is much less than V² (e.g., road networks where each intersection connects to ~4 roads), and **dense** when E approaches V² (e.g., a tournament bracket where every pair plays). The maximum number of edges is V(V-1)/2 for undirected and V(V-1) for directed graphs.

Density affects which representation and algorithms are efficient. Most real-world graphs are sparse — social networks, the web, and biological networks all have average degree far less than V.

</details>

## Adjacency List vs Adjacency Matrix

The two standard graph representations trade off space against edge-lookup speed.

### Adjacency List

Each vertex stores a list of its neighbors. For weighted graphs, each entry includes the weight.

```python
# Undirected graph with 4 vertices
graph = {
    0: [1, 2],
    1: [0, 3],
    2: [0, 3],
    3: [1, 2]
}
```

| Operation | Time |
|-----------|------|
| Check edge (u, v) | O(degree(u)) |
| List neighbors of u | O(degree(u)) |
| Add edge | O(1) |
| Space | O(V + E) |

### Adjacency Matrix

A V×V matrix where `matrix[u][v]` indicates whether edge (u, v) exists (or its weight).

```python
# Same graph as above
matrix = [
    [0, 1, 1, 0],
    [1, 0, 0, 1],
    [1, 0, 0, 1],
    [0, 1, 1, 0]
]
```

| Operation | Time |
|-----------|------|
| Check edge (u, v) | O(1) |
| List neighbors of u | O(V) |
| Add edge | O(1) |
| Space | O(V²) |

**When to use which:** Adjacency lists for sparse graphs (most interview problems and real-world scenarios). Adjacency matrices for dense graphs or when frequent O(1) edge-existence checks are needed.

<details>
<summary>Deep dive: Practical adjacency list variants</summary>

In interviews, Python `dict[int, list[int]]` is the standard adjacency list. In production code, alternatives include:

- **Hash set neighbors:** `dict[int, set[int]]` gives O(1) expected edge-existence checks at the cost of higher memory per edge.
- **Sorted arrays:** Enable binary search O(log degree) for edge lookup, useful for static graphs.
- **CSR (Compressed Sparse Row):** A flat array representation used in graph libraries (e.g., SciPy, graph-tool) for cache-efficient traversal of large static graphs.

In C++, `std::vector<std::vector<int>>` is typical. For weighted graphs, store pairs: `std::vector<std::vector<std::pair<int,int>>>`.

</details>

## Breadth-First Search

BFS explores a graph level by level, visiting all vertices at distance d from the source before any vertex at distance d+1. It uses a **queue** (FIFO) to maintain this ordering.

```python
from collections import deque

def bfs(graph, start):
    visited = {start}
    queue = deque([start])
    order = []
    while queue:
        node = queue.popleft()
        order.append(node)
        for neighbor in graph[node]:
            if neighbor not in visited:
                visited.add(neighbor)
                queue.append(neighbor)
    return order
```

**Complexity:** O(V + E) time (each vertex and edge visited once), O(V) space for the visited set and queue.

**BFS finds shortest paths in unweighted graphs.** Because BFS processes vertices in order of their distance from the source, the first time it reaches any vertex v, it has found the shortest path (fewest edges) from the source to v.

```python
def shortest_path_bfs(graph, start, end):
    visited = {start}
    queue = deque([(start, [start])])
    while queue:
        node, path = queue.popleft()
        if node == end:
            return path
        for neighbor in graph[node]:
            if neighbor not in visited:
                visited.add(neighbor)
                queue.append((neighbor, path + [neighbor]))
    return None  # no path exists
```

<details>
<summary>Deep dive: BFS for level-order processing</summary>

Many interview problems require processing a graph level by level (e.g., "minimum number of steps," "shortest transformation sequence"). The standard pattern processes one level per outer loop iteration:

```python
def bfs_levels(graph, start):
    visited = {start}
    queue = deque([start])
    level = 0
    while queue:
        for _ in range(len(queue)):  # process all nodes at current level
            node = queue.popleft()
            for neighbor in graph[node]:
                if neighbor not in visited:
                    visited.add(neighbor)
                    queue.append(neighbor)
        level += 1
    return level - 1  # max distance from start
```

The `for _ in range(len(queue))` idiom processes exactly the nodes at the current distance before moving to the next level.

</details>

## Depth-First Search

DFS explores as far as possible along each branch before backtracking. It can be implemented recursively or with an explicit stack.

```python
def dfs_recursive(graph, node, visited=None):
    if visited is None:
        visited = set()
    visited.add(node)
    result = [node]
    for neighbor in graph[node]:
        if neighbor not in visited:
            result.extend(dfs_recursive(graph, neighbor, visited))
    return result
```

Iterative DFS using an explicit stack:

```python
def dfs_iterative(graph, start):
    visited = set()
    stack = [start]
    order = []
    while stack:
        node = stack.pop()
        if node in visited:
            continue
        visited.add(node)
        order.append(node)
        for neighbor in reversed(graph[node]):
            if neighbor not in visited:
                stack.append(neighbor)
    return order
```

**Complexity:** O(V + E) time and O(V) space (for the visited set and recursion stack / explicit stack).

**DFS and topological sort:** In a DAG, a topological ordering lists vertices such that for every edge (u, v), u appears before v. DFS produces a topological sort by recording vertices in reverse post-order (append a vertex after all its descendants are processed):

```python
def topological_sort(graph):
    visited = set()
    result = []
    def dfs(node):
        visited.add(node)
        for neighbor in graph[node]:
            if neighbor not in visited:
                dfs(neighbor)
        result.append(node)
    for node in graph:
        if node not in visited:
            dfs(node)
    return result[::-1]
```

<details>
<summary>Deep dive: DFS edge classification</summary>

During DFS on a directed graph, edges are classified as:

- **Tree edges:** Edges in the DFS tree (lead to unvisited vertices).
- **Back edges:** Edges to an ancestor in the DFS tree — these indicate cycles.
- **Forward edges:** Edges to a descendant already visited via another path.
- **Cross edges:** Edges to a vertex in a different DFS subtree.

A directed graph has a cycle if and only if DFS finds a back edge. This classification is the foundation for algorithms like strongly connected components (Tarjan's, Kosaraju's).

</details>

## Connected Components and Cycle Detection

### Connected Components

In an undirected graph, a **connected component** is a maximal set of vertices where every pair is connected by a path. Finding all connected components: run BFS or DFS from each unvisited vertex.

```python
def connected_components(graph):
    visited = set()
    components = []
    for node in graph:
        if node not in visited:
            component = []
            stack = [node]
            while stack:
                v = stack.pop()
                if v in visited:
                    continue
                visited.add(v)
                component.append(v)
                for neighbor in graph[v]:
                    if neighbor not in visited:
                        stack.append(neighbor)
            components.append(component)
    return components
```

### Cycle Detection

**Undirected graph:** During DFS, if a visited neighbor is found that is **not** the parent of the current node, a cycle exists.

**Directed graph:** Track vertices in three states: unvisited, in-progress (on the current DFS path), and completed. A back edge to an in-progress vertex indicates a cycle.

```python
def has_cycle_directed(graph):
    WHITE, GRAY, BLACK = 0, 1, 2
    color = {node: WHITE for node in graph}
    def dfs(node):
        color[node] = GRAY
        for neighbor in graph[node]:
            if color[neighbor] == GRAY:
                return True  # back edge → cycle
            if color[neighbor] == WHITE and dfs(neighbor):
                return True
        color[node] = BLACK
        return False
    return any(dfs(node) for node in graph if color[node] == WHITE)
```

<details>
<summary>Deep dive: Union-Find for connected components</summary>

Union-Find (Disjoint Set Union) is an alternative to BFS/DFS for tracking connected components, especially when edges are added incrementally. With path compression and union by rank, both `find` and `union` operations run in nearly O(1) amortized time (O(α(n)) where α is the inverse Ackermann function).

Union-Find is preferred when edges arrive one at a time (streaming/online algorithms), or for Kruskal's minimum spanning tree algorithm. BFS/DFS is preferred when the full graph is available and you need the actual component membership lists.

</details>

## Interview Patterns

### Pattern 1: Grid as graph

Many interview problems present a 2D grid where cells are vertices and adjacent cells (up/down/left/right) are edges. "Number of islands" is the classic example: count connected components of land cells.

```python
def num_islands(grid):
    if not grid:
        return 0
    rows, cols = len(grid), len(grid[0])
    count = 0
    def dfs(r, c):
        if r < 0 or r >= rows or c < 0 or c >= cols or grid[r][c] != '1':
            return
        grid[r][c] = '0'  # mark visited
        for dr, dc in [(0,1),(0,-1),(1,0),(-1,0)]:
            dfs(r + dr, c + dc)
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == '1':
                dfs(r, c)
                count += 1
    return count
```

### Pattern 2: Course scheduling (topological sort)

Given prerequisites as directed edges, determine if all courses can be completed (cycle detection) or find a valid ordering (topological sort). This maps directly to the DAG algorithms above.

### Pattern 3: Shortest path in unweighted graph

Use BFS. Many problems disguise this: "minimum number of moves," "fewest transformations," "shortest word ladder."

### Pattern 4: Clone graph

Deep-copy a graph using BFS or DFS with a hash map from original node to cloned node, handling cycles by checking the map before creating new nodes.

**Common mistakes:**
- Forgetting to mark vertices as visited before enqueueing in BFS (causes duplicate processing).
- Using BFS for weighted shortest paths (use Dijkstra's algorithm instead).
- Not handling disconnected graphs — always iterate over all vertices, not just from one start node.
