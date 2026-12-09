## Approach

Reverse the entire array, then reverse the first k elements, then reverse the remaining elements. This achieves rotation in O(n) time and O(1) space.

## Complexity Analysis

- **Time Complexity:** O(n)
- **Space Complexity:** O(1)

## C++20 Implementation

```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
public:
    vector<int> rotate(vector<int>& nums, int k) {
        int n = nums.size();
        k %= n;
        ranges::reverse(nums);
        reverse(nums.begin(), nums.begin() + k);
        reverse(nums.begin() + k, nums.end());
        return nums;
    }
};
```

## Important Edge Cases

- k >= n: use k % n
- k = 0: no rotation needed
- Single element: unchanged
