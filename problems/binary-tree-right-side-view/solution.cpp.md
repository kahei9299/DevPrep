## Approach

Use BFS (level-order traversal). At each level, the last node visited is visible from the right side. Process nodes level by level using a queue, and record the last value at each level.

## Complexity Analysis

- **Time Complexity:** O(n), where n is the number of nodes — each node is visited once.
- **Space Complexity:** O(w), where w is the maximum width of the tree (queue size).

## C++20 Implementation

```cpp
#include <vector>
#include <queue>
using namespace std;

class Solution {
public:
    vector<int> rightSideView(TreeNode* root) {
        if (!root) return {};
        vector<int> result;
        queue<TreeNode*> q;
        q.push(root);
        while (!q.empty()) {
            int sz = q.size();
            for (int i = 0; i < sz; i++) {
                auto node = q.front(); q.pop();
                if (i == sz - 1) result.push_back(node->val);
                if (node->left) q.push(node->left);
                if (node->right) q.push(node->right);
            }
        }
        return result;
    }
};
```

## Important Edge Cases

- Empty tree → return empty vector.
- Left-skewed tree → every left child is visible since there's no right sibling.
- Single node → return that node's value.
