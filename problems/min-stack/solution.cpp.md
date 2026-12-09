## Approach

Maintain two stacks: one for values and one for the running minimum. Each push onto the min stack records the minimum of the new value and the current minimum.

## Complexity Analysis

- **Time Complexity:** O(1) per operation
- **Space Complexity:** O(n)

## C++20 Implementation

```cpp
#include <string>
#include <vector>
#include <stack>
using namespace std;

class Solution {
public:
    vector<int> runMinStack(vector<string>& operations, vector<int>& values) {
        stack<int> st, minSt;
        vector<int> result;
        for (int i = 0; i < (int)operations.size(); i++) {
            if (operations[i] == "push") {
                st.push(values[i]);
                minSt.push(minSt.empty() ? values[i] : min(values[i], minSt.top()));
            } else if (operations[i] == "pop") {
                st.pop();
                minSt.pop();
            } else if (operations[i] == "top") {
                result.push_back(st.top());
            } else if (operations[i] == "getMin") {
                result.push_back(minSt.top());
            }
        }
        return result;
    }
};
```

## Important Edge Cases

- Push decreasing values: min stack mirrors the main stack
- Push increasing values: min stack stays constant
- Pop the current minimum: min reverts to previous minimum
