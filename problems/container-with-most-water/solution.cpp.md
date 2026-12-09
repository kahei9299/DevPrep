## Approach

Use two pointers starting at both ends. Compute the area between them, then move the pointer with the shorter height inward. The shorter side is the bottleneck, so moving it is the only way to potentially find a larger area.

## Complexity Analysis

- **Time Complexity:** O(n)
- **Space Complexity:** O(1)

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int maxArea(vector<int>& height) {
        int l = 0, r = (int)height.size() - 1, best = 0;
        while (l < r) {
            best = max(best, min(height[l], height[r]) * (r - l));
            if (height[l] < height[r]) l++;
            else r--;
        }
        return best;
    }
};
```

## Important Edge Cases

- Two elements: single area computation
- All same height: area decreases as pointers converge
- One very tall bar: limited by the shorter partner
