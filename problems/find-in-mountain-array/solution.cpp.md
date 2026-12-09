## Approach

Three binary searches: (1) find the peak where the array transitions from increasing to decreasing, (2) search the ascending left portion, (3) search the descending right portion. Return the smallest index found.

## Complexity Analysis

- **Time Complexity:** O(log n).
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
class Solution {
public:
    int findInMountainArray(int target, MountainArray& mountainArr) {
        int n = mountainArr.length();
        // Find peak
        int lo = 0, hi = n - 1;
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (mountainArr.get(mid) < mountainArr.get(mid + 1))
                lo = mid + 1;
            else
                hi = mid;
        }
        int peak = lo;

        // Search ascending part
        lo = 0; hi = peak;
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            int val = mountainArr.get(mid);
            if (val == target) return mid;
            if (val < target) lo = mid + 1;
            else hi = mid - 1;
        }

        // Search descending part
        lo = peak + 1; hi = n - 1;
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            int val = mountainArr.get(mid);
            if (val == target) return mid;
            if (val > target) lo = mid + 1;
            else hi = mid - 1;
        }
        return -1;
    }
};
```

## Important Edge Cases

- Target at the peak.
- Target in ascending part only.
- Target not in array at all.
- Minimum-size mountain array (3 elements).
