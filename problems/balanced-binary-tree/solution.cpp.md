## Approach

DFS returning the height of each subtree, or -1 if any subtree is unbalanced. A node is balanced if the height difference between left and right subtrees is at most 1 and both subtrees are balanced.

## Complexity Analysis

- **Time Complexity:** O(n).
- **Space Complexity:** O(h) recursion stack.

## C++20 Implementation

```cpp
class Solution {
public:
    bool isBalanced(TreeNode* root) {
        return checkHeight(root) != -1;
    }

    int checkHeight(TreeNode* node) {
        if (!node) return 0;
        int l = checkHeight(node->left);
        if (l == -1) return -1;
        int r = checkHeight(node->right);
        if (r == -1) return -1;
        if (abs(l - r) > 1) return -1;
        return 1 + max(l, r);
    }
};
```

## Important Edge Cases

- Empty tree — balanced.
- Single node — balanced.
- Tree balanced at root but unbalanced deeper.
