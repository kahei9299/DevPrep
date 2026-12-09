## Approach

Recursive in-order traversal: visit left subtree, add current node's value, visit right subtree.

## Complexity Analysis

- **Time Complexity:** O(n).
- **Space Complexity:** O(h) recursion stack where h is tree height.

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> inorderTraversal(TreeNode* root) {
        vector<int> result;
        inorder(root, result);
        return result;
    }

    void inorder(TreeNode* node, vector<int>& result) {
        if (!node) return;
        inorder(node->left, result);
        result.push_back(node->val);
        inorder(node->right, result);
    }
};
```

## Important Edge Cases

- Empty tree — returns empty vector.
- Single node.
- Skewed tree (all left or all right children).
