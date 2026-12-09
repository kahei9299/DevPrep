## Approach

Binary search for the target. If found, return its index. If not, `lo` will point to the correct insertion position after the loop terminates.

## Complexity Analysis

- **Time Complexity:** O(log n).
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int searchInsert(vector<int>& nums, int target) {
        int lo = 0, hi = (int)nums.size() - 1;
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            if (nums[mid] == target) return mid;
            if (nums[mid] < target) lo = mid + 1;
            else hi = mid - 1;
        }
        return lo;
    }
};
```

## Important Edge Cases

- Target smaller than all elements — returns 0.
- Target larger than all elements — returns n.
- Target already in array — returns its index.
