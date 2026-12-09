## Approach

BFS using a queue. Process all nodes at each level in one batch, collecting their values into a level vector. Enqueue children for the next level.

## Complexity Analysis

- **Time Complexity:** O(n).
- **Space Complexity:** O(n) for the queue (widest level can be n/2 nodes).

## C++20 Implementation

```cpp
#include <vector>
#include <queue>
using namespace std;

class Solution {
public:
    vector<vector<int>> levelOrder(TreeNode* root) {
        vector<vector<int>> result;
        if (!root) return result;
        queue<TreeNode*> q;
        q.push(root);
        while (!q.empty()) {
            int sz = q.size();
            vector<int> level;
            for (int i = 0; i < sz; i++) {
                auto* node = q.front(); q.pop();
                level.push_back(node->val);
                if (node->left) q.push(node->left);
                if (node->right) q.push(node->right);
            }
            result.push_back(level);
        }
        return result;
    }
};
```

## Important Edge Cases

- Empty tree — returns empty vector.
- Single node — one level with one element.
- Skewed tree — each level has one element.
