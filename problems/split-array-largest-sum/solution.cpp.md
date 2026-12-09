## Approach

Binary search on the answer (the largest subarray sum). For each candidate, greedily split: start a new subarray when adding the next element would exceed the candidate. If the number of splits ≤ k, the candidate is feasible.

## Complexity Analysis

- **Time Complexity:** O(n log S) where S is the sum of elements.
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
#include <vector>
#include <algorithm>
#include <numeric>
using namespace std;

class Solution {
public:
    int splitArray(vector<int>& nums, int k) {
        int lo = *max_element(nums.begin(), nums.end());
        int hi = accumulate(nums.begin(), nums.end(), 0);
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            int parts = 1, cur = 0;
            for (int x : nums) {
                if (cur + x > mid) {
                    parts++;
                    cur = 0;
                }
                cur += x;
            }
            if (parts <= k) hi = mid;
            else lo = mid + 1;
        }
        return lo;
    }
};
```

## Important Edge Cases

- k = 1 — answer is the total sum.
- k = n — answer is the max element.
- All elements equal.
