## Approach

Dutch National Flag algorithm. Use three pointers: `lo` for the boundary of 0s, `hi` for the boundary of 2s, and `mid` scanning through. Swap elements to partition into three regions in one pass.

## Complexity Analysis

- **Time Complexity:** O(n)
- **Space Complexity:** O(1)

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> sortColors(vector<int>& nums) {
        int lo = 0, mid = 0, hi = (int)nums.size() - 1;
        while (mid <= hi) {
            if (nums[mid] == 0) swap(nums[lo++], nums[mid++]);
            else if (nums[mid] == 2) swap(nums[mid], nums[hi--]);
            else mid++;
        }
        return nums;
    }
};
```

## Important Edge Cases

- All same color: no swaps needed
- Already sorted: pointers advance without swapping
- Two elements: single comparison
