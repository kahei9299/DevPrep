## Approach

Binary search on the eating speed k. For each candidate k, compute the total hours needed by summing `ceil(pile / k)` for every pile. The answer is the smallest k where total hours ≤ h.

## Complexity Analysis

- **Time Complexity:** O(n log M) where M is the max pile size.
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
public:
    int minEatingSpeed(vector<int>& piles, int h) {
        int lo = 1, hi = *max_element(piles.begin(), piles.end());
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            long long hours = 0;
            for (int p : piles) hours += (p + mid - 1) / mid;
            if (hours <= h) hi = mid;
            else lo = mid + 1;
        }
        return lo;
    }
};
```

## Important Edge Cases

- h equals number of piles — must eat each pile in one hour, answer is max pile.
- Single pile — answer is `ceil(pile / h)`.
- Very large piles — use `long long` for hours sum.
