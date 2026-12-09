## Approach

Sort intervals by start time. Iterate through, merging each interval with the last in the result if they overlap (current start ≤ previous end).

## Complexity Analysis

- **Time Complexity:** O(n log n) for sorting.
- **Space Complexity:** O(n) for the result.

## C++20 Implementation

```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
public:
    vector<vector<int>> merge(vector<vector<int>>& intervals) {
        ranges::sort(intervals);
        vector<vector<int>> res;
        for (auto& iv : intervals) {
            if (!res.empty() && iv[0] <= res.back()[1])
                res.back()[1] = max(res.back()[1], iv[1]);
            else
                res.push_back(iv);
        }
        return res;
    }
};
```

## Important Edge Cases

- Single interval: return as-is.
- All intervals overlap: merge into one.
- Adjacent intervals (end == next start): merged.
