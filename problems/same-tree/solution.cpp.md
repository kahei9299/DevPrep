## Approach

Recursively compare both trees. Two trees are the same if both are null, or both are non-null with equal values and identical left and right subtrees.

## Complexity Analysis

- **Time Complexity:** O(min(n, m)) where n and m are the tree sizes.
- **Space Complexity:** O(min(h1, h2)) recursion stack.

## C++20 Implementation

```cpp
class Solution {
public:
    bool isSameTree(TreeNode* p, TreeNode* q) {
        if (!p && !q) return true;
        if (!p || !q) return false;
        return p->val == q->val && isSameTree(p->left, q->left) && isSameTree(p->right, q->right);
    }
};
```

## Important Edge Cases

- Both trees empty — true.
- One empty, one not — false.
- Same structure but different values.
