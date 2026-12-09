## Approach

Sliding window. Expand the right boundary to increase the sum. When the sum reaches or exceeds the target, shrink from the left to find the minimum window length.

## Complexity Analysis

- **Time Complexity:** O(n)
- **Space Complexity:** O(1)

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int minSubArrayLen(int target, vector<int>& nums) {
        int left = 0, sum = 0, best = INT_MAX;
        for (int r = 0; r < (int)nums.size(); r++) {
            sum += nums[r];
            while (sum >= target) {
                best = min(best, r - left + 1);
                sum -= nums[left++];
            }
        }
        return best == INT_MAX ? 0 : best;
    }
};
```

## Important Edge Cases

- No subarray reaches target: returns 0
- Single element equals target: returns 1
- Entire array sums to exactly target
