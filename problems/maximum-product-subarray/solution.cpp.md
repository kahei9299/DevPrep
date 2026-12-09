## Approach

Track both the running maximum and minimum product ending at each position (a negative × negative can become the max). For each element, compute new max and min from: element alone, element × prevMax, element × prevMin.

## Complexity Analysis

- **Time Complexity:** O(n).
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int maxProduct(vector<int>& nums) {
        int result = nums[0], curMax = nums[0], curMin = nums[0];
        for (int i = 1; i < (int)nums.size(); i++) {
            if (nums[i] < 0) swap(curMax, curMin);
            curMax = max(nums[i], curMax * nums[i]);
            curMin = min(nums[i], curMin * nums[i]);
            result = max(result, curMax);
        }
        return result;
    }
};
```

## Important Edge Cases

- Array with a single negative number.
- Array contains zero — resets the subarray.
- Two negatives making a positive product.
