## Approach

DFS from root, tracking the maximum value seen on the path from root to the current node. A node is "good" if its value is greater than or equal to this running maximum.

## Complexity Analysis

- **Time Complexity:** O(n) — visit each node once.
- **Space Complexity:** O(h) — recursion stack, where h is the tree height.

## C++20 Implementation

```cpp
class Solution {
public:
    int goodNodes(TreeNode* root) {
        int count = 0;
        auto dfs = [&](auto&& self, TreeNode* node, int maxSoFar) -> void {
            if (!node) return;
            if (node->val >= maxSoFar) count++;
            int newMax = max(maxSoFar, node->val);
            self(self, node->left, newMax);
            self(self, node->right, newMax);
        };
        dfs(dfs, root, root->val);
        return count;
    }
};
```

## Important Edge Cases

- Single node → always good (count = 1).
- All nodes have the same value → all are good.
- Strictly decreasing path → only root is good.
