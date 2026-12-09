## Approach

Recursively validate each node by passing down valid range bounds. A node's value must be strictly within (low, high). Start with the full range of `long` to handle INT_MIN/INT_MAX edge cases.

## Complexity Analysis

- **Time Complexity:** O(n) — visit each node once.
- **Space Complexity:** O(h) — recursion stack depth.

## C++20 Implementation

```cpp
#include <climits>
class Solution {
public:
    bool isValidBST(TreeNode* root) {
        auto check = [](auto&& self, TreeNode* node, long lo, long hi) -> bool {
            if (!node) return true;
            if (node->val <= lo || node->val >= hi) return false;
            return self(self, node->left, lo, node->val) &&
                   self(self, node->right, node->val, hi);
        };
        return check(check, root, LONG_MIN, LONG_MAX);
    }
};
```

## Important Edge Cases

- Single node → valid.
- Nodes equal to INT_MIN or INT_MAX — using `long` bounds avoids overflow.
- Equal values are not allowed in a BST (strict inequality).
