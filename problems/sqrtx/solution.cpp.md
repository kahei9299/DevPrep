## Approach

Binary search for the largest integer `m` where `m * m <= x`. Use `long long` to avoid overflow during multiplication.

## Complexity Analysis

- **Time Complexity:** O(log x).
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
class Solution {
public:
    int mySqrt(int x) {
        int lo = 0, hi = x;
        int ans = 0;
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            if ((long long)mid * mid <= x) {
                ans = mid;
                lo = mid + 1;
            } else {
                hi = mid - 1;
            }
        }
        return ans;
    }
};
```

## Important Edge Cases

- x = 0 — returns 0.
- x = 1 — returns 1.
- Large x near INT_MAX — `mid * mid` overflows without `long long`.
