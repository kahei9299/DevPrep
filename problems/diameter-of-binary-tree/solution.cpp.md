## Approach

The diameter passes through some node where it equals left_height + right_height. DFS from each node computing height while tracking the maximum left + right sum seen.

## Complexity Analysis

- **Time Complexity:** O(n).
- **Space Complexity:** O(h) recursion stack.

## C++20 Implementation

```cpp
class Solution {
public:
    int diameterOfBinaryTree(TreeNode* root) {
        int diameter = 0;
        height(root, diameter);
        return diameter;
    }

    int height(TreeNode* node, int& diameter) {
        if (!node) return 0;
        int l = height(node->left, diameter);
        int r = height(node->right, diameter);
        diameter = max(diameter, l + r);
        return 1 + max(l, r);
    }
};
```

## Important Edge Cases

- Single node — diameter 0.
- Diameter may not pass through root.
- Skewed tree — diameter equals n - 1.
