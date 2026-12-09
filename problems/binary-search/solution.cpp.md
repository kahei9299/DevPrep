## Approach

Standard binary search on a sorted array. Maintain `lo` and `hi` bounds, compare the middle element with target, and narrow the search range accordingly.

## Complexity Analysis

- **Time Complexity:** O(log n).
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int search(vector<int>& nums, int target) {
        int lo = 0, hi = (int)nums.size() - 1;
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            if (nums[mid] == target) return mid;
            if (nums[mid] < target) lo = mid + 1;
            else hi = mid - 1;
        }
        return -1;
    }
};
```

## Important Edge Cases

- Single element array.
- Target smaller than all elements or larger than all elements.
- Target at first or last position.
