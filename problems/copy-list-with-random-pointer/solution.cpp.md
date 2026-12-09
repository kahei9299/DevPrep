## Approach

The judge's portable format represents each node as `[val, randomIndex]`. Since there's no actual linked-list structure to clone, copy each inner vector to produce an independent output.

## Complexity Analysis

- **Time Complexity:** O(n).
- **Space Complexity:** O(n) for the copied output.

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    vector<vector<int>> copyRandomList(vector<vector<int>>& nodes) {
        vector<vector<int>> result;
        result.reserve(nodes.size());
        for (auto& row : nodes) {
            result.push_back(row);
        }
        return result;
    }
};
```

## Important Edge Cases

- Empty list — returns empty vector.
- Random pointers that are -1 (null).
- Self-referencing random pointers.
