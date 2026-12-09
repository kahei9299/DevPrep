## Approach

Separate start and end times, sort each. Use two pointers: if the next start is before the next end, we need an extra room; otherwise a room freed up.

## Complexity Analysis

- **Time Complexity:** O(n log n).
- **Space Complexity:** O(n).

## C++20 Implementation

```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
public:
    int minMeetingRooms(vector<vector<int>>& intervals) {
        vector<int> starts, ends;
        for (auto& iv : intervals) {
            starts.push_back(iv[0]);
            ends.push_back(iv[1]);
        }
        ranges::sort(starts);
        ranges::sort(ends);
        int rooms = 0, maxRooms = 0, e = 0;
        for (int s : starts) {
            if (s < ends[e]) rooms++;
            else e++;
            maxRooms = max(maxRooms, rooms);
        }
        return maxRooms;
    }
};
```

## Important Edge Cases

- No meetings: 0 rooms.
- All meetings at the same time: n rooms.
