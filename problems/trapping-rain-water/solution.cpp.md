## Approach

Use two pointers with tracked left-max and right-max. Water at any position is `min(leftMax, rightMax) - height[i]`. Process from the side with the smaller max, since that side determines the water level.

## Complexity Analysis

- **Time Complexity:** O(n)
- **Space Complexity:** O(1)

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int trap(vector<int>& height) {
        int l = 0, r = (int)height.size() - 1;
        int leftMax = 0, rightMax = 0, water = 0;
        while (l < r) {
            if (height[l] < height[r]) {
                leftMax = max(leftMax, height[l]);
                water += leftMax - height[l];
                l++;
            } else {
                rightMax = max(rightMax, height[r]);
                water += rightMax - height[r];
                r--;
            }
        }
        return water;
    }
};
```

## Important Edge Cases

- Flat surface: no water trapped
- V-shape: water fills the valley
- Less than 3 bars: no water possible
