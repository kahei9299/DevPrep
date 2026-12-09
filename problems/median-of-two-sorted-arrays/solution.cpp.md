## Approach

Binary search on a partition in the shorter array. For each partition position i in nums1, the corresponding partition in nums2 is `half - i` where `half = (m+n+1)/2`. The partition is valid when both left maxes ≤ opposite right mins. The median is derived from the boundary values, returned as a string with `.0` or `.5` suffix.

## Complexity Analysis

- **Time Complexity:** O(log(min(m, n))).
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
#include <string>
#include <vector>
#include <algorithm>
#include <climits>
#include <cstdio>
using namespace std;

class Solution {
public:
    string findMedianSortedArrays(vector<int>& nums1, vector<int>& nums2) {
        if (nums1.size() > nums2.size()) swap(nums1, nums2);
        int m = nums1.size(), n = nums2.size();
        int half = (m + n + 1) / 2;
        int lo = 0, hi = m;
        while (lo <= hi) {
            int i = lo + (hi - lo) / 2;
            int j = half - i;
            int left1  = (i > 0) ? nums1[i - 1] : INT_MIN;
            int right1 = (i < m) ? nums1[i]     : INT_MAX;
            int left2  = (j > 0) ? nums2[j - 1] : INT_MIN;
            int right2 = (j < n) ? nums2[j]     : INT_MAX;
            if (left1 <= right2 && left2 <= right1) {
                int maxLeft = max(left1, left2);
                if ((m + n) % 2 == 1) {
                    return to_string(maxLeft) + ".0";
                }
                int minRight = min(right1, right2);
                double median = ((long long)maxLeft + minRight) / 2.0;
                char buf[32];
                snprintf(buf, sizeof(buf), "%.1f", median);
                return buf;
            }
            if (left1 > right2) hi = i - 1;
            else lo = i + 1;
        }
        return "0.0";
    }
};
```

## Important Edge Cases

- One array is empty — binary search still works with sentinel values.
- All negative numbers — sum for average can be negative; integer division truncates toward zero.
- Both arrays have one element — total length 2, always even case.
- Large values near INT_MAX/INT_MIN — use `long long` to avoid overflow in sum.
