## Approach

Binary search comparing mid to the rightmost element. If `nums[mid] > nums[hi]`, the minimum is in the right half. Otherwise it's in the left half including mid.

## Complexity Analysis

- **Time Complexity:** O(log n).
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int findMin(vector<int>& nums) {
        int lo = 0, hi = (int)nums.size() - 1;
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (nums[mid] > nums[hi]) lo = mid + 1;
            else hi = mid;
        }
        return nums[lo];
    }
};
```

## Important Edge Cases

- Array not rotated (already sorted) — minimum is first element.
- Two-element array.
- Single element.
