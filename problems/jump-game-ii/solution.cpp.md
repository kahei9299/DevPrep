## Approach

BFS-style greedy: maintain the current jump boundary and the farthest reachable. When the current index reaches the boundary, increment jumps and extend the boundary to the farthest reachable.

## Complexity Analysis

- **Time Complexity:** O(n).
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int jump(vector<int>& nums) {
        int jumps = 0, end = 0, farthest = 0;
        for (int i = 0; i < (int)nums.size() - 1; i++) {
            farthest = max(farthest, i + nums[i]);
            if (i == end) {
                jumps++;
                end = farthest;
            }
        }
        return jumps;
    }
};
```

## Important Edge Cases

- Already at the last index: 0 jumps.
- Can reach the end in one jump.
