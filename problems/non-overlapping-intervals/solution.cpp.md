## Approach

Sort by end time. Greedily keep intervals that don't overlap with the last kept interval. The number of removals is total minus the number kept.

## Complexity Analysis

- **Time Complexity:** O(n log n).
- **Space Complexity:** O(1) extra (excluding sort).

## C++20 Implementation

```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
public:
    int eraseOverlapIntervals(vector<vector<int>>& intervals) {
        ranges::sort(intervals, {}, [](const auto& v) { return v[1]; });
        int keep = 0, end = INT_MIN;
        for (auto& iv : intervals) {
            if (iv[0] >= end) {
                keep++;
                end = iv[1];
            }
        }
        return (int)intervals.size() - keep;
    }
};
```

## Important Edge Cases

- No overlaps: remove 0.
- All identical intervals: keep 1, remove rest.
