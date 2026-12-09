## Approach

BFS or DFS with a hash map from original node to cloned node. For each visited node, create a clone and recursively/iteratively clone its neighbors, using the map to avoid revisiting.

## Complexity Analysis

- **Time Complexity:** O(V + E), where V is nodes and E is edges.
- **Space Complexity:** O(V) for the clone map and queue.

## C++20 Implementation

```cpp
#include <vector>
#include <unordered_map>
using namespace std;

class Solution {
public:
    GraphNode* cloneGraph(GraphNode* node) {
        if (!node) return nullptr;
        unordered_map<GraphNode*, GraphNode*> cloned;
        auto dfs = [&](auto&& self, GraphNode* n) -> GraphNode* {
            if (cloned.contains(n)) return cloned[n];
            auto* copy = new GraphNode(n->val);
            cloned[n] = copy;
            for (auto* nb : n->neighbors)
                copy->neighbors.push_back(self(self, nb));
            return copy;
        };
        return dfs(dfs, node);
    }
};
```

## Important Edge Cases

- Null input → return null.
- Single node with no neighbors → clone with empty neighbor list.
- Self-loop → the cloned node's neighbor list includes itself (handled by map).
