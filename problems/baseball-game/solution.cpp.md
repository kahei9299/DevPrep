## Approach

Simulate with a stack. For each operation: a number pushes onto the stack, '+' pushes the sum of the top two, 'D' pushes double the top, 'C' pops the top. Sum all remaining elements.

## Complexity Analysis

- **Time Complexity:** O(n)
- **Space Complexity:** O(n)

## C++20 Implementation

```cpp
#include <string>
#include <vector>
using namespace std;

class Solution {
public:
    int calPoints(vector<string>& operations) {
        vector<int> stack;
        for (auto& op : operations) {
            if (op == "+") {
                stack.push_back(stack[stack.size()-1] + stack[stack.size()-2]);
            } else if (op == "D") {
                stack.push_back(stack.back() * 2);
            } else if (op == "C") {
                stack.pop_back();
            } else {
                stack.push_back(stoi(op));
            }
        }
        int sum = 0;
        for (int x : stack) sum += x;
        return sum;
    }
};
```

## Important Edge Cases

- 'C' always has a valid score to remove
- '+' always has at least two previous scores
- Negative score values are valid
