## Approach

Sort intervals by start time. If any meeting starts before the previous one ends, there's a conflict.

## Complexity Analysis

- **Time Complexity:** O(n log n).
- **Space Complexity:** O(1) extra.

## C++20 Implementation

```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
public:
    bool canAttendMeetings(vector<vector<int>>& intervals) {
        ranges::sort(intervals);
        for (int i = 1; i < (int)intervals.size(); i++)
            if (intervals[i][0] < intervals[i - 1][1])
                return false;
        return true;
    }
};
```

## Important Edge Cases

- Empty or single meeting: always true.
- Back-to-back meetings (end == next start): no conflict.
