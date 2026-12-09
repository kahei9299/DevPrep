## Approach

Serialize with BFS (level-order): output each node's value or "N" for null. Deserialize by reading tokens in the same order and building the tree level by level using a queue.

## Complexity Analysis

- **Time Complexity:** O(n) for both serialize and deserialize.
- **Space Complexity:** O(n) — storing the serialized string and the queue.

## C++20 Implementation

```cpp
#include <string>
#include <queue>
#include <sstream>
using namespace std;

class Codec {
public:
    string serialize(TreeNode* root) {
        if (!root) return "N";
        string result;
        queue<TreeNode*> q;
        q.push(root);
        while (!q.empty()) {
            auto node = q.front(); q.pop();
            if (!node) {
                result += "N,";
            } else {
                result += to_string(node->val) + ",";
                q.push(node->left);
                q.push(node->right);
            }
        }
        return result;
    }

    TreeNode* deserialize(string data) {
        if (data == "N") return nullptr;
        stringstream ss(data);
        string token;
        getline(ss, token, ',');
        auto root = new TreeNode(stoi(token));
        queue<TreeNode*> q;
        q.push(root);
        while (!q.empty()) {
            auto node = q.front(); q.pop();
            if (getline(ss, token, ',') && token != "N") {
                node->left = new TreeNode(stoi(token));
                q.push(node->left);
            }
            if (getline(ss, token, ',') && token != "N") {
                node->right = new TreeNode(stoi(token));
                q.push(node->right);
            }
        }
        return root;
    }
};
```

## Important Edge Cases

- Empty tree → serialize as "N", deserialize back to nullptr.
- Single node → "val,N,N,".
- Large negative values → `stoi` handles negative signs correctly.
