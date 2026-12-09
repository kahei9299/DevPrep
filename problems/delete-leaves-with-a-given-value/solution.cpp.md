## Approach

Post-order DFS: recursively process children first. After processing, if the current node is a leaf and its value equals the target, return nullptr (delete it). Deleting a leaf may turn its parent into a new leaf, which the recursion handles naturally.

## Complexity Analysis

- **Time Complexity:** O(n) — visit each node once.
- **Space Complexity:** O(h) — recursion stack.

## C++20 Implementation

```cpp
class Solution {
public:
    TreeNode* removeLeafNodes(TreeNode* root, int target) {
        if (!root) return nullptr;
        root->left = removeLeafNodes(root->left, target);
        root->right = removeLeafNodes(root->right, target);
        if (!root->left && !root->right && root->val == target)
            return nullptr;
        return root;
    }
};
```

## Important Edge Cases

- Root itself is a target leaf → return nullptr.
- Chain of nodes all with target value → entire chain deleted bottom-up.
- No leaves match target → tree unchanged.
