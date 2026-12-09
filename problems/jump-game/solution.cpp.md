## Approach

Greedy: track the farthest index reachable. Scan left to right; if the current index exceeds the farthest reachable, return false. Otherwise update the farthest reachable.

## Complexity Analysis

- **Time Complexity:** O(n).
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    bool canJump(vector<int>& nums) {
        int reach = 0;
        for (int i = 0; i < (int)nums.size(); i++) {
            if (i > reach) return false;
            reach = max(reach, i + nums[i]);
        }
        return true;
    }
};
```

## Important Edge Cases

- Single element: always true.
- Zero at index 0 with length > 1: false.
