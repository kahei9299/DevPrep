## Approach

For each node in the main tree, check if the subtree rooted there is identical to `subRoot` using `isSameTree`. Short-circuit once a match is found.

## Complexity Analysis

- **Time Complexity:** O(m · n) worst case where m and n are the tree sizes.
- **Space Complexity:** O(h) recursion stack.

## C++20 Implementation

```cpp
class Solution {
public:
    bool isSubtree(TreeNode* root, TreeNode* subRoot) {
        if (!root) return false;
        if (isSame(root, subRoot)) return true;
        return isSubtree(root->left, subRoot) || isSubtree(root->right, subRoot);
    }

    bool isSame(TreeNode* a, TreeNode* b) {
        if (!a && !b) return true;
        if (!a || !b) return false;
        return a->val == b->val && isSame(a->left, b->left) && isSame(a->right, b->right);
    }
};
```

## Important Edge Cases

- subRoot is null — arguably a subtree of anything.
- subRoot matches the entire tree.
- Matching structure but different leaf values.
