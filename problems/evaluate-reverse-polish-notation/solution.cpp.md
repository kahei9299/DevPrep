## Approach

Use a stack. For each token: if it's a number, push it. If it's an operator, pop two operands, apply the operator, and push the result. The final stack element is the answer.

## Complexity Analysis

- **Time Complexity:** O(n)
- **Space Complexity:** O(n)

## C++20 Implementation

```cpp
#include <string>
#include <vector>
#include <stack>
using namespace std;

class Solution {
public:
    int evalRpn(vector<string>& tokens) {
        stack<int> st;
        for (auto& t : tokens) {
            if (t == "+" || t == "-" || t == "*" || t == "/") {
                int b = st.top(); st.pop();
                int a = st.top(); st.pop();
                if (t == "+") st.push(a + b);
                else if (t == "-") st.push(a - b);
                else if (t == "*") st.push(a * b);
                else st.push(a / b);
            } else {
                st.push(stoi(t));
            }
        }
        return st.top();
    }
};
```

## Important Edge Cases

- Division truncates toward zero (C++ default for integers)
- Negative numbers as tokens (e.g., "-3")
- Single number token: answer is that number
