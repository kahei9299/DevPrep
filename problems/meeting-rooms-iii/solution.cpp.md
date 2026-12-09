## Approach

Use two min-heaps: one for available rooms (by room number), one for busy rooms (by end time, then room number). Sort meetings by start. For each meeting, free all rooms whose meetings ended. If a room is available, assign the lowest-numbered one; otherwise delay the meeting to the earliest available room's end time.

## Complexity Analysis

- **Time Complexity:** O(m·log n) where m = meetings, n = rooms.
- **Space Complexity:** O(n).

## C++20 Implementation

```cpp
#include <vector>
#include <algorithm>
#include <queue>
using namespace std;

class Solution {
public:
    int mostBooked(int n, vector<vector<int>>& meetings) {
        ranges::sort(meetings);
        priority_queue<int, vector<int>, greater<>> avail;
        priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<>> busy;
        vector<int> count(n, 0);
        for (int i = 0; i < n; i++) avail.push(i);
        
        for (auto& m : meetings) {
            long long start = m[0], end = m[1];
            while (!busy.empty() && busy.top().first <= start) {
                avail.push(busy.top().second);
                busy.pop();
            }
            if (!avail.empty()) {
                int room = avail.top(); avail.pop();
                count[room]++;
                busy.push({end, room});
            } else {
                auto [t, room] = busy.top(); busy.pop();
                count[room]++;
                busy.push({t + end - start, room});
            }
        }
        return max_element(count.begin(), count.end()) - count.begin();
    }
};
```

## Important Edge Cases

- More meetings than rooms: some get delayed.
- Ties in meeting count: return the lowest room number.
