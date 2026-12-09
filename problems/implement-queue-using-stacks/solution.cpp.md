## Approach

Use two stacks: an input stack and an output stack. Push goes to the input stack. Pop/peek transfers all elements from input to output (reversing order) only when output is empty, achieving amortized O(1).

## Complexity Analysis

- **Time Complexity:** O(1) amortized per operation
- **Space Complexity:** O(n)

## C++20 Implementation

```cpp
#include <string>
#include <vector>
#include <stack>
using namespace std;

class Solution {
public:
    vector<int> runQueueUsingStacks(vector<string>& operations, vector<int>& values) {
        stack<int> in, out;
        vector<int> result;
        auto transfer = [&]() {
            if (out.empty()) {
                while (!in.empty()) { out.push(in.top()); in.pop(); }
            }
        };
        for (int i = 0; i < (int)operations.size(); i++) {
            if (operations[i] == "push") {
                in.push(values[i]);
            } else if (operations[i] == "pop") {
                transfer();
                result.push_back(out.top());
                out.pop();
            } else if (operations[i] == "peek") {
                transfer();
                result.push_back(out.top());
            } else if (operations[i] == "empty") {
                result.push_back((in.empty() && out.empty()) ? 1 : 0);
            }
        }
        return result;
    }
};
```

## Important Edge Cases

- Interleaved push and peek: transfer happens lazily
- Empty check when both stacks are empty
- Large number of operations: amortized O(1)
