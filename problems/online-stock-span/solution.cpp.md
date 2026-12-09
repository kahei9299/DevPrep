## Approach

Use a monotonic decreasing stack of (price, span) pairs. For each new price, pop all stack entries with price ≤ current, accumulating their spans. Push the current price with its total span.

## Complexity Analysis

- **Time Complexity:** O(n) amortized — each element is pushed and popped at most once.
- **Space Complexity:** O(n) for the stack.

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> stockSpan(vector<int>& prices) {
        vector<int> result;
        vector<pair<int, int>> st; // (price, span)
        for (int p : prices) {
            int span = 1;
            while (!st.empty() && st.back().first <= p) {
                span += st.back().second;
                st.pop_back();
            }
            st.push_back({p, span});
            result.push_back(span);
        }
        return result;
    }
};
```

## Important Edge Cases

- Strictly increasing prices — each span equals its 1-based position.
- All same prices — same as above.
- Single price — span is 1.
