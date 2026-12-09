## Approach

Sort the array. For each element, use two pointers on the remaining subarray to find pairs summing to its negation. Skip duplicates at each level to avoid repeated triplets.

## Complexity Analysis

- **Time Complexity:** O(n²)
- **Space Complexity:** O(1) beyond the output (sorting is in-place)

## C++20 Implementation

```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
public:
    vector<vector<int>> threeSum(vector<int>& nums) {
        ranges::sort(nums);
        vector<vector<int>> result;
        int n = nums.size();
        for (int i = 0; i < n - 2; i++) {
            if (i > 0 && nums[i] == nums[i - 1]) continue;
            int l = i + 1, r = n - 1;
            while (l < r) {
                int sum = nums[i] + nums[l] + nums[r];
                if (sum < 0) l++;
                else if (sum > 0) r--;
                else {
                    result.push_back({nums[i], nums[l], nums[r]});
                    while (l < r && nums[l] == nums[l + 1]) l++;
                    while (l < r && nums[r] == nums[r - 1]) r--;
                    l++; r--;
                }
            }
        }
        return result;
    }
};
```

## Important Edge Cases

- All zeros: single triplet [0,0,0]
- Less than 3 elements: no triplets
- Duplicate skipping at both the outer loop and inner pointers
