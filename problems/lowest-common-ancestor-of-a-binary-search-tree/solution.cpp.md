## Approach

Exploit the BST property: if both p and q are smaller than root, LCA is in the left subtree. If both are larger, LCA is in the right subtree. Otherwise, root is the LCA (the split point).

## Complexity Analysis

- **Time Complexity:** O(h) where h is the tree height.
- **Space Complexity:** O(1) iterative.

## C++20 Implementation

```cpp
class Solution {
public:
    TreeNode* lowestCommonAncestor(TreeNode* root, TreeNode* p, TreeNode* q) {
        while (root) {
            if (p->val < root->val && q->val < root->val)
                root = root->left;
            else if (p->val > root->val && q->val > root->val)
                root = root->right;
            else
                return root;
        }
        return nullptr;
    }
};
```

## Important Edge Cases

- One of p or q is the root.
- p and q are the same node.
- p and q are in different subtrees.
