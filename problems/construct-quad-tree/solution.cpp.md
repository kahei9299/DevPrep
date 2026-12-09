## Approach

Recursively build a quad tree on sub-grids. If all values in a sub-grid are equal, create a leaf node. Otherwise, split into four quadrants and recurse. If all four children are identical leaves, collapse them. Serialize with BFS: each node outputs `[isLeaf, val]`, and internal nodes enqueue their four children.

## Complexity Analysis

- **Time Complexity:** O(n² log n), where n is the grid side length — each level halves the grid.
- **Space Complexity:** O(n²) for the tree nodes and serialized output.

## C++20 Implementation

```cpp
#include <vector>
#include <queue>
using namespace std;

class Solution {
public:
    struct Node {
        bool isLeaf, val;
        Node *tl = nullptr, *tr = nullptr, *bl = nullptr, *br = nullptr;
        Node(bool leaf, bool v) : isLeaf(leaf), val(v) {}
    };

    Node* build(vector<vector<int>>& grid, int r, int c, int len) {
        if (len == 1) return new Node(true, grid[r][c] == 1);
        int h = len / 2;
        auto tl = build(grid, r, c, h);
        auto tr = build(grid, r, c + h, h);
        auto bl = build(grid, r + h, c, h);
        auto br = build(grid, r + h, c + h, h);
        if (tl->isLeaf && tr->isLeaf && bl->isLeaf && br->isLeaf &&
            tl->val == tr->val && tr->val == bl->val && bl->val == br->val) {
            return new Node(true, tl->val);
        }
        auto node = new Node(false, true);
        node->tl = tl; node->tr = tr; node->bl = bl; node->br = br;
        return node;
    }

    vector<vector<int>> construct(vector<vector<int>>& grid) {
        auto root = build(grid, 0, 0, grid.size());
        vector<vector<int>> result;
        queue<Node*> q;
        q.push(root);
        while (!q.empty()) {
            auto n = q.front(); q.pop();
            result.push_back({n->isLeaf ? 1 : 0, n->val ? 1 : 0});
            if (!n->isLeaf) {
                q.push(n->tl); q.push(n->tr);
                q.push(n->bl); q.push(n->br);
            }
        }
        return result;
    }
};
```

## Important Edge Cases

- 1×1 grid → single leaf node.
- Uniform grid → one leaf regardless of size.
- Mixed grid → full quad tree with internal nodes.
