## Approach

For each node, compute two values via post-order DFS: the maximum money if we rob this node, and the maximum if we skip it. If we rob the current node, we cannot rob its children. If we skip it, we take the best of robbing or skipping each child.

## Complexity Analysis

- **Time Complexity:** O(n) — visit each node once.
- **Space Complexity:** O(h) — recursion stack.

## C++20 Implementation

```cpp
class Solution {
public:
    int rob(TreeNode* root) {
        // returns {rob_this, skip_this}
        auto dfs = [](auto&& self, TreeNode* node) -> pair<int, int> {
            if (!node) return {0, 0};
            auto [lRob, lSkip] = self(self, node->left);
            auto [rRob, rSkip] = self(self, node->right);
            int robThis = node->val + lSkip + rSkip;
            int skipThis = max(lRob, lSkip) + max(rRob, rSkip);
            return {robThis, skipThis};
        };
        auto [rob, skip] = dfs(dfs, root);
        return max(rob, skip);
    }
};
```

## Important Edge Cases

- Single node → rob it.
- Linear chain (linked list shaped tree) → alternating pattern.
- All nodes have value 0 → answer is 0.
