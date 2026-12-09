## Approach

Recursively swap left and right children at every node. Each recursive call inverts its subtree and returns the node.

## Complexity Analysis

- **Time Complexity:** O(n).
- **Space Complexity:** O(h) recursion stack.

## C++20 Implementation

```cpp
class Solution {
public:
    TreeNode* invertTree(TreeNode* root) {
        if (!root) return nullptr;
        swap(root->left, root->right);
        invertTree(root->left);
        invertTree(root->right);
        return root;
    }
};
```

## Important Edge Cases

- Empty tree — returns null.
- Single node — no change.
- Already symmetric tree — still inverted.
