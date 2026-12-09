## Approach

The answer is either the maximum non-wrapping subarray (Kadane's) or the total sum minus the minimum subarray (the wrapping case). If all elements are negative, the min subarray equals the total, so return the max subarray directly.

## Complexity Analysis

- **Time Complexity:** O(n).
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
public:
    int maxSubarraySumCircular(vector<int>& nums) {
        int total = 0, maxSum = nums[0], curMax = 0, minSum = nums[0], curMin = 0;
        for (int x : nums) {
            curMax = max(x, curMax + x);
            maxSum = max(maxSum, curMax);
            curMin = min(x, curMin + x);
            minSum = min(minSum, curMin);
            total += x;
        }
        return maxSum > 0 ? max(maxSum, total - minSum) : maxSum;
    }
};
```

## Important Edge Cases

- All negative: wrapping case would give 0 (empty subarray), so return maxSum.
- Single element.
