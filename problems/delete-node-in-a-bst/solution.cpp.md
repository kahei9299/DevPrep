## Approach

Search for the key in the BST. When found: if the node has no left child, replace it with its right child. If no right child, replace with left. If both children exist, find the in-order successor (leftmost node in right subtree), copy its value, and recursively delete the successor.

## Complexity Analysis

- **Time Complexity:** O(h) where h is the tree height.
- **Space Complexity:** O(h) recursion stack.

## C++20 Implementation

```cpp
class Solution {
public:
    TreeNode* deleteNode(TreeNode* root, int key) {
        if (!root) return nullptr;
        if (key < root->val) {
            root->left = deleteNode(root->left, key);
        } else if (key > root->val) {
            root->right = deleteNode(root->right, key);
        } else {
            if (!root->left) return root->right;
            if (!root->right) return root->left;
            TreeNode* successor = root->right;
            while (successor->left) successor = successor->left;
            root->val = successor->val;
            root->right = deleteNode(root->right, successor->val);
        }
        return root;
    }
};
```

## Important Edge Cases

- Key not in tree — tree unchanged.
- Deleting root node.
- Deleting a leaf.
- Node with two children requiring successor swap.
