## Approach

Binary search on ship capacity between max(weights) and sum(weights). For each candidate capacity, greedily count the number of days needed by filling each day until adding the next package would exceed capacity.

## Complexity Analysis

- **Time Complexity:** O(n log S) where S is the sum of weights.
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
#include <vector>
#include <algorithm>
#include <numeric>
using namespace std;

class Solution {
public:
    int shipWithinDays(vector<int>& weights, int days) {
        int lo = *max_element(weights.begin(), weights.end());
        int hi = accumulate(weights.begin(), weights.end(), 0);
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            int d = 1, cur = 0;
            for (int w : weights) {
                if (cur + w > mid) {
                    d++;
                    cur = 0;
                }
                cur += w;
            }
            if (d <= days) hi = mid;
            else lo = mid + 1;
        }
        return lo;
    }
};
```

## Important Edge Cases

- days = 1 — must ship everything at once, answer is sum.
- days = n — each package ships alone, answer is max weight.
