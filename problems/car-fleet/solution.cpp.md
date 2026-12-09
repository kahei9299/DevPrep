## Approach

Pair each car's position with its time to reach the target: `(target - position) / speed`. Sort by position descending. Iterate and count a new fleet whenever a car's time exceeds the current fleet's time, since it cannot catch up.

## Complexity Analysis

- **Time Complexity:** O(n log n) for sorting.
- **Space Complexity:** O(n) for the sorted pairs.

## C++20 Implementation

```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
public:
    int carFleet(int target, vector<int>& position, vector<int>& speed) {
        int n = position.size();
        vector<pair<int, double>> cars(n);
        for (int i = 0; i < n; i++) {
            cars[i] = {position[i], (double)(target - position[i]) / speed[i]};
        }
        ranges::sort(cars, [](auto& a, auto& b) { return a.first > b.first; });
        int fleets = 0;
        double curTime = 0;
        for (auto& [pos, time] : cars) {
            if (time > curTime) {
                fleets++;
                curTime = time;
            }
        }
        return fleets;
    }
};
```

## Important Edge Cases

- Single car — always 1 fleet.
- All cars at same position — 1 fleet.
- Cars already at target — time is 0.
