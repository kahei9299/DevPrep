## Approach

Use a monotonic increasing stack of indices. For each bar, pop all taller bars from the stack and compute the rectangle they can form. The width extends from the new stack top to the current index. Process remaining bars after the loop with the full width.

## Complexity Analysis

- **Time Complexity:** O(n) — each bar is pushed and popped at most once.
- **Space Complexity:** O(n) for the stack.

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int largestRectangleArea(vector<int>& heights) {
        int n = heights.size();
        vector<int> st;
        int maxArea = 0;
        for (int i = 0; i <= n; i++) {
            int h = (i == n) ? 0 : heights[i];
            while (!st.empty() && heights[st.back()] > h) {
                int height = heights[st.back()];
                st.pop_back();
                int width = st.empty() ? i : i - st.back() - 1;
                maxArea = max(maxArea, height * width);
            }
            st.push_back(i);
        }
        return maxArea;
    }
};
```

## Important Edge Cases

- All bars same height — rectangle is n × h.
- Strictly increasing or decreasing heights.
- Single bar — area is its height.
