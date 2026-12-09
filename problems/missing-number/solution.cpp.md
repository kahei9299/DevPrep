## Approach

XOR all indices 0..n with all array elements. Paired values cancel; the missing number remains. Alternatively, use the sum formula `n*(n+1)/2 - sum(nums)`.

## Complexity Analysis

- **Time Complexity:** O(n).
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int missingNumber(vector<int>& nums) {
        int n = nums.size(), xr = n;
        for (int i = 0; i < n; i++)
            xr ^= i ^ nums[i];
        return xr;
    }
};
```

## Important Edge Cases

- Missing 0: array contains 1..n.
- Missing n: array contains 0..n-1.
