## Approach

Walk the BST: go left if val < node, right if val > node. When a null child is reached, create a new node there. Return the root (unchanged structurally except for the new leaf).

## Complexity Analysis

- **Time Complexity:** O(h) where h is the tree height.
- **Space Complexity:** O(h) for recursive version, O(1) iterative.

## C++20 Implementation

```cpp
class Solution {
public:
    TreeNode* insertIntoBST(TreeNode* root, int val) {
        if (!root) return new TreeNode(val);
        if (val < root->val)
            root->left = insertIntoBST(root->left, val);
        else
            root->right = insertIntoBST(root->right, val);
        return root;
    }
};
```

## Important Edge Cases

- Empty tree — new node becomes root.
- Value larger than all existing nodes — inserted as rightmost leaf.
- Value smaller than all existing nodes — inserted as leftmost leaf.
