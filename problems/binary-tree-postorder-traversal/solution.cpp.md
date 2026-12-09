## Approach

Recursive post-order traversal: visit left subtree, visit right subtree, then add current node's value.

## Complexity Analysis

- **Time Complexity:** O(n).
- **Space Complexity:** O(h) recursion stack.

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> postorderTraversal(TreeNode* root) {
        vector<int> result;
        postorder(root, result);
        return result;
    }

    void postorder(TreeNode* node, vector<int>& result) {
        if (!node) return;
        postorder(node->left, result);
        postorder(node->right, result);
        result.push_back(node->val);
    }
};
```

## Important Edge Cases

- Empty tree — returns empty vector.
- Single node.
- Skewed tree.
