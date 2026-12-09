## Approach

Same as Search in Rotated Sorted Array, but duplicates mean `nums[lo] == nums[mid]` is ambiguous. When this happens, shrink `lo` by one and retry. This degrades worst case to O(n) but handles duplicates correctly.

## Complexity Analysis

- **Time Complexity:** O(log n) average, O(n) worst case with many duplicates.
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    bool search(vector<int>& nums, int target) {
        int lo = 0, hi = (int)nums.size() - 1;
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            if (nums[mid] == target) return true;
            if (nums[lo] == nums[mid]) {
                lo++;
                continue;
            }
            if (nums[lo] <= nums[mid]) {
                if (nums[lo] <= target && target < nums[mid])
                    hi = mid - 1;
                else
                    lo = mid + 1;
            } else {
                if (nums[mid] < target && target <= nums[hi])
                    lo = mid + 1;
                else
                    hi = mid - 1;
            }
        }
        return false;
    }
};
```

## Important Edge Cases

- All elements identical — worst-case O(n).
- Duplicates at rotation boundary.
- Target not in array.
