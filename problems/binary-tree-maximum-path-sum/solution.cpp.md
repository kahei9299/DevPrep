## Approach

DFS where each call returns the maximum "one-sided" path sum through the node (node + at most one child branch). At each node, compute the path sum through this node as root (left branch + node + right branch) and update the global maximum. Negative branches are clamped to 0.

## Complexity Analysis

- **Time Complexity:** O(n) — visit each node once.
- **Space Complexity:** O(h) — recursion stack.

## C++20 Implementation

```cpp
#include <algorithm>
#include <climits>
class Solution {
public:
    int maxPathSum(TreeNode* root) {
        int best = INT_MIN;
        auto dfs = [&](auto&& self, TreeNode* node) -> int {
            if (!node) return 0;
            int left = max(0, self(self, node->left));
            int right = max(0, self(self, node->right));
            best = max(best, left + node->val + right);
            return node->val + max(left, right);
        };
        dfs(dfs, root);
        return best;
    }
};
```

## Important Edge Cases

- All negative values → answer is the single largest (least negative) node.
- Single node → its own value.
- Path may not pass through root.
