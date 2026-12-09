## Approach

Merge from the end of nums1. Use three pointers: one at the end of nums1's valid elements, one at the end of nums2, and one at the end of nums1's total capacity. This avoids overwriting unprocessed elements.

## Complexity Analysis

- **Time Complexity:** O(m + n)
- **Space Complexity:** O(1)

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> merge(vector<int>& nums1, int m, vector<int>& nums2, int n) {
        int i = m - 1, j = n - 1, k = m + n - 1;
        while (i >= 0 && j >= 0) {
            if (nums1[i] > nums2[j]) nums1[k--] = nums1[i--];
            else nums1[k--] = nums2[j--];
        }
        while (j >= 0) nums1[k--] = nums2[j--];
        return nums1;
    }
};
```

## Important Edge Cases

- nums2 is empty (n = 0): nums1 unchanged
- nums1 valid part is empty (m = 0): copy nums2 entirely
- All nums2 elements smaller than nums1 elements
