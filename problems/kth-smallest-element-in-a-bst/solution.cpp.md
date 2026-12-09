## Approach

Perform an in-order traversal (left → node → right) which visits BST nodes in ascending order. Count nodes visited and return when we reach the k-th.

## Complexity Analysis

- **Time Complexity:** O(h + k) — traverse to the leftmost, then visit k nodes.
- **Space Complexity:** O(h) — recursion stack.

## C++20 Implementation

```cpp
class Solution {
public:
    int kthSmallest(TreeNode* root, int k) {
        int result = 0;
        auto inorder = [&](auto&& self, TreeNode* node) -> void {
            if (!node || k == 0) return;
            self(self, node->left);
            if (--k == 0) { result = node->val; return; }
            self(self, node->right);
        };
        inorder(inorder, root);
        return result;
    }
};
```

## Important Edge Cases

- k = 1 → leftmost node.
- k equals total node count → rightmost node.
- Skewed tree → traversal degenerates to O(n).
