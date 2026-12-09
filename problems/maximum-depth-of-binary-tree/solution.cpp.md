## Approach

Recursively compute the depth of left and right subtrees. The depth of the current node is 1 plus the maximum of the two.

## Complexity Analysis

- **Time Complexity:** O(n).
- **Space Complexity:** O(h) recursion stack.

## C++20 Implementation

```cpp
class Solution {
public:
    int maxDepth(TreeNode* root) {
        if (!root) return 0;
        return 1 + max(maxDepth(root->left), maxDepth(root->right));
    }
};
```

## Important Edge Cases

- Empty tree — depth 0.
- Single node — depth 1.
- Skewed tree — depth equals number of nodes.
