## Approach

Collect intervals that end before the new interval starts. Merge all overlapping intervals with the new interval. Collect remaining intervals after the merged region.

## Complexity Analysis

- **Time Complexity:** O(n).
- **Space Complexity:** O(n) for the result.

## C++20 Implementation

```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
public:
    vector<vector<int>> insert(vector<vector<int>>& intervals, vector<int>& newInterval) {
        vector<vector<int>> res;
        int i = 0, n = intervals.size();
        while (i < n && intervals[i][1] < newInterval[0])
            res.push_back(intervals[i++]);
        while (i < n && intervals[i][0] <= newInterval[1]) {
            newInterval[0] = min(newInterval[0], intervals[i][0]);
            newInterval[1] = max(newInterval[1], intervals[i][1]);
            i++;
        }
        res.push_back(newInterval);
        while (i < n)
            res.push_back(intervals[i++]);
        return res;
    }
};
```

## Important Edge Cases

- Empty intervals list: return just the new interval.
- New interval encompasses all existing intervals.
- No overlap: insert in sorted position.
