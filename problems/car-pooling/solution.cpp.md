## Approach

Use a difference array over the range of locations. For each trip, add passengers at the pickup and subtract at the drop-off. Then sweep through, tracking cumulative passengers, and check if the capacity is ever exceeded.

## Complexity Analysis

- **Time Complexity:** O(n + L), where n is the number of trips and L is the maximum location (at most 1000).
- **Space Complexity:** O(L) for the difference array.

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    bool carPooling(vector<vector<int>>& trips, int capacity) {
        int diff[1001] = {};
        for (auto& t : trips) {
            diff[t[1]] += t[0];
            diff[t[2]] -= t[0];
        }
        int cur = 0;
        for (int i = 0; i <= 1000; i++) {
            cur += diff[i];
            if (cur > capacity) return false;
        }
        return true;
    }
};
```

## Important Edge Cases

- Single trip exactly at capacity → valid.
- Overlapping trips at the same location → cumulative check.
- Drop-off and pickup at same point don't conflict (drop-off happens first).
