## Approach

Use a monotonic decreasing stack of indices. For each temperature, pop indices whose temperature is lower than the current one and record the distance. Remaining indices in the stack have no warmer day.

## Complexity Analysis

- **Time Complexity:** O(n) — each index is pushed and popped at most once.
- **Space Complexity:** O(n) for the stack and result.

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> dailyTemperatures(vector<int>& temperatures) {
        int n = temperatures.size();
        vector<int> result(n, 0);
        vector<int> st;
        for (int i = 0; i < n; i++) {
            while (!st.empty() && temperatures[st.back()] < temperatures[i]) {
                int j = st.back();
                st.pop_back();
                result[j] = i - j;
            }
            st.push_back(i);
        }
        return result;
    }
};
```

## Important Edge Cases

- Strictly decreasing temperatures — all answers are 0.
- All same temperature — all answers are 0.
- Single element — answer is 0.
