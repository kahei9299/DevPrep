## Approach

The first element of preorder is always the root. Find this root in inorder to determine left and right subtree sizes. Recursively build left and right subtrees using the corresponding slices of both arrays. Use a hash map for O(1) inorder index lookup.

## Complexity Analysis

- **Time Complexity:** O(n) — each node processed once with O(1) lookups.
- **Space Complexity:** O(n) — hash map and recursion stack.

## C++20 Implementation

```cpp
#include <vector>
#include <unordered_map>
using namespace std;

class Solution {
public:
    TreeNode* buildTree(vector<int>& preorder, vector<int>& inorder) {
        unordered_map<int, int> inIdx;
        for (int i = 0; i < (int)inorder.size(); i++)
            inIdx[inorder[i]] = i;
        int pi = 0;
        auto build = [&](auto&& self, int lo, int hi) -> TreeNode* {
            if (lo > hi) return nullptr;
            int val = preorder[pi++];
            auto node = new TreeNode(val);
            int mid = inIdx[val];
            node->left = self(self, lo, mid - 1);
            node->right = self(self, mid + 1, hi);
            return node;
        };
        return build(build, 0, (int)inorder.size() - 1);
    }
};
```

## Important Edge Cases

- Single element → leaf node.
- All left children (sorted preorder = inorder) → left-skewed tree.
- Duplicate values are not expected per problem constraints.
